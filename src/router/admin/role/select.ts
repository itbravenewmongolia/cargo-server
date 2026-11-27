import { Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Role } from "../../../model/Role";

export const roleSelectRouter = Router().get(
  "/select",
  auth,
  requirePermission(PERMISSION_CODE.ROLE, "isRead"),
  async (_req: Request, res: Response) => {
    const rows = await Role.find({ deletedAt: null, status: true })
      .select("name description")
      .sort({ name: 1 })
      .limit(200)
      .lean();
    res.status(200).json({ rows });
  },
);
