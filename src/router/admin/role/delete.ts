import { NextFunction, Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Admin } from "../../../model/Admin";
import { Permission } from "../../../model/Permission";
import { Role } from "../../../model/Role";
import { NotfoundError, ValidationError } from "../../../utils/error-handlers";

export const roleDeleteRouter = Router().delete(
  "/:id",
  auth,
  requirePermission(PERMISSION_CODE.ROLE, "isRemove"),
  async (req: Request, res: Response, next: NextFunction) => {
    const role = await Role.findOne({ _id: req.params.id, deletedAt: null });
    if (!role) return next(new NotfoundError("Эрх олдсонгүй."));

    const used = await Admin.exists({ role: role._id, deletedAt: null });
    if (used) return next(new ValidationError("Ажилтанд оноогдсон эрхийг устгахгүй."));

    await Permission.deleteMany({ role: String(role._id) });
    role.set({ deletedAt: new Date() });
    await role.save();
    res.status(200).json({ success: true });
  },
);
