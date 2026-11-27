import express, { NextFunction } from "express";
import fileUpload from "express-fileupload";
import jwt from "jsonwebtoken";
import { config } from "../config";
import { permissions, SESSION_SCOPE, TOKEN_ACTOR } from "../constant";
import { ObjectId } from "../helpers";
import { Admin, IAdmin } from "../model/Admin";
import { IPermission, Permission } from "../model/Permission";
import { UnauthorizedError, ValidationError } from "../utils/error-handlers";

export type JwtExpPayload = {
  aid: string;
  typ: string;
  scp: string;
};

export interface Request extends express.Request {
  admin?: IAdmin | null;
  permissions?: IPermission[];
}

export type ExpressFiles = {
  file: fileUpload.UploadedFile;
};

export type Response = express.Response;

/**
 * Admin (дотоод ажилтан)-ы JWT-г шалгаж, эрхийг (permissions) populate хийнэ.
 * Super admin бол бүх эрхийг isFull-тэйгээр авна.
 */
export const auth = async (req: Request, _res: Response, next: NextFunction) => {
  const header = `${req.headers.authorization}`;
  try {
    let decoded: JwtExpPayload;
    try {
      decoded = jwt.verify(
        header?.split(" ")[1],
        config.JWT_API_SECRET,
      ) as JwtExpPayload;
    } catch (err) {
      return next(new UnauthorizedError("Нэвтрэлт олдсонгүй."));
    }

    // Багшийн token-оор админ route руу орохоос сэргийлнэ.
    if (decoded?.typ !== TOKEN_ACTOR.ADMIN) {
      return next(new UnauthorizedError("Нэвтрэлт олдсонгүй."));
    }

    // Зөвхөн бүрэн эрхтэй (AUTHORIZED) session-ийг зөвшөөрнө.
    if (decoded?.scp !== SESSION_SCOPE.AUTHORIZED) {
      return next(new UnauthorizedError("Session эрх хүрэлцэхгүй байна."));
    }

    const admin = await Admin.findOne({
      _id: ObjectId(decoded?.aid),
      deletedAt: null,
    });

    if (!admin) {
      return next(new ValidationError("Админ олдсонгүй."));
    }
    if (admin.userSuspended) {
      return next(new UnauthorizedError("Хэрэглэгч түдгэлзүүлэгдсэн."));
    }

    req.admin = admin;

    if (admin.isSuperAdmin) {
      req.permissions = permissions.map(
        (iter) =>
          new Permission({
            code: iter.code,
            isFull: iter.isFull === "on",
            isRead: iter.isRead === "on",
            isWrite: iter.isWrite === "on",
            isEdit: iter.isEdit === "on",
            isRemove: iter.isRemove === "on",
            isExport: iter.isExport === "on",
            isApprove: iter.isApprove === "on",
          }),
      );
    } else if (admin.role) {
      req.permissions = await Permission.find({ role: String(admin.role) });
    } else {
      req.permissions = [];
    }

    next();
  } catch (err) {
    next(err);
  }
};
