import { NextFunction, Router } from "express";
import Joi from "joi";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { objectId, validate } from "../../../middlewares/validate.middleware";
import { Customer } from "../../../model/Customer";
import { Package } from "../../../model/Package";
import { Warehouse } from "../../../model/Warehouse";
import { loadActiveRouteAndTariff } from "../../../utils/cargo-links";
import { NotfoundError, ValidationError } from "../../../utils/error-handlers";
import { getCode } from "../../../utils/get-code";
import { quoteCargo } from "../../../utils/quote-cargo";
import { assertWarehouseAccess } from "../../../utils/warehouse-access";

const schema = Joi.object({
  customer: objectId.required(),
  originWarehouse: objectId.required(),
  destinationWarehouse: objectId.required(),
  description: Joi.string().max(500).optional().allow(null, ""),
  trackingNumber: Joi.string().max(80).optional().allow(null, ""),
  weightKg: Joi.number().min(0).required(),
  lengthCm: Joi.number().min(0).optional().default(0),
  widthCm: Joi.number().min(0).optional().default(0),
  heightCm: Joi.number().min(0).optional().default(0),
});

export const packageCreateRouter = Router().post(
  "/",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.PACKAGE, "isWrite"),
  async (req: Request, res: Response, next: NextFunction) => {
    const body = req.body as {
      customer: string;
      originWarehouse: string;
      destinationWarehouse: string;
      description?: string;
      trackingNumber?: string;
      weightKg: number;
      lengthCm: number;
      widthCm: number;
      heightCm: number;
    };

    if (body.originWarehouse === body.destinationWarehouse) {
      return next(new ValidationError("Гарах болон очих агуулах өөр байна."));
    }

    const [customer, origin, destination] = await Promise.all([
      Customer.findOne({ _id: body.customer, deletedAt: null }),
      Warehouse.findOne({ _id: body.originWarehouse, deletedAt: null, isActive: true }),
      Warehouse.findOne({ _id: body.destinationWarehouse, deletedAt: null, isActive: true }),
    ]);
    if (!customer) return next(new NotfoundError("Хэрэглэгч олдсонгүй."));
    if (!origin || !destination) return next(new NotfoundError("Агуулах олдсонгүй."));
    assertWarehouseAccess(req.admin, origin._id);

    const { tariff } = await loadActiveRouteAndTariff(body.originWarehouse, body.destinationWarehouse);
    const quote = quoteCargo({
      weightKg: body.weightKg,
      lengthCm: body.lengthCm,
      widthCm: body.widthCm,
      heightCm: body.heightCm,
      volumetricDivisor: tariff.volumetricDivisor,
      basis: tariff.chargeableWeightBasis,
      pricePerKg: tariff.pricePerKg,
      minimumCharge: tariff.minimumCharge,
      extraFees: tariff.extraFees,
    });

    const pkg = await Package.create({
      code: `PKG-${await getCode("PACKAGE")}`,
      customer: customer._id,
      originWarehouse: origin._id,
      currentWarehouse: origin._id,
      destinationWarehouse: destination._id,
      tariff: tariff._id,
      status: "RECEIVED_AT_ORIGIN",
      description: body.description || null,
      trackingNumber: body.trackingNumber || null,
      weightKg: body.weightKg,
      lengthCm: body.lengthCm,
      widthCm: body.widthCm,
      heightCm: body.heightCm,
      volumetricWeightKg: quote.volumetricWeightKg,
      chargeableWeightKg: quote.chargeableWeightKg,
      pricePerKg: tariff.pricePerKg,
      freightAmount: quote.freightAmount,
      feesTotal: quote.feesTotal,
      extraFees: tariff.extraFees,
      currency: tariff.currency,
      createdBy: req.admin?._id,
    });

    res.status(200).json(pkg);
  },
);
