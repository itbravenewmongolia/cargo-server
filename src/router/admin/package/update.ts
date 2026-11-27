import { NextFunction, Router } from "express";
import Joi from "joi";
import { PACKAGE_STATUS, PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { validate } from "../../../middlewares/validate.middleware";
import { Package } from "../../../model/Package";
import {
  assertReleaseAllowed,
  loadActiveRouteAndTariff,
} from "../../../utils/cargo-links";
import { NotfoundError } from "../../../utils/error-handlers";
import { quoteCargo } from "../../../utils/quote-cargo";
import { canSeeWarehouses } from "../../../utils/warehouse-access";

const schema = Joi.object({
  description: Joi.string().max(500).optional().allow(null, ""),
  trackingNumber: Joi.string().max(80).optional().allow(null, ""),
  weightKg: Joi.number().min(0).optional(),
  lengthCm: Joi.number().min(0).optional(),
  widthCm: Joi.number().min(0).optional(),
  heightCm: Joi.number().min(0).optional(),
  status: Joi.string().valid(...PACKAGE_STATUS).optional(),
});

export const packageUpdateRouter = Router().put(
  "/:id",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.PACKAGE, "isEdit"),
  async (req: Request, res: Response, next: NextFunction) => {
    const pkg = await Package.findOne({ _id: req.params.id, deletedAt: null });
    if (!pkg) return next(new NotfoundError("Ачаа олдсонгүй."));
    if (
      !canSeeWarehouses(req.admin, [
        pkg.originWarehouse,
        pkg.currentWarehouse,
        pkg.destinationWarehouse,
      ])
    ) {
      return next(new NotfoundError("Ачаа олдсонгүй."));
    }

    const nextStatus = req.body.status as string | undefined;
    if (nextStatus === "DELIVERED") {
      await assertReleaseAllowed(pkg);
    }

    const weightKg = req.body.weightKg ?? pkg.weightKg;
    const lengthCm = req.body.lengthCm ?? pkg.lengthCm;
    const widthCm = req.body.widthCm ?? pkg.widthCm;
    const heightCm = req.body.heightCm ?? pkg.heightCm;
    const measured =
      req.body.weightKg !== undefined ||
      req.body.lengthCm !== undefined ||
      req.body.widthCm !== undefined ||
      req.body.heightCm !== undefined;

    if (measured) {
      const { tariff } = await loadActiveRouteAndTariff(
        String(pkg.originWarehouse),
        String(pkg.destinationWarehouse),
      );
      const quote = quoteCargo({
        weightKg,
        lengthCm,
        widthCm,
        heightCm,
        volumetricDivisor: tariff.volumetricDivisor,
        basis: tariff.chargeableWeightBasis,
        pricePerKg: tariff.pricePerKg,
        minimumCharge: tariff.minimumCharge,
        extraFees: tariff.extraFees,
      });
      pkg.set({
        tariff: tariff._id,
        weightKg,
        lengthCm,
        widthCm,
        heightCm,
        volumetricWeightKg: quote.volumetricWeightKg,
        chargeableWeightKg: quote.chargeableWeightKg,
        pricePerKg: tariff.pricePerKg,
        freightAmount: quote.freightAmount,
        feesTotal: quote.feesTotal,
        extraFees: tariff.extraFees,
        currency: tariff.currency,
      });
    }

    if (req.body.description !== undefined) pkg.set({ description: req.body.description || null });
    if (req.body.trackingNumber !== undefined) {
      pkg.set({ trackingNumber: req.body.trackingNumber || null });
    }
    if (nextStatus) {
      pkg.set({ status: nextStatus });
      if (nextStatus === "RECEIVED_AT_DESTINATION" || nextStatus === "READY_FOR_PICKUP" || nextStatus === "DELIVERED") {
        pkg.set({ currentWarehouse: pkg.destinationWarehouse });
      }
    }

    await pkg.save();
    res.status(200).json(pkg);
  },
);
