import { NextFunction, Router } from "express";
import Joi from "joi";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { validate } from "../../../middlewares/validate.middleware";
import { Role } from "../../../model/Role";
import { NotfoundError, ValidationError } from "../../../utils/error-handlers";
import { syncRolePermissions } from "./sync";

const flag = Joi.boolean().optional();
const schema = Joi.object({
  name: Joi.string().max(100).optional(),
  description: Joi.string().max(500).optional().allow(null, ""),
  status: Joi.boolean().optional(),
  permissions: Joi.array()
    .items(
      Joi.object({
        code: Joi.string().required(),
        isFull: flag,
        isRead: flag,
        isWrite: flag,
        isEdit: flag,
        isRemove: flag,
        isExport: flag,
        isApprove: flag,
      }),
    )
    .optional(),
});

export const roleUpdateRouter = Router().put(
  "/:id",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.ROLE, "isEdit"),
  async (req: Request, res: Response, next: NextFunction) => {
    const role = await Role.findOne({ _id: req.params.id, deletedAt: null });
    if (!role) return next(new NotfoundError("Эрх олдсонгүй."));

    if (req.body.name) {
      const name = String(req.body.name).trim();
      const duplicate = await Role.findOne({
        _id: { $ne: role._id },
        name,
        deletedAt: null,
      });
      if (duplicate) return next(new ValidationError("Эрхийн нэр давхардаж байна."));
      role.set({ name });
    }
    if (req.body.description !== undefined) role.set({ description: req.body.description || "" });
    if (req.body.status !== undefined) role.set({ status: req.body.status });
    role.set({ updatedBy: req.admin?._id });
    await role.save();

    if (req.body.permissions) {
      await syncRolePermissions(role._id, req.body.permissions);
    }
    res.status(200).json(role);
  },
);
