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
  firstName: Joi.string().max(100).optional(),
  lastName: Joi.string().max(100).optional(),
  phone: Joi.string().max(30).optional().allow(null, ""),
  role: objectId.optional(),
  warehouseIds: Joi.array().items(objectId).optional(),
  password: Joi.string().min(8).max(72).optional(),
  userSuspended: Joi.boolean().optional(),
  isSuperAdmin: Joi.boolean().optional(),
});

export const staffUpdateRouter = Router().put(
  "/:id",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.STAFF, "isEdit"),
  async (req: Request, res: Response, next: NextFunction) => {
    const staff = await Admin.findOne({ _id: req.params.id, deletedAt: null });
    if (!staff) return next(new NotfoundError("Ажилтан олдсонгүй."));

    if (req.body.role) {
      const role = await Role.findOne({ _id: req.body.role, deletedAt: null });
      if (!role) return next(new NotfoundError("Эрх олдсонгүй."));
    }
    if (req.body.warehouseIds) {
      const ids = req.body.warehouseIds as string[];
      const count = await Warehouse.countDocuments({ _id: { $in: ids }, deletedAt: null });
      if (count !== ids.length) return next(new NotfoundError("Агуулах олдсонгүй."));
    }
    if (req.body.isSuperAdmin !== undefined && !req.admin?.isSuperAdmin) {
      return next(new ValidationError("Super admin эрхийг зөвхөн super admin өөрчилнө."));
    }

    const { password, ...rest } = req.body;
    staff.set(rest);
    await staff.save();
    if (password) await staff.createPassword(password);
    res.status(200).json(staff);
  },
);
