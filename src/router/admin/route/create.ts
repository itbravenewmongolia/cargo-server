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
  code: Joi.string().max(20).required(),
  name: Joi.string().max(150).required(),
  originWarehouse: objectId.required(),
  destinationWarehouse: objectId.required(),
  estimatedTransitDays: Joi.number().integer().min(0).optional().allow(null),
  isActive: Joi.boolean().optional(),
});

export const routeCreateRouter = Router().post(
  "/",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.ROUTE, "isWrite"),
  async (req: Request, res: Response, next: NextFunction) => {
    const { originWarehouse, destinationWarehouse } = req.body as {
      originWarehouse: string;
      destinationWarehouse: string;
    };
    if (originWarehouse === destinationWarehouse) {
      return next(new ValidationError("Гарах болон очих агуулах өөр байна."));
    }

    const [origin, destination] = await Promise.all([
      Warehouse.findOne({ _id: originWarehouse, deletedAt: null, isActive: true }),
      Warehouse.findOne({ _id: destinationWarehouse, deletedAt: null, isActive: true }),
    ]);
    if (!origin || !destination) return next(new NotfoundError("Агуулах олдсонгүй."));

    const code = String(req.body.code).toUpperCase().trim();
    const duplicate = await Route.findOne({ code, deletedAt: null });
    if (duplicate) return next(new ValidationError("Чиглэлийн код давхардаж байна."));

    const route = await Route.create({
      ...req.body,
      code,
      originCountry: origin.countryCode,
      destinationCountry: destination.countryCode,
      createdBy: req.admin?._id,
    });
    res.status(200).json(route);
  },
);
