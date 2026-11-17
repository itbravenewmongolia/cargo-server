import { NextFunction, Request, Response } from "express";
import { IPermission } from "../model/Permission";
import { PermissionCode } from "../constant";
import { ForbiddenError } from "../utils/error-handlers";

export type PermissionAction =
  | "isRead"
  | "isWrite"
  | "isEdit"
  | "isRemove"
  | "isApprove"
  | "isExport";

interface PermissionRequest extends Request {
  permissions?: IPermission[];
}

/**
 * Route-д шаардлагатай эрхийг шалгана. `req.permissions`-ийг admin-auth
 * middleware урьдчилан populate хийсэн байх ёстой. Super admin isFull-тэй тул
 * автоматаар нэвтэрнэ.
 */
export const requirePermission =
  (code: PermissionCode, action: PermissionAction) =>
  (req: PermissionRequest, _res: Response, next: NextFunction) => {
    const perm = (req.permissions || []).find((p) => p.code === code);
    if (perm && (perm.isFull || perm[action])) {
      return next();
    }
    return next(new ForbiddenError("Хандах эрх хүрэлцэхгүй байна."));
  };
