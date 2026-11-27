import { NextFunction, Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Package } from "../../../model/Package";
import { Route } from "../../../model/Route";
import { Warehouse } from "../../../model/Warehouse";
import { NotfoundError, ValidationError } from "../../../utils/error-handlers";
import { assertWarehouseAccess } from "../../../utils/warehouse-access";

export const warehouseDeleteRouter = Router().delete(
  "/:id",
  auth,
  requirePermission(PERMISSION_CODE.WAREHOUSE, "isRemove"),
  async (req: Request, res: Response, next: NextFunction) => {
    const warehouse = await Warehouse.findOne({ _id: req.params.id, deletedAt: null });
    if (!warehouse) return next(new NotfoundError("Агуулах олдсонгүй."));
    assertWarehouseAccess(req.admin, warehouse._id);

    const [packages, routes] = await Promise.all([
      Package.exists({
        deletedAt: null,
        $or: [
          { originWarehouse: warehouse._id },
          { destinationWarehouse: warehouse._id },
          { currentWarehouse: warehouse._id },
        ],
      }),
      Route.exists({
        deletedAt: null,
        $or: [
          { originWarehouse: warehouse._id },
          { destinationWarehouse: warehouse._id },
        ],
      }),
    ]);
    if (packages || routes) {
      return next(new ValidationError("Ачаа эсвэл чиглэлд холбогдсон агуулахыг устгахгүй."));
    }

    warehouse.set({ deletedAt: new Date(), deletedBy: req.admin?._id });
    await warehouse.save();
    res.status(200).json({ success: true });
  },
);
