import { NextFunction, Router } from "express";
import Joi from "joi";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { objectId, validate } from "../../../middlewares/validate.middleware";
import { Route } from "../../../model/Route";
import { Shipment } from "../../../model/Shipment";
import { syncShipmentPackages } from "../../../utils/cargo-links";
import { NotfoundError } from "../../../utils/error-handlers";
import { getCode } from "../../../utils/get-code";
import { assertWarehouseAccess } from "../../../utils/warehouse-access";

const schema = Joi.object({
  route: objectId.required(),
  notes: Joi.string().max(1000).optional().allow(null, ""),
  packageIds: Joi.array().items(objectId).optional().default([]),
});

export const shipmentCreateRouter = Router().post(
  "/",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.SHIPMENT, "isWrite"),
  async (req: Request, res: Response, next: NextFunction) => {
    const route = await Route.findOne({ _id: req.body.route, deletedAt: null, isActive: true });
    if (!route) return next(new NotfoundError("Чиглэл олдсонгүй."));
    assertWarehouseAccess(req.admin, route.originWarehouse);

    const shipment = await Shipment.create({
      code: `SHP-${await getCode("SHIPMENT")}`,
      route: route._id,
      originWarehouse: route.originWarehouse,
      destinationWarehouse: route.destinationWarehouse,
      status: "DRAFT",
      notes: req.body.notes || null,
      packageIds: [],
      createdBy: req.admin?._id,
    });

    const packageIds = await syncShipmentPackages(shipment, req.body.packageIds || []);
    shipment.set({ packageIds });
    await shipment.save();
    res.status(200).json(shipment);
  },
);
