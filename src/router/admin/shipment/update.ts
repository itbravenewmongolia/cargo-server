import { NextFunction, Router } from "express";
import Joi from "joi";
import { PERMISSION_CODE, SHIPMENT_STATUS } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { objectId, validate } from "../../../middlewares/validate.middleware";
import { Shipment } from "../../../model/Shipment";
import {
  assertShipmentTransition,
  notifyPackageCustomers,
  syncShipmentPackages,
} from "../../../utils/cargo-links";
import { NotfoundError } from "../../../utils/error-handlers";
import { canSeeWarehouses } from "../../../utils/warehouse-access";

const schema = Joi.object({
  notes: Joi.string().max(1000).optional().allow(null, ""),
  status: Joi.string().valid(...SHIPMENT_STATUS).optional(),
  packageIds: Joi.array().items(objectId).optional(),
});

export const shipmentUpdateRouter = Router().put(
  "/:id",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.SHIPMENT, "isEdit"),
  async (req: Request, res: Response, next: NextFunction) => {
    const shipment = await Shipment.findOne({ _id: req.params.id, deletedAt: null });
    if (!shipment) return next(new NotfoundError("Тээвэр олдсонгүй."));
    if (!canSeeWarehouses(req.admin, [shipment.originWarehouse, shipment.destinationWarehouse])) {
      return next(new NotfoundError("Тээвэр олдсонгүй."));
    }

    if (req.body.status) {
      assertShipmentTransition(shipment.status, req.body.status);
      shipment.set({ status: req.body.status });
      if (req.body.status === "DISPATCHED" && !shipment.departureAt) {
        shipment.set({ departureAt: new Date() });
      }
      if (["ARRIVED", "RECONCILING", "CLOSED"].includes(req.body.status) && !shipment.arrivedAt) {
        shipment.set({ arrivedAt: new Date() });
      }
    }
    if (req.body.notes !== undefined) shipment.set({ notes: req.body.notes || null });

    const ids = (req.body.packageIds as string[] | undefined) || shipment.packageIds.map(String);
    const packageIds = await syncShipmentPackages(shipment, ids);
    shipment.set({ packageIds });
    await shipment.save();

    if (req.body.status === "DISPATCHED") {
      await notifyPackageCustomers(
        packageIds,
        "Ачаа тээвэрт гарлаа",
        `${shipment.code} тээвэр хөдөлсөн.`,
        req.admin?._id,
      );
    }
    if (req.body.status === "ARRIVED") {
      await notifyPackageCustomers(
        packageIds,
        "Ачаа очих агуулахад ирлээ",
        `${shipment.code} тээвэр ирсэн.`,
        req.admin?._id,
      );
    }

    res.status(200).json(shipment);
  },
);
