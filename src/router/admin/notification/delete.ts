import { NextFunction, Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Notification } from "../../../model/Notification";
import { NotfoundError } from "../../../utils/error-handlers";

export const notificationDeleteRouter = Router().delete(
  "/:id",
  auth,
  requirePermission(PERMISSION_CODE.NOTIFICATION, "isRemove"),
  async (req: Request, res: Response, next: NextFunction) => {
    const notification = await Notification.findOne({
      _id: req.params.id,
      deletedAt: null,
    });
    if (!notification) return next(new NotfoundError("Мэдэгдэл олдсонгүй."));
    notification.set({ deletedAt: new Date(), deletedBy: req.admin?._id });
    await notification.save();
    res.status(200).json({ success: true });
  },
);
