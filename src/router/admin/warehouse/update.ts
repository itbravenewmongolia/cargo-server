import { NextFunction, Router } from "express";
import Joi from "joi";
import { PERMISSION_CODE, WAREHOUSE_TYPE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { validate } from "../../../middlewares/validate.middleware";
import { Warehouse } from "../../../model/Warehouse";
import { NotfoundError, ValidationError } from "../../../utils/error-handlers";
import { assertWarehouseAccess } from "../../../utils/warehouse-access";

const schema = Joi.object({
  code: Joi.string().max(20).optional(),
  name: Joi.string().max(150).optional(),
  countryCode: Joi.string().length(2).optional(),
  city: Joi.string().max(100).optional(),
  addressLine: Joi.string().max(255).optional().allow(null, ""),
  timezone: Joi.string().max(64).optional(),
  type: Joi.string().valid(...WAREHOUSE_TYPE).optional(),
  phone: Joi.string().max(30).optional().allow(null, ""),
  isActive: Joi.boolean().optional(),
});

export const warehouseUpdateRouter = Router().put(
  "/:id",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.WAREHOUSE, "isEdit"),
  async (req: Request, res: Response, next: NextFunction) => {
    const warehouse = await Warehouse.findOne({ _id: req.params.id, deletedAt: null });
    if (!warehouse) return next(new NotfoundError("Агуулах олдсонгүй."));
    assertWarehouseAccess(req.admin, warehouse._id);

    const code = req.body.code ? String(req.body.code).toUpperCase().trim() : warehouse.code;
    const duplicate = await Warehouse.findOne({
      _id: { $ne: warehouse._id },
      code,
      deletedAt: null,
    });
    if (duplicate) return next(new ValidationError("Агуулахын код давхардаж байна."));

    warehouse.set({
      ...req.body,
      code,
      countryCode: req.body.countryCode
        ? String(req.body.countryCode).toUpperCase()
        : warehouse.countryCode,
    });
    await warehouse.save();
    res.status(200).json(warehouse);
  },
);
