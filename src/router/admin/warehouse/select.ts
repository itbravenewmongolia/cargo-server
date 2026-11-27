import { Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Warehouse } from "../../../model/Warehouse";
import { assignedWarehouseIds } from "../../../utils/warehouse-access";

export const warehouseSelectRouter = Router().get(
  "/select",
  auth,
  requirePermission(PERMISSION_CODE.WAREHOUSE, "isRead"),
  async (req: Request, res: Response) => {
    const filters: Record<string, unknown> = { deletedAt: null, isActive: true };
    const scope = assignedWarehouseIds(req.admin);
    if (scope) filters._id = { $in: scope };
    const rows = await Warehouse.find(filters)
      .select("code name city countryCode type")
      .sort({ name: 1 })
      .limit(200)
      .lean();
    res.status(200).json({ rows });
  },
);
