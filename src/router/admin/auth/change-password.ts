import { NextFunction, Router } from "express";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { validate } from "../../../middlewares/validate.middleware";
import { Admin } from "../../../model/Admin";
import { ValidationError } from "../../../utils/error-handlers";
import Joi from "joi";

const schema = Joi.object({
  oldPassword: Joi.string().required(),
  newPassword: Joi.string().required(),
});

type IBody = {
  oldPassword: string;
  newPassword: string;
};

export const authChangePasswordRouter = Router().post(
  "/change-password",
  validate(schema),
  auth,
  async (req: Request, res: Response, next: NextFunction) => {
    const { oldPassword, newPassword }: IBody = req.body;

    const admin = await Admin.findOne({
      _id: req.admin?._id,
      deletedAt: null,
    }).select("+password");

    if (!admin) {
      return next(new ValidationError("Админ олдсонгүй"));
    }

    if (!(await admin.validatePassword(oldPassword))) {
      return next(new ValidationError("Нууц үг буруу байна!"));
    }

    await admin.createPassword(newPassword);

    res.status(200).json({ message: "Нууц үг амжилттай өөрчлөгдлөө" });
  },
);
