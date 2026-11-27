import { Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { dashboardSummary } from "../../../utils/cargo-links";

export const dashboardRouter = Router().get(
  "/",
  auth,
  requirePermission(PERMISSION_CODE.DASHBOARD, "isRead"),
  async (req: Request, res: Response) => {
    const summary = await dashboardSummary(req.admin || null);
    res.status(200).json(summary);
  },
);
