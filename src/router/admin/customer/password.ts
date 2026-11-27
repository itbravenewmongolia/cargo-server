import { NextFunction, Router } from "express";
import Joi from "joi";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { validate } from "../../../middlewares/validate.middleware";
import { Customer } from "../../../model/Customer";
import { NotfoundError } from "../../../utils/error-handlers";

const schema = Joi.object({
  password: Joi.string().min(8).max(72).required(),
});

export const customerPasswordRouter = Router().put(
  "/:id/password",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.CUSTOMER, "isEdit"),
  async (req: Request, res: Response, next: NextFunction) => {
    const customer = await Customer.findOne({ _id: req.params.id, deletedAt: null });
    if (!customer) return next(new NotfoundError("Хэрэглэгч олдсонгүй."));

    await customer.createPassword(req.body.password);
    res.status(200).json({ success: true });
  },
);
