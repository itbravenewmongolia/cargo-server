import { Router } from "express";
import Joi from "joi";
import { NOTIFY_CHANNEL, PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { objectId, validate } from "../../../middlewares/validate.middleware";
import { Notification } from "../../../model/Notification";

const schema = Joi.object({
  query: Joi.string().optional().allow(null, ""),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  channel: Joi.string().valid(...NOTIFY_CHANNEL).optional().allow(null, ""),
  customer: objectId.optional().allow(null, ""),
});

export const notificationListRouter = Router().get(
  "/",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.NOTIFICATION, "isRead"),
  async (req: Request, res: Response) => {
    const { page = 1, limit = 20, channel, customer } = req.query as unknown as {
      page: number;
      limit: number;
      channel?: string;
      customer?: string;
    };
    const filters: Record<string, any> = { deletedAt: null };
    if (channel) filters.channel = channel;
    if (customer) filters.customer = customer;

    const count = await Notification.countDocuments(filters);
    const rows = await Notification.find(filters)
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .populate({ path: "customer", select: "firstName lastName cargoCode" })
      .lean();

    res.status(200).json({ count, rows });
  },
);
