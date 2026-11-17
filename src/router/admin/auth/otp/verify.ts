import { NextFunction, Router } from "express";
import Joi from "joi";
import { validate } from "../../../../middlewares/validate.middleware";
import {
  Request,
  Response,
  createExpireIn,
  signIn,
} from "../../../../middlewares/admin-sign";
import { Admin } from "../../../../model/Admin";
import { AdminOtp } from "../../../../model/AdminOtp";
import { Attempt } from "../../../../model/Attempt";
import {
  UnauthorizedError,
  NotfoundError,
} from "../../../../utils/error-handlers";
import { logger } from "../../../../utils/logger";
import {
  ATTEMPT_STATUS,
  SESSION_SCOPE,
  ADMIN_OTP_MAX_ATTEMPTS,
  isAdminOtpEmailAllowed,
  normalizeAdminEmail,
} from "../../../../constant";

const schema = Joi.object({
  email: Joi.string().email().required(),
  otpCode: Joi.string().max(6).required(),
});

export const authOtpVerifyRouter = Router().post(
  "/otp/verify",
  validate(schema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const email = normalizeAdminEmail(req.body.email);
      const { otpCode } = req.body as { otpCode: string };

      if (!isAdminOtpEmailAllowed(email)) {
        return next(new UnauthorizedError("Баталгаажуулах код буруу байна!"));
      }

      const otp = await AdminOtp.findOne({
        email,
        otpStatus: "NEW",
      }).sort({ _id: -1 });

      if (!otp) {
        return next(new UnauthorizedError("Баталгаажуулах код буруу байна!"));
      }

      if ((otp.attempts ?? 0) >= ADMIN_OTP_MAX_ATTEMPTS) {
        otp.set({ otpStatus: "EXPIRED", otpStatusDate: new Date() });
        await otp.save();
        return next(
          new UnauthorizedError(
            "Хэт олон удаа буруу оролдлоо. Шинэ код авна уу.",
          ),
        );
      }

      if (!otp.validateExpiryIn()) {
        otp.set({ otpStatus: "EXPIRED", otpStatusDate: new Date() });
        await otp.save();
        return next(
          new UnauthorizedError(
            "Баталгаажуулах кодны идэвхтэй хугацаа дууссан байна!",
          ),
        );
      }

      if (!(await otp.validateCode(otpCode))) {
        otp.set({ attempts: (otp.attempts ?? 0) + 1 });
        if (otp.attempts >= ADMIN_OTP_MAX_ATTEMPTS) {
          otp.set({ otpStatus: "EXPIRED", otpStatusDate: new Date() });
        }
        await otp.save();
        return next(new UnauthorizedError("Баталгаажуулах код буруу байна!"));
      }

      const admin = await Admin.findById(otp.admin);
      if (!admin) {
        return next(new NotfoundError("Хэрэглэгч олдсонгүй"));
      }

      // Кодыг ашигласан — дахин ашиглагдахгүй.
      otp.set({ otpStatus: "SUCCESS", otpStatusDate: new Date() });
      await otp.save();
      await AdminOtp.updateMany(
        { admin: admin._id, otpStatus: "NEW" },
        { otpStatus: "EXPIRED", otpStatusDate: new Date() },
      );

      await new Attempt({
        admin: admin,
        ipAddress: req.useragent?.geoIp?.ipAddress,
        attemptStatus: ATTEMPT_STATUS.SUCCESS,
        attemptStatusDate: new Date(),
      }).save();

      // signIn нь sessionScope хадгалж, cookie тавьж, JSON буцаана.
      signIn(
        res,
        {
          admin,
          expiresIn: createExpireIn(24 * 30, "hours"),
        },
        SESSION_SCOPE.AUTHORIZED,
      );
    } catch (error) {
      logger.error({ err: error }, "[ADMIN_OTP] verify error");
      return next(error);
    }
  },
);
