import {
  NextFunction,
  Request,
  Response,
  RequestHandler,
  Router,
} from "express";
import crypto from "crypto";
import { ValidationError } from "./error-handlers";
import { ERRORS } from "../constant";
import { Image } from "../model/Image";
import { deleteFromR2, uploadToR2 } from "./r2";

const ALLOWED_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_BYTES = 10 * 1024 * 1024;

const extensionOf = (mime: string) => {
  if (mime === "image/jpeg") return "jpg";
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  return "gif";
};

export const createImageRouter = (auth: RequestHandler) =>
  Router().post(
    "/upload",
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      const file = req.files?.file;
      if (!file || Array.isArray(file)) {
        return next(new ValidationError(ERRORS.INVALID_FILES));
      }
      if (file.size > MAX_BYTES) {
        return next(new ValidationError("Зургийн хэмжээ 10MB-аас хэтэрсэн."));
      }
      if (!file.mimetype || !ALLOWED_MIMES.has(file.mimetype)) {
        return next(new ValidationError("Дэмжигдээгүй зургийн формат."));
      }

      const key = `images/${Date.now()}-${crypto.randomBytes(8).toString("hex")}.${extensionOf(file.mimetype)}`;
      let uploaded: { key: string; url: string } | null = null;
      try {
        uploaded = await uploadToR2({
          key,
          body: file.data,
          contentType: file.mimetype,
        });
        const image = await Image.create({
          name: file.name,
          url: uploaded.url,
          key: uploaded.key,
          blurHash: "",
          width: 0,
          height: 0,
          size: file.size,
          mime: file.mimetype,
        });
        res.status(200).json(image);
      } catch (error) {
        if (uploaded) {
          await deleteFromR2(uploaded.key).catch(() => undefined);
        }
        next(error);
      }
    },
  );
