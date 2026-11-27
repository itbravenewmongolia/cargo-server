import { Router } from "express";
import Joi from "joi";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { objectId, validate } from "../../../middlewares/validate.middleware";
import { Payment } from "../../../model/Payment";

const schema = Joi.object({
  query: Joi.string().optional().allow(null, ""),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  customer: objectId.optional().allow(null, ""),
  invoice: objectId.optional().allow(null, ""),
});

export const paymentListRouter = Router().get(
  "/",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.PAYMENT, "isRead"),
  async (req: Request, res: Response) => {
    const { page = 1, limit = 20, customer, invoice } = req.query as unknown as {
      page: number;
      limit: number;
      customer?: string;
      invoice?: string;
    };
    const filters: Record<string, any> = { deletedAt: null };
    if (customer) filters.customer = customer;
    if (invoice) filters.invoice = invoice;

    const count = await Payment.countDocuments(filters);
    const rows = await Payment.find(filters)
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .populate([
        { path: "customer", select: "firstName lastName cargoCode" },
        { path: "invoice", select: "number status outstanding total" },
      ])
      .lean();

    const outstanding = rows.reduce((sum: number, row: { invoice?: unknown }) => {
      const invoiceRow = row.invoice as { outstanding?: number } | null;
      return sum + (invoiceRow && typeof invoiceRow === "object" ? invoiceRow.outstanding || 0 : 0);
    }, 0);

    res.status(200).json({ count, rows, pageOutstanding: outstanding });
  },
);
