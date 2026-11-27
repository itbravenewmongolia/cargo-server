import { NextFunction, Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Shipment } from "../../../model/Shipment";
import { syncShipmentPackages } from "../../../utils/cargo-links";
import { NotfoundError, ValidationError } from "../../../utils/error-handlers";
import { canSeeWarehouses } from "../../../utils/warehouse-access";

export const shipmentDeleteRouter = Router().delete(
  "/:id",
  auth,
  requirePermission(PERMISSION_CODE.SHIPMENT, "isRemove"),
  async (req: Request, res: Response, next: NextFunction) => {
    const shipment = await Shipment.findOne({ _id: req.params.id, deletedAt: null });
    if (!shipment) return next(new NotfoundError("Тээвэр олдсонгүй."));
    if (!canSeeWarehouses(req.admin, [shipment.originWarehouse, shipment.destinationWarehouse])) {
      return next(new NotfoundError("Тээвэр олдсонгүй."));
    }
    if (shipment.status !== "DRAFT" && shipment.status !== "CANCELLED") {
      return next(new ValidationError("Зөвхөн ноорог эсвэл цуцлагдсан тээврийг устгана."));
    }

    await syncShipmentPackages(shipment, []);
    shipment.set({
      packageIds: [],
      deletedAt: new Date(),
      deletedBy: req.admin?._id,
    });
    await shipment.save();
    res.status(200).json({ success: true });
  },
);
