import { NextFunction, Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Warehouse } from "../../../model/Warehouse";
import { NotfoundError } from "../../../utils/error-handlers";
import { assertWarehouseAccess } from "../../../utils/warehouse-access";

export const warehouseGetRouter = Router().get(
  "/:id",
  auth,
  requirePermission(PERMISSION_CODE.WAREHOUSE, "isRead"),
  async (req: Request, res: Response, next: NextFunction) => {
    const warehouse = await Warehouse.findOne({ _id: req.params.id, deletedAt: null });
    if (!warehouse) return next(new NotfoundError("Агуулах олдсонгүй."));
    assertWarehouseAccess(req.admin, warehouse._id);
    res.status(200).json(warehouse);
  },
);
