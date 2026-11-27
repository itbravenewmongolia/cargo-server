import { NextFunction, Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Admin } from "../../../model/Admin";
import { NotfoundError, ValidationError } from "../../../utils/error-handlers";

export const staffDeleteRouter = Router().delete(
  "/:id",
  auth,
  requirePermission(PERMISSION_CODE.STAFF, "isRemove"),
  async (req: Request, res: Response, next: NextFunction) => {
    const staff = await Admin.findOne({ _id: req.params.id, deletedAt: null });
    if (!staff) return next(new NotfoundError("Ажилтан олдсонгүй."));
    if (String(staff._id) === String(req.admin?._id)) {
      return next(new ValidationError("Өөрийгөө устгах боломжгүй."));
    }
    if (staff.isSuperAdmin) {
      const supers = await Admin.countDocuments({
        isSuperAdmin: true,
        deletedAt: null,
      });
      if (supers <= 1) {
        return next(new ValidationError("Сүүлийн super admin-ийг устгахгүй."));
      }
    }

    staff.set({ deletedAt: new Date(), deletedBy: req.admin?._id });
    await staff.save();
    res.status(200).json({ success: true });
  },
);
