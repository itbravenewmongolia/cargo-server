import { Router } from "express";
import Joi from "joi";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { validate } from "../../../middlewares/validate.middleware";
import { getSetting } from "../../../model/Setting";

const schema = Joi.object({
  companyName: Joi.string().max(150).optional(),
  phone: Joi.string().max(30).optional().allow(""),
  email: Joi.string().email({ tlds: { allow: false } }).optional().allow(""),
  address: Joi.string().max(255).optional().allow(""),
  defaultCurrency: Joi.string().length(3).optional(),
  defaultVolumetricDivisor: Joi.number().integer().min(1).optional(),
  requirePaymentBeforeRelease: Joi.boolean().optional(),
  smsEnabled: Joi.boolean().optional(),
  pushEnabled: Joi.boolean().optional(),
});

export const settingUpdateRouter = Router().put(
  "/",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.SETTING, "isEdit"),
  async (req: Request, res: Response) => {
    const setting = await getSetting();
    setting.set(req.body);
    await setting.save();
    res.status(200).json(setting);
  },
);
