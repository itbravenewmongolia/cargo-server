import { NextFunction, Router } from "express";
import Joi from "joi";
import moment from "moment";
import { validate } from "../../../../middlewares/validate.middleware";
import { Request, Response } from "../../../../middlewares/admin-sign";
import { createExpireIn } from "../../../../middlewares/admin-sign";
import { Admin } from "../../../../model/Admin";
import { AdminOtp } from "../../../../model/AdminOtp";
import { sendResendEmail } from "../../../../utils/resend/mailer";
import { logger } from "../../../../utils/logger";
import { config } from "../../../../config";
import {
  ADMIN_OTP_EXPIRE_MINUTES,
  ADMIN_OTP_RESEND_COOLDOWN_SECONDS,
  isAdminOtpEmailAllowed,
  normalizeAdminEmail,
} from "../../../../constant";

const schema = Joi.object({
  email: Joi.string().email().required(),
});

const maskEmail = (email: string) => {
  const [name, domain] = email.split("@");
  if (!name || !domain) return email;
  const visible = name.slice(0, 2);
  return `${visible}${"*".repeat(Math.max(name.length - visible.length, 0))}@${domain}`;
};
// Хэн ч email хийж админ эсэхийг тандаж мэдэхээс сэргийлж, зөвшөөрөгдсөн
// эсэхээс үл хамааран ижил хариу буцаана (enumeration хамгаалалт).
export const authOtpGetRouter = Router().post(
  "/otp/get",
  validate(schema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const email = normalizeAdminEmail(req.body.email);
      const expireAt = createExpireIn(ADMIN_OTP_EXPIRE_MINUTES, "minutes");

      const genericResponse = () =>
        res.json({
          otpMethod: "EMAIL",
          otpCharset: "NUMERIC",
          expiryIn: new Date(expireAt * 1000),
          message: `Хэрэв энэ хаяг зөвшөөрөгдсөн бол ${maskEmail(email)} руу нэг удаагийн код илгээгдлээ.`,
        });

      if (!isAdminOtpEmailAllowed(email)) {
        logger.warn(`[ADMIN_OTP] зөвшөөрөгдөөгүй email оролдлого: ${email}`);
        return genericResponse();
      }

      const admin = await Admin.findOne({ email });
      if (!admin) {
        logger.warn(
          `[ADMIN_OTP] allowlist-д байгаа ч Admin бичлэг олдсонгүй: ${email}`,
        );
        return genericResponse();
      }

      // Cooldown — хэт ойрхон дахин код авахаас сэргийлнэ.
      const recent = await AdminOtp.findOne({
        admin: admin._id,
        otpStatus: "NEW",
      }).sort({ _id: -1 });
      if (
        recent &&
        moment(new Date()).diff(moment(recent.otpMethodSent), "seconds") <
          ADMIN_OTP_RESEND_COOLDOWN_SECONDS
      ) {
        return genericResponse();
      }

      // Өмнөх NEW кодуудыг хүчингүй болгоно (нэг л идэвхтэй код).
      await AdminOtp.updateMany(
        { admin: admin._id, otpStatus: "NEW" },
        { otpStatus: "EXPIRED", otpStatusDate: new Date() },
      );

      const otp = new AdminOtp({
        admin: admin._id,
        email,
        otpStatus: "NEW",
        otpMethodSent: new Date(),
        otpStatusDate: new Date(),
        attempts: 0,
        ipAddress: req.useragent?.geoIp?.ipAddress,
      });

      const code = await otp.generateCode();
      await otp.save();

      if (config.SERVER_ENV !== "production") {
        logger.debug(`[ADMIN_OTP] ${email} → код: ${code}`);
      }

      const sent = await sendResendEmail({
        to: email,
        subject: "Admin нэвтрэх код / Admin login code",
        html: `<p>Таны admin нэвтрэх код / Your admin login code: <strong style="font-size:20px;letter-spacing:2px">${code}</strong></p><p>Энэ код ${ADMIN_OTP_EXPIRE_MINUTES} минутын дотор хүчинтэй / This code expires in ${ADMIN_OTP_EXPIRE_MINUTES} minutes.</p>`,
      });

      if (!sent.ok) {
        if (config.SERVER_ENV === "production") {
          return next(sent.error);
        }
        logger.warn(
          `[ADMIN_OTP] Resend email амжилтгүй (dev, үл тоомсорлов): ${sent.error.message}`,
        );
      }

      return genericResponse();
    } catch (error) {
      logger.error({ err: error }, "[ADMIN_OTP] get error");
      return next(error);
    }
  },
);
