import { Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { getSetting } from "../../../model/Setting";

export const settingGetRouter = Router().get(
  "/",
  auth,
  requirePermission(PERMISSION_CODE.SETTING, "isRead"),
  async (_req: Request, res: Response) => {
    const setting = await getSetting();
    res.status(200).json(setting);
  },
);
