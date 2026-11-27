import { NextFunction, Router } from "express";
import Joi from "joi";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { validate } from "../../../middlewares/validate.middleware";
import { Role } from "../../../model/Role";
import { ValidationError } from "../../../utils/error-handlers";
import { syncRolePermissions } from "./sync";

const flag = Joi.boolean().optional();
const schema = Joi.object({
  name: Joi.string().max(100).required(),
  description: Joi.string().max(500).optional().allow(null, ""),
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
    .optional()
    .default([]),
});

export const roleCreateRouter = Router().post(
  "/",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.ROLE, "isWrite"),
  async (req: Request, res: Response, next: NextFunction) => {
    const name = String(req.body.name).trim();
    const duplicate = await Role.findOne({ name, deletedAt: null });
    if (duplicate) return next(new ValidationError("Эрхийн нэр давхардаж байна."));

    const role = await Role.create({
      name,
      description: req.body.description || "",
      createdBy: req.admin?._id,
    });
    await syncRolePermissions(role._id, req.body.permissions || []);
    res.status(200).json(role);
  },
);
