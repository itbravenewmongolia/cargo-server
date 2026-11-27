import { NextFunction, Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Notification } from "../../../model/Notification";
import { NotfoundError } from "../../../utils/error-handlers";

export const notificationGetRouter = Router().get(
  "/:id",
  auth,
  requirePermission(PERMISSION_CODE.NOTIFICATION, "isRead"),
  async (req: Request, res: Response, next: NextFunction) => {
    const notification = await Notification.findOne({
      _id: req.params.id,
      deletedAt: null,
    })
      .populate({ path: "customer", model: "Customer" })
      .lean();
    if (!notification) return next(new NotfoundError("Мэдэгдэл олдсонгүй."));
    res.status(200).json(notification);
  },
);
