import { Router } from "express";
import Joi from "joi";
import { PERMISSION_CODE, SHIPMENT_STATUS } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { validate } from "../../../middlewares/validate.middleware";
import { Shipment } from "../../../model/Shipment";
import { escapeRegex } from "../../../utils/escape-regex";
import { assignedWarehouseIds } from "../../../utils/warehouse-access";

const schema = Joi.object({
  query: Joi.string().optional().allow(null, ""),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  status: Joi.string().valid(...SHIPMENT_STATUS).optional().allow(null, ""),
});

export const shipmentListRouter = Router().get(
  "/",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.SHIPMENT, "isRead"),
  async (req: Request, res: Response) => {
    const { query, page = 1, limit = 20, status } = req.query as unknown as {
      query?: string;
      page: number;
      limit: number;
      status?: string;
    };
    const filters: Record<string, any> = { deletedAt: null };
    const scope = assignedWarehouseIds(req.admin);
    if (scope) {
      filters.$or = [
        { originWarehouse: { $in: scope } },
        { destinationWarehouse: { $in: scope } },
      ];
    }
    if (status) filters.status = status;
    if (query) {
      filters.code = { $regex: escapeRegex(String(query)), $options: "i" };
    }

    const count = await Shipment.countDocuments(filters);
    const rows = await Shipment.find(filters)
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .populate([
        { path: "route", select: "code name" },
        { path: "originWarehouse", select: "code name city" },
        { path: "destinationWarehouse", select: "code name city" },
      ])
      .lean();

    res.status(200).json({ count, rows });
  },
);
