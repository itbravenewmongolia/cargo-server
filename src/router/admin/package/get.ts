import { NextFunction, Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Package } from "../../../model/Package";
import { NotfoundError } from "../../../utils/error-handlers";
import { canSeeWarehouses } from "../../../utils/warehouse-access";

const populate = [
  { path: "customer", model: "Customer" },
  { path: "originWarehouse", model: "Warehouse" },
  { path: "currentWarehouse", model: "Warehouse" },
  { path: "destinationWarehouse", model: "Warehouse" },
  { path: "shipment", model: "Shipment" },
  { path: "tariff", model: "Tariff" },
];

export const packageGetRouter = Router().get(
  "/:id",
  auth,
  requirePermission(PERMISSION_CODE.PACKAGE, "isRead"),
  async (req: Request, res: Response, next: NextFunction) => {
    const pkg = await Package.findOne({ _id: req.params.id, deletedAt: null })
      .populate(populate)
      .lean();
    if (!pkg) return next(new NotfoundError("Ачаа олдсонгүй."));
    if (
      !canSeeWarehouses(req.admin, [
        pkg.originWarehouse,
        pkg.currentWarehouse,
        pkg.destinationWarehouse,
      ])
    ) {
      return next(new NotfoundError("Ачаа олдсонгүй."));
    }
    res.status(200).json(pkg);
  },
);
