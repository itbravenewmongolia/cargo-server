import { Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Customer } from "../../../model/Customer";

export const customerSelectRouter = Router().get(
  "/select",
  auth,
  requirePermission(PERMISSION_CODE.CUSTOMER, "isRead"),
  async (_req: Request, res: Response) => {
    const rows = await Customer.find({ deletedAt: null })
      .select("firstName lastName cargoCode phone email")
      .sort({ firstName: 1 })
      .limit(200)
      .lean();
    res.status(200).json({ rows });
  },
);
