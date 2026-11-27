import { Router } from "express";
import Joi from "joi";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { validate } from "../../../middlewares/validate.middleware";
import { Route } from "../../../model/Route";
import { escapeRegex } from "../../../utils/escape-regex";

const schema = Joi.object({
  query: Joi.string().optional().allow(null, ""),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

export const routeListRouter = Router().get(
  "/",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.ROUTE, "isRead"),
  async (req: Request, res: Response) => {
    const { query, page = 1, limit = 20 } = req.query as unknown as {
      query?: string;
      page: number;
      limit: number;
    };
    const filters: Record<string, any> = { deletedAt: null };
    if (query) {
      const rx = { $regex: escapeRegex(String(query)), $options: "i" };
      filters.$or = [{ name: rx }, { code: rx }];
    }

    const count = await Route.countDocuments(filters);
    const rows = await Route.find(filters)
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .populate([
        { path: "originWarehouse", model: "Warehouse" },
        { path: "destinationWarehouse", model: "Warehouse" },
      ])
      .lean();

    res.status(200).json({ count, rows });
  },
);
