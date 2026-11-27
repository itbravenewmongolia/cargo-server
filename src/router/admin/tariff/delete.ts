import { NextFunction, Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Package } from "../../../model/Package";
import { Tariff } from "../../../model/Tariff";
import { NotfoundError, ValidationError } from "../../../utils/error-handlers";

export const tariffDeleteRouter = Router().delete(
  "/:id",
  auth,
  requirePermission(PERMISSION_CODE.TARIFF, "isRemove"),
  async (req: Request, res: Response, next: NextFunction) => {
    const tariff = await Tariff.findOne({ _id: req.params.id, deletedAt: null });
    if (!tariff) return next(new NotfoundError("Тариф олдсонгүй."));

    const used = await Package.exists({ tariff: tariff._id, deletedAt: null });
    if (used) {
      return next(new ValidationError("Ачаанд хэрэглэгдсэн тарифыг устгахгүй. Идэвхгүй болгоно уу."));
    }

    tariff.set({ deletedAt: new Date(), deletedBy: req.admin?._id });
    await tariff.save();
    res.status(200).json({ success: true });
  },
);
