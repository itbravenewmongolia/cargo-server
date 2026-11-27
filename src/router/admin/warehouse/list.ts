import { Router } from "express";
import Joi from "joi";
import { PERMISSION_CODE, WAREHOUSE_TYPE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { validate } from "../../../middlewares/validate.middleware";
import { Warehouse } from "../../../model/Warehouse";
import { escapeRegex } from "../../../utils/escape-regex";
import { assignedWarehouseIds } from "../../../utils/warehouse-access";

const schema = Joi.object({
  query: Joi.string().optional().allow(null, ""),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  type: Joi.string().valid(...WAREHOUSE_TYPE).optional().allow(null, ""),
});

export const warehouseListRouter = Router().get(
  "/",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.WAREHOUSE, "isRead"),
  async (req: Request, res: Response) => {
    const { query, page = 1, limit = 20, type } = req.query as unknown as {
      query?: string;
      page: number;
      limit: number;
      type?: string;
    };

    const filters: Record<string, any> = { deletedAt: null };
    const scope = assignedWarehouseIds(req.admin);
    if (scope) filters._id = { $in: scope };
    if (type) filters.type = type;
    if (query) {
      const rx = { $regex: escapeRegex(String(query)), $options: "i" };
      filters.$or = [{ name: rx }, { code: rx }, { city: rx }];
    }

    const count = await Warehouse.countDocuments(filters);
    const rows = await Warehouse.find(filters)
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .lean();

    res.status(200).json({ count, rows });
  },
);
