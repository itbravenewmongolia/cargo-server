import { NextFunction, Router } from "express";
import Joi from "joi";
import { PERMISSION_CODE, WAREHOUSE_TYPE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { validate } from "../../../middlewares/validate.middleware";
import { Warehouse } from "../../../model/Warehouse";
import { ValidationError } from "../../../utils/error-handlers";

const schema = Joi.object({
  code: Joi.string().max(20).required(),
  name: Joi.string().max(150).required(),
  countryCode: Joi.string().length(2).required(),
  city: Joi.string().max(100).required(),
  addressLine: Joi.string().max(255).optional().allow(null, ""),
  timezone: Joi.string().max(64).optional(),
  type: Joi.string().valid(...WAREHOUSE_TYPE).required(),
  phone: Joi.string().max(30).optional().allow(null, ""),
  isActive: Joi.boolean().optional(),
});

export const warehouseCreateRouter = Router().post(
  "/",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.WAREHOUSE, "isWrite"),
  async (req: Request, res: Response, next: NextFunction) => {
    const code = String(req.body.code).toUpperCase().trim();
    const exists = await Warehouse.findOne({ code, deletedAt: null });
    if (exists) return next(new ValidationError("Агуулахын код давхардаж байна."));

    const warehouse = await Warehouse.create({
      ...req.body,
      code,
      countryCode: String(req.body.countryCode).toUpperCase(),
      createdBy: req.admin?._id,
    });
    res.status(200).json(warehouse);
  },
);
