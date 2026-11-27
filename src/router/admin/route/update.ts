import { NextFunction, Router } from "express";
import Joi from "joi";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { objectId, validate } from "../../../middlewares/validate.middleware";
import { Route } from "../../../model/Route";
import { Warehouse } from "../../../model/Warehouse";
import { NotfoundError, ValidationError } from "../../../utils/error-handlers";

const schema = Joi.object({
  code: Joi.string().max(20).optional(),
  name: Joi.string().max(150).optional(),
  originWarehouse: objectId.optional(),
  destinationWarehouse: objectId.optional(),
  estimatedTransitDays: Joi.number().integer().min(0).optional().allow(null),
  isActive: Joi.boolean().optional(),
});

export const routeUpdateRouter = Router().put(
  "/:id",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.ROUTE, "isEdit"),
  async (req: Request, res: Response, next: NextFunction) => {
    const route = await Route.findOne({ _id: req.params.id, deletedAt: null });
    if (!route) return next(new NotfoundError("Чиглэл олдсонгүй."));

    const originId = req.body.originWarehouse || String(route.originWarehouse);
    const destinationId = req.body.destinationWarehouse || String(route.destinationWarehouse);
    if (originId === destinationId) {
      return next(new ValidationError("Гарах болон очих агуулах өөр байна."));
    }

    const [origin, destination] = await Promise.all([
      Warehouse.findOne({ _id: originId, deletedAt: null }),
      Warehouse.findOne({ _id: destinationId, deletedAt: null }),
    ]);
    if (!origin || !destination) return next(new NotfoundError("Агуулах олдсонгүй."));

    const code = req.body.code ? String(req.body.code).toUpperCase().trim() : route.code;
    const duplicate = await Route.findOne({
      _id: { $ne: route._id },
      code,
      deletedAt: null,
    });
    if (duplicate) return next(new ValidationError("Чиглэлийн код давхардаж байна."));

    route.set({
      ...req.body,
      code,
      originCountry: origin.countryCode,
      destinationCountry: destination.countryCode,
    });
    await route.save();
    res.status(200).json(route);
  },
);
