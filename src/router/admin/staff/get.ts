import { NextFunction, Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Admin } from "../../../model/Admin";
import { NotfoundError } from "../../../utils/error-handlers";

export const staffGetRouter = Router().get(
  "/:id",
  auth,
  requirePermission(PERMISSION_CODE.STAFF, "isRead"),
  async (req: Request, res: Response, next: NextFunction) => {
    const staff = await Admin.findOne({ _id: req.params.id, deletedAt: null })
      .populate([
        { path: "role", model: "Role" },
        { path: "warehouseIds", model: "Warehouse" },
      ])
      .lean();
    if (!staff) return next(new NotfoundError("Ажилтан олдсонгүй."));
    res.status(200).json(staff);
  },
);
