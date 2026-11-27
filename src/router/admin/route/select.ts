import { Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Route } from "../../../model/Route";

export const routeSelectRouter = Router().get(
  "/select",
  auth,
  requirePermission(PERMISSION_CODE.ROUTE, "isRead"),
  async (_req: Request, res: Response) => {
    const rows = await Route.find({ deletedAt: null, isActive: true })
      .select("code name originWarehouse destinationWarehouse originCountry destinationCountry")
      .populate([
        { path: "originWarehouse", select: "code name type" },
        { path: "destinationWarehouse", select: "code name type" },
      ])
      .sort({ name: 1 })
      .limit(200)
      .lean();
    res.status(200).json({ rows });
  },
);
