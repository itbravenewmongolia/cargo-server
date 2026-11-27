import { NextFunction, Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Tariff } from "../../../model/Tariff";
import { NotfoundError } from "../../../utils/error-handlers";

export const tariffGetRouter = Router().get(
  "/:id",
  auth,
  requirePermission(PERMISSION_CODE.TARIFF, "isRead"),
  async (req: Request, res: Response, next: NextFunction) => {
    const tariff = await Tariff.findOne({ _id: req.params.id, deletedAt: null })
      .populate({ path: "route", model: "Route" })
      .lean();
    if (!tariff) return next(new NotfoundError("Тариф олдсонгүй."));
    res.status(200).json(tariff);
  },
);
