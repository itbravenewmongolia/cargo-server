import { NextFunction, Router } from "express";
import Joi from "joi";
import { Model } from "mongoose";
import { auth, Request, Response } from "../middlewares/admin-auth";
import { validate } from "../middlewares/validate.middleware";
import { requirePermission } from "../middlewares/require-permission";
import { PermissionCode } from "../constant";
import { NotfoundError } from "./error-handlers";
import { escapeRegex } from "./escape-regex";
import { ObjectId } from "../helpers";

/**
 * Стандарт CRUD router factory — tenger-ийн паттерныг (admin auth +
 * requirePermission + Joi validate + soft-delete + {rows,count} list) дагана.
 * Онцгой логиктой resource-ууд (хичээл, ирц) энэ factory-г ашиглахгүй, тусад
 * нь бичигдэнэ.
 */
export interface CrudOptions {
  model: Model<any>;
  permission: PermissionCode;
  createSchema: Joi.ObjectSchema;
  updateSchema: Joi.ObjectSchema;
  // list-д хайх талбарууд (regex OR)
  searchFields?: string[];
  populate?: any;
  sort?: Record<string, 1 | -1>;
  // list дээр нэмэлт шүүлт (query-ээс)
  extraListFilter?: (query: any) => Record<string, any>;
  // list-ийн мөрүүдийг буцаахын өмнө баяжуулах (ж: сарын оролтын тоолуур).
  // Нэг мөсөн бодогдох тул N+1 асуулга үүсэхгүй.
  transformList?: (rows: any[], req: Request) => Promise<any[]>;
  // create-ийн өмнө doc-ийг баяжуулах (ж: код үүсгэх). data-г шууд өөрчилнө.
  transformCreate?: (data: Record<string, any>, req: Request) => Promise<void>;
  // update-ийн өмнө. `doc` бол хадгалагдахын өмнөх ХУУЧИН утга — өөрчлөлтийг
  // харьцуулж түүх бичихэд ашиглана. data-г шууд өөрчилж болно.
  transformUpdate?: (
    data: Record<string, any>,
    doc: any,
    req: Request,
  ) => Promise<void>;
  // Устгахын өмнөх хамгаалалт. Ашиглагдаж байгаа бүртгэлийг устгуулахгүйн
  // тулд алдаа шидэнэ (ж: сурагчтай багшийг устгах).
  beforeRemove?: (doc: any, req: Request) => Promise<void>;
}

const pickKeys = (schema: Joi.ObjectSchema): string[] => {
  const described = schema.describe();
  return Object.keys(described.keys || {});
};

export const createCrudRouter = (opts: CrudOptions): Router => {
  const {
    model,
    permission,
    createSchema,
    updateSchema,
    searchFields = [],
    populate,
    sort = { sort: 1, createdAt: -1 },
    extraListFilter,
    transformList,
    transformCreate,
    transformUpdate,
    beforeRemove,
  } = opts;

  const createKeys = pickKeys(createSchema);
  const updateKeys = pickKeys(updateSchema);
  const router = Router();

  // LIST — GET /
  const listSchema = Joi.object({
    query: Joi.string().optional().allow(null, ""),
    page: Joi.number().default(1),
    limit: Joi.number().default(20),
  }).unknown(true);

  router.get(
    "/",
    validate(listSchema),
    auth,
    requirePermission(permission, "isRead"),
    async (req: Request, res: Response) => {
      const { query, page = 1, limit = 20 } = req.query as any;
      const filters: Record<string, any> = { deletedAt: null };

      if (query && searchFields.length) {
        const rx = { $regex: escapeRegex(String(query)), $options: "i" };
        filters.$or = searchFields.map((f) => ({ [f]: rx }));
      }
      if (extraListFilter) {
        Object.assign(filters, extraListFilter(req.query));
      }

      const count = await model.countDocuments(filters);
      let cursor = model
        .find(filters)
        .skip((Number(page) - 1) * Number(limit))
        .limit(Number(limit))
        .sort(sort);
      if (populate) cursor = cursor.populate(populate);
      const rows = await cursor;

      res
        .status(200)
        .json({ rows: transformList ? await transformList(rows, req) : rows, count });
    },
  );

  // GET /:id
  router.get(
    "/:id",
    auth,
    requirePermission(permission, "isRead"),
    async (req: Request, res: Response, next: NextFunction) => {
      let cursor = model.findOne({
        _id: ObjectId(String(req.params.id)),
        deletedAt: null,
      });
      if (populate) cursor = cursor.populate(populate);
      const doc = await cursor;
      if (!doc) return next(new NotfoundError("Бүртгэл олдсонгүй."));
      res.status(200).json(doc);
    },
  );

  // CREATE — POST /
  router.post(
    "/",
    validate(createSchema),
    auth,
    requirePermission(permission, "isWrite"),
    async (req: Request, res: Response) => {
      const data: Record<string, any> = {};
      for (const key of createKeys) {
        if (req.body[key] !== undefined) data[key] = req.body[key];
      }
      data.createdBy = req.admin?._id;
      if (transformCreate) await transformCreate(data, req);
      const doc = await model.create(data);
      res.status(200).json(doc);
    },
  );

  // UPDATE — PUT /:id
  router.put(
    "/:id",
    validate(updateSchema),
    auth,
    requirePermission(permission, "isEdit"),
    async (req: Request, res: Response, next: NextFunction) => {
      const doc = await model.findOne({
        _id: ObjectId(String(req.params.id)),
        deletedAt: null,
      });
      if (!doc) return next(new NotfoundError("Бүртгэл олдсонгүй."));

      const data: Record<string, any> = {};
      for (const key of updateKeys) {
        if (req.body[key] !== undefined) data[key] = req.body[key];
      }
      if (transformUpdate) await transformUpdate(data, doc, req);
      doc.set(data);
      await doc.save();
      res.status(200).json(doc);
    },
  );

  // DELETE /:id — soft delete
  router.delete(
    "/:id",
    auth,
    requirePermission(permission, "isRemove"),
    async (req: Request, res: Response, next: NextFunction) => {
      const doc = await model.findOne({
        _id: ObjectId(String(req.params.id)),
        deletedAt: null,
      });
      if (!doc) return next(new NotfoundError("Бүртгэл олдсонгүй."));
      if (beforeRemove) await beforeRemove(doc, req);
      doc.set({ deletedAt: new Date() });
      await doc.save();
      res.status(200).json({ success: true });
    },
  );

  return router;
};
