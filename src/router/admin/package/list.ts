import { Router } from "express";
import Joi from "joi";
import { PACKAGE_STATUS, PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { objectId, validate } from "../../../middlewares/validate.middleware";
import { Package } from "../../../model/Package";
import { escapeRegex } from "../../../utils/escape-regex";
import { assignedWarehouseIds } from "../../../utils/warehouse-access";

const schema = Joi.object({
  query: Joi.string().optional().allow(null, ""),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  status: Joi.string().valid(...PACKAGE_STATUS).optional().allow(null, ""),
  customer: objectId.optional().allow(null, ""),
});

export const packageListRouter = Router().get(
  "/",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.PACKAGE, "isRead"),
  async (req: Request, res: Response) => {
    const { query, page = 1, limit = 20, status, customer } = req.query as unknown as {
      query?: string;
      page: number;
      limit: number;
      status?: string;
      customer?: string;
    };

    const filters: Record<string, any> = { deletedAt: null };
    const scope = assignedWarehouseIds(req.admin);
    if (scope) {
      filters.$or = [
        { currentWarehouse: { $in: scope } },
        { originWarehouse: { $in: scope } },
        { destinationWarehouse: { $in: scope } },
      ];
    }
    if (status) filters.status = status;
    if (customer) filters.customer = customer;
    if (query) {
      const rx = { $regex: escapeRegex(String(query)), $options: "i" };
      const search = [{ code: rx }, { trackingNumber: rx }, { description: rx }];
      filters.$and = [...(filters.$or ? [{ $or: filters.$or }] : []), { $or: search }];
      delete filters.$or;
    }

    const count = await Package.countDocuments(filters);
    const rows = await Package.find(filters)
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .populate([
        { path: "customer", select: "firstName lastName cargoCode phone" },
        { path: "currentWarehouse", select: "code name city" },
        { path: "destinationWarehouse", select: "code name city" },
      ])
      .lean();

    res.status(200).json({ count, rows });
  },
);
