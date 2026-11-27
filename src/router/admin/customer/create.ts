import { NextFunction, Router } from "express";
import Joi from "joi";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { validate } from "../../../middlewares/validate.middleware";
import { Customer } from "../../../model/Customer";
import { ValidationError } from "../../../utils/error-handlers";
import { getCode } from "../../../utils/get-code";

const schema = Joi.object({
  firstName: Joi.string().max(100).required(),
  lastName: Joi.string().max(100).required(),
  phone: Joi.string().max(30).required(),
  email: Joi.string().email({ tlds: { allow: false } }).required(),
  cargoCode: Joi.string().max(40).optional().allow(null, ""),
  countryCode: Joi.string().length(2).optional().default("MN"),
  city: Joi.string().max(100).optional().allow(null, ""),
  addressLine: Joi.string().max(255).optional().allow(null, ""),
  preferredCurrency: Joi.string().length(3).optional().default("USD"),
  notes: Joi.string().max(1000).optional().allow(null, ""),
});

export const customerCreateRouter = Router().post(
  "/",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.CUSTOMER, "isWrite"),
  async (req: Request, res: Response, next: NextFunction) => {
    const email = String(req.body.email).toLowerCase().trim();
    const cargoCode = req.body.cargoCode
      ? String(req.body.cargoCode).toUpperCase().trim()
      : `C${await getCode("CUSTOMER")}`;

    const duplicate = await Customer.findOne({
      deletedAt: null,
      $or: [{ email }, { cargoCode }],
    });
    if (duplicate) {
      return next(new ValidationError("Имэйл эсвэл карго код давхардаж байна."));
    }

    const customer = await Customer.create({
      ...req.body,
      email,
      cargoCode,
      createdBy: req.admin?._id,
    });

    res.status(200).json(customer);
  },
);
