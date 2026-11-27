import { NextFunction, Router } from "express";
import Joi from "joi";
import { NOTIFY_CHANNEL, PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { objectId, validate } from "../../../middlewares/validate.middleware";
import { Customer } from "../../../model/Customer";
import { recordNotification } from "../../../utils/cargo-links";
import { NotfoundError } from "../../../utils/error-handlers";

const schema = Joi.object({
  customer: objectId.optional().allow(null),
  channel: Joi.string().valid(...NOTIFY_CHANNEL).required(),
  title: Joi.string().max(150).required(),
  body: Joi.string().max(1000).required(),
});

export const notificationCreateRouter = Router().post(
  "/",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.NOTIFICATION, "isWrite"),
  async (req: Request, res: Response, next: NextFunction) => {
    if (req.body.customer) {
      const customer = await Customer.findOne({ _id: req.body.customer, deletedAt: null });
      if (!customer) return next(new NotfoundError("Хэрэглэгч олдсонгүй."));
    }

    const notification = await recordNotification({
      customerId: req.body.customer,
      channel: req.body.channel,
      title: req.body.title,
      body: req.body.body,
      createdBy: req.admin?._id,
    });
    res.status(200).json(notification);
  },
);
