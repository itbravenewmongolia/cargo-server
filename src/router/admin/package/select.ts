import { Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Package } from "../../../model/Package";
import { assignedWarehouseIds } from "../../../utils/warehouse-access";

export const packageSelectRouter = Router().get(
  "/select",
  auth,
  requirePermission(PERMISSION_CODE.PACKAGE, "isRead"),
  async (req: Request, res: Response) => {
    const filters: Record<string, unknown> = {
      deletedAt: null,
      shipment: null,
      status: { $nin: ["DELIVERED", "CANCELLED"] },
    };
    const scope = assignedWarehouseIds(req.admin);
    if (scope) filters.originWarehouse = { $in: scope };

    const rows = await Package.find(filters)
      .select("code status customer originWarehouse destinationWarehouse weightKg")
      .populate({ path: "customer", select: "firstName lastName cargoCode" })
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    res.status(200).json({ rows });
  },
);
