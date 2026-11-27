import { Router } from "express";
import Joi from "joi";
import { CARGO_INVOICE_STATUS, PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { objectId, validate } from "../../../middlewares/validate.middleware";
import { Invoice } from "../../../model/Invoice";
import { escapeRegex } from "../../../utils/escape-regex";

const schema = Joi.object({
  query: Joi.string().optional().allow(null, ""),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  status: Joi.string().valid(...CARGO_INVOICE_STATUS).optional().allow(null, ""),
  customer: objectId.optional().allow(null, ""),
});

export const invoiceListRouter = Router().get(
  "/",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.INVOICE, "isRead"),
  async (req: Request, res: Response) => {
    const { query, page = 1, limit = 20, status, customer } = req.query as unknown as {
      query?: string;
      page: number;
      limit: number;
      status?: string;
      customer?: string;
    };
    const filters: Record<string, any> = { deletedAt: null };
    if (status) filters.status = status;
    if (customer) filters.customer = customer;
    if (query) filters.number = { $regex: escapeRegex(String(query)), $options: "i" };

    const count = await Invoice.countDocuments(filters);
    const rows = await Invoice.find(filters)
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .populate({ path: "customer", select: "firstName lastName cargoCode phone" })
      .lean();

    res.status(200).json({ count, rows });
  },
);
