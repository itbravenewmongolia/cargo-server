import { NextFunction, Router } from "express";
import Joi from "joi";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { objectId, validate } from "../../../middlewares/validate.middleware";
import { Admin } from "../../../model/Admin";
import { Role } from "../../../model/Role";
import { Warehouse } from "../../../model/Warehouse";
import { NotfoundError, ValidationError } from "../../../utils/error-handlers";

const schema = Joi.object({
  email: Joi.string().email({ tlds: { allow: false } }).required(),
  password: Joi.string().min(8).max(72).required(),
  firstName: Joi.string().max(100).required(),
  lastName: Joi.string().max(100).required(),
  phone: Joi.string().max(30).optional().allow(null, ""),
  role: objectId.required(),
  warehouseIds: Joi.array().items(objectId).optional().default([]),
  isSuperAdmin: Joi.boolean().optional(),
});

export const staffCreateRouter = Router().post(
  "/",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.STAFF, "isWrite"),
  async (req: Request, res: Response, next: NextFunction) => {
    const email = String(req.body.email).toLowerCase().trim();
    const exists = await Admin.findOne({ email, deletedAt: null });
    if (exists) return next(new ValidationError("Энэ имэйл бүртгэлтэй."));

    const role = await Role.findOne({ _id: req.body.role, deletedAt: null });
    if (!role) return next(new NotfoundError("Эрх олдсонгүй."));

    const warehouseIds: string[] = req.body.warehouseIds || [];
    if (warehouseIds.length) {
      const count = await Warehouse.countDocuments({
        _id: { $in: warehouseIds },
        deletedAt: null,
      });
      if (count !== warehouseIds.length) {
        return next(new NotfoundError("Агуулах олдсонгүй."));
      }
    }

    const isSuperAdmin = Boolean(req.body.isSuperAdmin) && Boolean(req.admin?.isSuperAdmin);
    const staff = new Admin({
      email,
      firstName: req.body.firstName,
      lastName: req.body.lastName,
      phone: req.body.phone || null,
      role: role._id,
      warehouseIds,
      isSuperAdmin,
      userName: email,
    });
    await staff.save();
    await staff.createPassword(req.body.password);
    res.status(200).json(staff);
  },
);
