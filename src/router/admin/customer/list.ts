import { Router } from "express";
import Joi from "joi";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { validate } from "../../../middlewares/validate.middleware";
import { Customer } from "../../../model/Customer";
import { escapeRegex } from "../../../utils/escape-regex";

const schema = Joi.object({
  query: Joi.string().optional().allow(null, ""),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  isActive: Joi.boolean().optional(),
});

export const customerListRouter = Router().get(
  "/",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.CUSTOMER, "isRead"),
  async (req: Request, res: Response) => {
    const { query, page = 1, limit = 20, isActive } = req.query as unknown as {
      query?: string;
      page: number;
      limit: number;
      isActive?: boolean;
    };

    const filters: Record<string, any> = { deletedAt: null };
    if (typeof isActive === "boolean") filters.isActive = isActive;
    if (query) {
      const rx = { $regex: escapeRegex(String(query)), $options: "i" };
      filters.$or = [
        { firstName: rx },
        { lastName: rx },
        { phone: rx },
        { email: rx },
        { cargoCode: rx },
      ];
    }

    const count = await Customer.countDocuments(filters);
    const rows = await Customer.find(filters)
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .lean();

    res.status(200).json({ count, rows });
  },
);
