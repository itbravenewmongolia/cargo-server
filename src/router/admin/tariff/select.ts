import { Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Tariff } from "../../../model/Tariff";

export const tariffSelectRouter = Router().get(
  "/select",
  auth,
  requirePermission(PERMISSION_CODE.TARIFF, "isRead"),
  async (_req: Request, res: Response) => {
    const rows = await Tariff.find({ deletedAt: null, isActive: true })
      .select("code name route pricePerKg currency serviceType")
      .sort({ name: 1 })
      .limit(200)
      .lean();
    res.status(200).json({ rows });
  },
);
