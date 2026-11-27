import { NextFunction, Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Permission } from "../../../model/Permission";
import { Role } from "../../../model/Role";
import { NotfoundError } from "../../../utils/error-handlers";

export const roleGetRouter = Router().get(
  "/:id",
  auth,
  requirePermission(PERMISSION_CODE.ROLE, "isRead"),
  async (req: Request, res: Response, next: NextFunction) => {
    const role = await Role.findOne({ _id: req.params.id, deletedAt: null }).lean();
    if (!role) return next(new NotfoundError("Эрх олдсонгүй."));
    const permissions = await Permission.find({ role: String(role._id) }).lean();
    res.status(200).json({ ...role, permissions });
  },
);
