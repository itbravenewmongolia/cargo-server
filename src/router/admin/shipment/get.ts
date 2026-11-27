import { NextFunction, Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Shipment } from "../../../model/Shipment";
import { NotfoundError } from "../../../utils/error-handlers";
import { canSeeWarehouses } from "../../../utils/warehouse-access";

const populate = [
  { path: "route", model: "Route" },
  { path: "originWarehouse", model: "Warehouse" },
  { path: "destinationWarehouse", model: "Warehouse" },
  { path: "packageIds", model: "Package" },
];

export const shipmentGetRouter = Router().get(
  "/:id",
  auth,
  requirePermission(PERMISSION_CODE.SHIPMENT, "isRead"),
  async (req: Request, res: Response, next: NextFunction) => {
    const shipment = await Shipment.findOne({ _id: req.params.id, deletedAt: null })
      .populate(populate)
      .lean();
    if (!shipment) return next(new NotfoundError("Тээвэр олдсонгүй."));
    if (!canSeeWarehouses(req.admin, [shipment.originWarehouse, shipment.destinationWarehouse])) {
      return next(new NotfoundError("Тээвэр олдсонгүй."));
    }
    res.status(200).json(shipment);
  },
);
