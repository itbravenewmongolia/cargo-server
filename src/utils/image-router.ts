import {
  NextFunction,
  Request,
  Response,
  RequestHandler,
  Router,
} from "express";
import { imageSize } from "image-size";
import crypto from "crypto";
import sharp from "sharp";
import { encode } from "blurhash";
import { ValidationError } from "./error-handlers";
import { ERRORS } from "../constant";
import { uploadToS3 } from "../aws/upload";
import { Image } from "../model/Image";
import { logger } from "./logger";

const ALLOWED_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_BYTES = 25 * 1024 * 1024;

const WEBP_QUALITY = 85;
const WEBP_EFFORT = 4;
const MAX_DIMENSION = 3840;

const BLURHASH_SIZE = 32;
const BLURHASH_COMPONENTS_X = 4;
const BLURHASH_COMPONENTS_Y = 3;

let cachedFallbackBlurHash: string | null = null;
const getFallbackBlurHash = async (): Promise<string> => {
  if (cachedFallbackBlurHash !== null) return cachedFallbackBlurHash;
  try {
    const { data, info } = await sharp({
      create: {
        width: 4,
        height: 3,
        channels: 4,
        background: { r: 229, g: 231, b: 235, alpha: 1 },
      },
    })
      .raw()
      .ensureAlpha()
      .toBuffer({ resolveWithObject: true });
    cachedFallbackBlurHash = encode(
      new Uint8ClampedArray(data),
      info.width,
      info.height,
      BLURHASH_COMPONENTS_X,
      BLURHASH_COMPONENTS_Y,
    );
  } catch {
    cachedFallbackBlurHash = "";
  }
  return cachedFallbackBlurHash;
};

// Blurhash бол зөвхөн placeholder — бүтэлгүйтвэл upload зогсоохгүй, саарал fallback.
const computeBlurHash = async (buffer: Buffer): Promise<string> => {
  try {
    const { data, info } = await sharp(buffer)
      .raw()
      .ensureAlpha()
      .resize(BLURHASH_SIZE, BLURHASH_SIZE, { fit: "inside" })
      .toBuffer({ resolveWithObject: true });

    return encode(
      new Uint8ClampedArray(data),
      info.width,
      info.height,
      BLURHASH_COMPONENTS_X,
      BLURHASH_COMPONENTS_Y,
    );
  } catch (error: any) {
    logger.error({ err: error }, "Blurhash encode failed, using fallback");
    return getFallbackBlurHash();
  }
};

export const createImageUploadRouter = (auth: RequestHandler) =>
  Router().post(
    "/upload",
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      const file = req.files?.file;
      if (!file) return next(new ValidationError(ERRORS.INVALID_FILES));

      try {
        const fileObj = Array.isArray(file) ? file[0] : file;
        const mime = (fileObj as any).mimetype as string | undefined;
        const sizeBytes = (fileObj as any).size as number | undefined;

        if (sizeBytes && sizeBytes > MAX_BYTES) {
          return next(new ValidationError("Зургийн хэмжээ 25MB-аас хэтэрсэн."));
        }
        if (mime && !ALLOWED_MIMES.has(mime)) {
          return next(new ValidationError("Дэмжигдээгүй зургийн формат."));
        }

        const originalName = fileObj.name;
        let buffer = fileObj.data as Buffer;

        const isGif = mime === "image/gif";
        if (!isGif) {
          const isPng = mime === "image/png";
          buffer = await sharp(buffer)
            .rotate()
            .resize({
              width: MAX_DIMENSION,
              height: MAX_DIMENSION,
              fit: "inside",
              withoutEnlargement: true,
            })
            .webp(
              isPng
                ? { quality: 90, effort: WEBP_EFFORT }
                : {
                    quality: WEBP_QUALITY,
                    effort: WEBP_EFFORT,
                    smartSubsample: true,
                  },
            )
            .toBuffer();
        }

        const dims = imageSize(new Uint8Array(buffer));
        if (!dims?.width || !dims?.height) {
          return next(new ValidationError("Зургийн хэмжээс буруу."));
        }

        const finalMime = isGif ? mime : "image/webp";
        const ext = isGif ? ".gif" : ".webp";
        const hash = crypto.randomBytes(8).toString("hex");
        const key = `images/${Date.now()}-${hash}${ext}`;

        const blurHash = await computeBlurHash(buffer);

        const uploaded = await uploadToS3({ key, buffer, contentType: finalMime });

        const image = new Image({
          name: originalName,
          url: uploaded.url,
          key: uploaded.key,
          blurHash,
          width: dims.width,
          height: dims.height,
          size: buffer.length,
          mime: finalMime,
        });
        await image.save();
        return res.status(200).json(image);
      } catch (error: any) {
        logger.error({ err: error }, "Image upload failed");
        return next(new ValidationError("Зураг upload амжилтгүй."));
      }
    },
  );

export const createImageRouter = (auth: RequestHandler) => {
  const router = Router();
  router.use(createImageUploadRouter(auth));
  return router;
};
