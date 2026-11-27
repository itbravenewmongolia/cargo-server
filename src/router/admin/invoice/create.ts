import { NextFunction, Router } from "express";
import Joi from "joi";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { objectId, validate } from "../../../middlewares/validate.middleware";
import { Customer } from "../../../model/Customer";
import { Invoice } from "../../../model/Invoice";
import { Package } from "../../../model/Package";
import { NotfoundError, ValidationError } from "../../../utils/error-handlers";
import { getCode } from "../../../utils/get-code";
import { money } from "../../../utils/quote-cargo";

const schema = Joi.object({
  customer: objectId.required(),
  packageIds: Joi.array().items(objectId).min(1).required(),
  dueAt: Joi.date().optional().allow(null),
  notes: Joi.string().max(1000).optional().allow(null, ""),
});

export const invoiceCreateRouter = Router().post(
  "/",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.INVOICE, "isWrite"),
  async (req: Request, res: Response, next: NextFunction) => {
    const customer = await Customer.findOne({ _id: req.body.customer, deletedAt: null });
    if (!customer) return next(new NotfoundError("Хэрэглэгч олдсонгүй."));

    const packageIds = [...new Set((req.body.packageIds as string[]).map(String))];
    const packages = await Package.find({
      _id: { $in: packageIds },
      customer: customer._id,
      deletedAt: null,
    });
    if (packages.length !== packageIds.length) {
      return next(new NotfoundError("Хэрэглэгчийн ачаа олдсонгүй."));
    }

    const busy = await Invoice.findOne({
      deletedAt: null,
      status: { $ne: "VOID" },
      "lines.package": { $in: packageIds },
    });
    if (busy) {
      return next(new ValidationError("Ачааны зарим нь нэхэмжлэлд аль хэдийн орсон."));
    }

    const lines: {
      package: typeof packages[number]["_id"];
      description: string;
      quantity: number;
      unitPrice: number;
      amount: number;
    }[] = [];
    let subtotal = 0;
    let feesTotal = 0;
    let currency = packages[0]?.currency || "USD";

    for (const pkg of packages) {
      currency = pkg.currency || currency;
      lines.push({
        package: pkg._id,
        description: `${pkg.code} тээврийн хөлс`,
        quantity: pkg.chargeableWeightKg,
        unitPrice: pkg.pricePerKg,
        amount: pkg.freightAmount,
      });
      subtotal = money(subtotal + pkg.freightAmount);

      for (const fee of pkg.extraFees || []) {
        lines.push({
          package: pkg._id,
          description: `${pkg.code} — ${fee.name}`,
          quantity: 1,
          unitPrice: fee.amount,
          amount: fee.amount,
        });
        feesTotal = money(feesTotal + fee.amount);
      }
    }

    const total = money(subtotal + feesTotal);
    const invoice = await Invoice.create({
      number: `INV-${await getCode("INVOICE")}`,
      customer: customer._id,
      status: total > 0 ? "UNPAID" : "PAID",
      currency,
      lines,
      subtotal,
      feesTotal,
      total,
      amountPaid: 0,
      outstanding: total,
      dueAt: req.body.dueAt || null,
      notes: req.body.notes || null,
      createdBy: req.admin?._id,
    });

    res.status(200).json(invoice);
  },
);
