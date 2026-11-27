import { NextFunction, Router } from "express";
import Joi from "joi";
import { SESSION_SCOPE } from "../../../constant";
import { Request, Response } from "../../../middlewares/admin-auth";
import { createExpireIn, signIn } from "../../../middlewares/admin-sign";
import { validate } from "../../../middlewares/validate.middleware";
import { Admin } from "../../../model/Admin";
import { UnauthorizedError } from "../../../utils/error-handlers";

const schema = Joi.object({
  email: Joi.string().email({ tlds: { allow: false } }).required(),
  password: Joi.string().required(),
});

export const authLoginRouter = Router().post(
  "/login",
  validate(schema),
  async (req: Request, res: Response, next: NextFunction) => {
    const email = String(req.body.email).toLowerCase().trim();
    const admin = await Admin.findOne({ email, deletedAt: null }).select("+password");
    if (!admin || admin.userSuspended) {
      return next(new UnauthorizedError("Нэвтрэх нэр эсвэл нууц үг буруу."));
    }

    const ok = await admin.validatePassword(req.body.password);
    if (!ok) {
      return next(new UnauthorizedError("Нэвтрэх нэр эсвэл нууц үг буруу."));
    }

    await signIn(
      res,
      { admin, expiresIn: createExpireIn(24 * 14, "hours") },
      SESSION_SCOPE.AUTHORIZED,
    );
  },
);
