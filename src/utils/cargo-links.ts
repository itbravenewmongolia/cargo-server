import { ALERT_PACKAGE_STATUSES, ShipmentStatus } from "../constant/CARGO";
import { IAdmin } from "../model/Admin";
import { Customer } from "../model/Customer";
import { Invoice } from "../model/Invoice";
import { Notification } from "../model/Notification";
import { Package } from "../model/Package";
import { Payment } from "../model/Payment";
import { Route } from "../model/Route";
import { getSetting } from "../model/Setting";
import { Shipment } from "../model/Shipment";
import { Tariff } from "../model/Tariff";
import { NotfoundError, ValidationError } from "./error-handlers";
import { money } from "./quote-cargo";
import { assignedWarehouseIds } from "./warehouse-access";

const SHIPMENT_FLOW: ShipmentStatus[] = [
  "DRAFT",
  "MANIFEST_CLOSED",
  "DISPATCHED",
  "AT_BORDER",
  "CUSTOMS_PROCESSING",
  "ARRIVED",
  "RECONCILING",
  "CLOSED",
];

export const loadActiveRouteAndTariff = async (
  originWarehouseId: string,
  destinationWarehouseId: string,
) => {
  const route = await Route.findOne({
    originWarehouse: originWarehouseId,
    destinationWarehouse: destinationWarehouseId,
    deletedAt: null,
    isActive: true,
  });
  if (!route) {
    throw new NotfoundError("Энэ агуулахын хооронд идэвхтэй чиглэл олдсонгүй.");
  }

  const tariff = await Tariff.findOne({
    route: route._id,
    deletedAt: null,
    isActive: true,
  }).sort({ createdAt: -1 });
  if (!tariff) {
    throw new NotfoundError("Энэ чиглэлд идэвхтэй тариф олдсонгүй.");
  }

  return { route, tariff };
};

export const assertShipmentTransition = (from: string, to: string) => {
  if (from === to) return;
  if (to === "CANCELLED") {
    if (from === "DRAFT" || from === "MANIFEST_CLOSED") return;
    throw new ValidationError("Илгээгдсэн тээврийг цуцлах боломжгүй.");
  }
  const current = SHIPMENT_FLOW.indexOf(from as ShipmentStatus);
  const next = SHIPMENT_FLOW.indexOf(to as ShipmentStatus);
  if (current < 0 || next < 0 || next <= current) {
    throw new ValidationError("Тээврийн төлөв урагш дарааллаар солигдоно.");
  }
};

const packageStatusForShipment = (status: string) => {
  if (["ARRIVED", "RECONCILING", "CLOSED"].includes(status)) {
    return "ARRIVED_AT_DESTINATION";
  }
  if (["DISPATCHED", "AT_BORDER", "CUSTOMS_PROCESSING"].includes(status)) {
    return "IN_TRANSIT";
  }
  return "READY_FOR_DISPATCH";
};

export const syncShipmentPackages = async (
  shipment: {
    _id: string;
    status: string;
    originWarehouse: string;
    destinationWarehouse: string;
    packageIds: string[];
  },
  packageIds: string[],
) => {
  const uniqueIds = [...new Set(packageIds.map(String))];
  const packages = await Package.find({
    _id: { $in: uniqueIds },
    deletedAt: null,
  });
  if (packages.length !== uniqueIds.length) {
    throw new NotfoundError("Хуваарилах ачаа олдсонгүй.");
  }

  for (const item of packages) {
    if (String(item.originWarehouse) !== String(shipment.originWarehouse)) {
      throw new ValidationError(`Ачаа ${item.code} гарах агуулахтай таарахгүй.`);
    }
    if (String(item.destinationWarehouse) !== String(shipment.destinationWarehouse)) {
      throw new ValidationError(`Ачаа ${item.code} очих агуулахтай таарахгүй.`);
    }
    if (item.shipment && String(item.shipment) !== String(shipment._id)) {
      throw new ValidationError(`Ачаа ${item.code} өөр тээвэрт хуваарилагдсан.`);
    }
    if (item.status === "DELIVERED" || item.status === "CANCELLED") {
      throw new ValidationError(`Ачаа ${item.code} энэ төлөвт тээвэрт орохгүй.`);
    }
  }

  const removed = await Package.find({
    shipment: shipment._id,
    _id: { $nin: uniqueIds },
    deletedAt: null,
    status: { $nin: ["DELIVERED", "CANCELLED"] },
  });
  for (const item of removed) {
    item.set({
      shipment: null,
      status: "RECEIVED_AT_ORIGIN",
      currentWarehouse: item.originWarehouse,
    });
    await item.save();
  }

  const nextStatus = packageStatusForShipment(shipment.status);
  const currentWarehouse = ["ARRIVED", "RECONCILING", "CLOSED"].includes(shipment.status)
    ? shipment.destinationWarehouse
    : shipment.originWarehouse;

  await Package.updateMany(
    {
      _id: { $in: uniqueIds },
      deletedAt: null,
      status: { $nin: ["DELIVERED", "CANCELLED"] },
    },
    {
      $set: {
        shipment: shipment._id,
        status: nextStatus,
        currentWarehouse,
      },
    },
  );

  return uniqueIds;
};

export const recordNotification = async (input: {
  customerId?: string | null;
  channel: "IN_APP" | "SMS" | "PUSH";
  title: string;
  body: string;
  createdBy?: string | null;
}) => {
  const setting = await getSetting();
  let status: "SENT" | "SKIPPED" = "SENT";
  if (input.channel === "SMS" && !setting.smsEnabled) status = "SKIPPED";
  if (input.channel === "PUSH" && !setting.pushEnabled) status = "SKIPPED";

  return Notification.create({
    customer: input.customerId || null,
    channel: input.channel,
    title: input.title,
    body: input.body,
    status,
    sentAt: status === "SENT" ? new Date() : null,
    createdBy: input.createdBy || null,
  });
};

export const notifyPackageCustomers = async (
  packageIds: string[],
  title: string,
  body: string,
  createdBy?: string | null,
) => {
  const packages = await Package.find({
    _id: { $in: packageIds },
    deletedAt: null,
  }).select("customer");
  const customerIds = Array.from(
    new Set(
      (packages as { customer?: unknown }[]).map((item) => String(item.customer)),
    ),
  );
  await Promise.all(
    customerIds.map((customerId) =>
      recordNotification({
        customerId,
        channel: "IN_APP",
        title,
        body,
        createdBy,
      }),
    ),
  );
};

export const refreshInvoiceMoney = (
  total: number,
  amountPaid: number,
  status: string,
) => {
  if (status === "VOID") {
    return { amountPaid, outstanding: 0, status: "VOID" };
  }
  const paid = money(amountPaid);
  const outstanding = money(Math.max(0, money(total) - paid));
  let next = "UNPAID";
  if (paid <= 0) next = "UNPAID";
  else if (outstanding <= 0) next = "PAID";
  else next = "PARTIALLY_PAID";
  return { amountPaid: paid, outstanding, status: next };
};

export const applyPaymentToInvoice = async (
  invoiceId: string,
  amount: number,
) => {
  const invoice = await Invoice.findOne({ _id: invoiceId, deletedAt: null });
  if (!invoice) throw new NotfoundError("Нэхэмжлэл олдсонгүй.");
  if (invoice.status === "VOID") {
    throw new ValidationError("Цуцлагдсан нэхэмжлэлд төлбөр бүртгэхгүй.");
  }
  if (amount <= 0) throw new ValidationError("Төлбөрийн дүн 0-ээс их байна.");
  if (money(amount) > money(invoice.outstanding)) {
    throw new ValidationError("Төлбөр үлдэгдлээс их байна.");
  }
  const next = refreshInvoiceMoney(invoice.total, invoice.amountPaid + amount, invoice.status);
  invoice.set(next);
  await invoice.save();
  return invoice;
};

export const reversePaymentOnInvoice = async (invoiceId: string, amount: number) => {
  const invoice = await Invoice.findOne({ _id: invoiceId, deletedAt: null });
  if (!invoice || invoice.status === "VOID") return;
  const next = refreshInvoiceMoney(
    invoice.total,
    Math.max(0, invoice.amountPaid - amount),
    invoice.status,
  );
  invoice.set(next);
  await invoice.save();
};

export const assertReleaseAllowed = async (pkg: {
  _id: string;
  customer: string;
  status: string;
}) => {
  const setting = await getSetting();
  if (!setting.requirePaymentBeforeRelease) return;
  const invoice = await Invoice.findOne({
    customer: pkg.customer,
    deletedAt: null,
    status: { $ne: "VOID" },
    "lines.package": pkg._id,
  }).sort({ createdAt: -1 });
  if (!invoice) {
    throw new ValidationError("Олгохын өмнө нэхэмжлэл үүссэн байх ёстой.");
  }
  if (invoice.outstanding > 0) {
    throw new ValidationError("Төлбөрийн үлдэгдэлтэй тул ачааг олгох боломжгүй.");
  }
};

export const customerBalance = async (customerId: string) => {
  const rows = await Invoice.find({
    customer: customerId,
    deletedAt: null,
    status: { $in: ["UNPAID", "PARTIALLY_PAID"] },
  }).select("outstanding");
  return money(rows.reduce((sum: number, row: { outstanding?: number }) => sum + (row.outstanding || 0), 0));
};

export const dashboardSummary = async (admin: IAdmin | null) => {
  const scope = assignedWarehouseIds(admin);
  const packageFilter: Record<string, unknown> = { deletedAt: null };
  const shipmentFilter: Record<string, unknown> = { deletedAt: null };
  if (scope) {
    packageFilter.$or = [
      { currentWarehouse: { $in: scope } },
      { originWarehouse: { $in: scope } },
      { destinationWarehouse: { $in: scope } },
    ];
    shipmentFilter.$or = [
      { originWarehouse: { $in: scope } },
      { destinationWarehouse: { $in: scope } },
    ];
  }

  const [packageCount, byStatus, customerCount, payments, invoices, activeShipments, alertPackages, overdue] =
    await Promise.all([
      Package.countDocuments(packageFilter),
      Package.aggregate([
        { $match: packageFilter },
        { $group: { _id: "$status", count: { $sum: 1 } } },
        { $project: { _id: 0, status: "$_id", count: 1 } },
      ]),
      scope ? Promise.resolve(null) : Customer.countDocuments({ deletedAt: null }),
      scope
        ? Promise.resolve([])
        : Payment.aggregate([
            { $match: { deletedAt: null } },
            { $group: { _id: null, total: { $sum: "$amount" } } },
          ]),
      scope
        ? Promise.resolve([])
        : Invoice.aggregate([
            {
              $match: {
                deletedAt: null,
                status: { $in: ["UNPAID", "PARTIALLY_PAID"] },
              },
            },
            { $group: { _id: null, total: { $sum: "$outstanding" } } },
          ]),
      Shipment.countDocuments({
        ...shipmentFilter,
        status: { $in: ["DISPATCHED", "AT_BORDER", "CUSTOMS_PROCESSING", "ARRIVED", "RECONCILING"] },
      }),
      Package.find({
        ...packageFilter,
        status: { $in: ALERT_PACKAGE_STATUSES },
      })
        .select("code status description")
        .sort({ updatedAt: -1 })
        .limit(20)
        .lean(),
      scope
        ? Promise.resolve([])
        : Invoice.find({
            deletedAt: null,
            status: { $in: ["UNPAID", "PARTIALLY_PAID"] },
            dueAt: { $ne: null, $lt: new Date() },
            outstanding: { $gt: 0 },
          })
            .select("number outstanding dueAt customer")
            .sort({ dueAt: 1 })
            .limit(20)
            .lean(),
    ]);

  return {
    packages: {
      total: packageCount,
      byStatus,
    },
    customers: customerCount,
    revenue: money(payments[0]?.total || 0),
    outstanding: money(invoices[0]?.total || 0),
    activeShipments,
    alerts: [
      ...alertPackages.map((item: { _id?: unknown; code?: unknown; status?: unknown }) => ({
        type: "PACKAGE",
        id: String(item._id),
        message: `${item.code} — ${item.status}`,
      })),
      ...overdue.map((item: { _id?: unknown; number?: unknown; outstanding?: unknown }) => ({
        type: "INVOICE",
        id: String(item._id),
        message: `${item.number} — үлдэгдэл ${item.outstanding}`,
      })),
    ],
  };
};

export const assertCustomerExists = async (id: string) => {
  const customer = await Customer.findOne({ _id: id, deletedAt: null });
  if (!customer) throw new NotfoundError("Хэрэглэгч олдсонгүй.");
  return customer;
};
