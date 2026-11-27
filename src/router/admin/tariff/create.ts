import { NextFunction, Router } from "express";
import Joi from "joi";
import { PERMISSION_CODE, SERVICE_TYPE, WEIGHT_BASIS } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { objectId, validate } from "../../../middlewares/validate.middleware";
import { Route } from "../../../model/Route";
import { Tariff } from "../../../model/Tariff";
import { NotfoundError, ValidationError } from "../../../utils/error-handlers";

const fee = Joi.object({
  name: Joi.string().max(80).required(),
  amount: Joi.number().min(0).required(),
});

const schema = Joi.object({
  code: Joi.string().max(20).required(),
  name: Joi.string().max(150).required(),
  route: objectId.required(),
  serviceType: Joi.string().valid(...SERVICE_TYPE).optional(),
  currency: Joi.string().length(3).optional(),
  pricePerKg: Joi.number().min(0).required(),
  volumetricDivisor: Joi.number().integer().min(1).optional(),
  chargeableWeightBasis: Joi.string().valid(...WEIGHT_BASIS).optional(),
  minimumCharge: Joi.number().min(0).optional(),
  extraFees: Joi.array().items(fee).optional(),
  isActive: Joi.boolean().optional(),
});

export const tariffCreateRouter = Router().post(
  "/",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.TARIFF, "isWrite"),
  async (req: Request, res: Response, next: NextFunction) => {
    const route = await Route.findOne({ _id: req.body.route, deletedAt: null });
    if (!route) return next(new NotfoundError("Чиглэл олдсонгүй."));

    const code = String(req.body.code).toUpperCase().trim();
    const duplicate = await Tariff.findOne({ code, deletedAt: null });
    if (duplicate) return next(new ValidationError("Тарифын код давхардаж байна."));

    const tariff = await Tariff.create({
      ...req.body,
      code,
      currency: req.body.currency ? String(req.body.currency).toUpperCase() : "USD",
      createdBy: req.admin?._id,
    });
    res.status(200).json(tariff);
  },
);
