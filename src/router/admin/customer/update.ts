import { NextFunction, Router } from "express";
import Joi from "joi";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { validate } from "../../../middlewares/validate.middleware";
import { Customer } from "../../../model/Customer";
import { NotfoundError, ValidationError } from "../../../utils/error-handlers";

const schema = Joi.object({
  firstName: Joi.string().max(100).optional(),
  lastName: Joi.string().max(100).optional(),
  phone: Joi.string().max(30).optional(),
  email: Joi.string().email({ tlds: { allow: false } }).optional(),
  cargoCode: Joi.string().max(40).optional(),
  countryCode: Joi.string().length(2).optional(),
  city: Joi.string().max(100).optional().allow(null, ""),
  addressLine: Joi.string().max(255).optional().allow(null, ""),
  preferredCurrency: Joi.string().length(3).optional(),
  notes: Joi.string().max(1000).optional().allow(null, ""),
});

export const customerUpdateRouter = Router().put(
  "/:id",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.CUSTOMER, "isEdit"),
  async (req: Request, res: Response, next: NextFunction) => {
    const customer = await Customer.findOne({
      _id: req.params.id,
      deletedAt: null,
    });
    if (!customer) return next(new NotfoundError("Хэрэглэгч олдсонгүй."));

    const email = req.body.email
      ? String(req.body.email).toLowerCase().trim()
      : customer.email;
    const cargoCode = req.body.cargoCode
      ? String(req.body.cargoCode).toUpperCase().trim()
      : customer.cargoCode;

    const duplicate = await Customer.findOne({
      _id: { $ne: customer._id },
      deletedAt: null,
      $or: [{ email }, { cargoCode }],
    });
    if (duplicate) {
      return next(new ValidationError("Имэйл эсвэл карго код давхардаж байна."));
    }

    customer.set({ ...req.body, email, cargoCode });
    await customer.save();
    res.status(200).json(customer);
  },
);
