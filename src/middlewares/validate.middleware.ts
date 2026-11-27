import { NextFunction, Request, Response } from "express";
import Joi from "joi";

/**
 * GET бол query, бусад method бол body-г Joi-оор шалгана.
 * Алдааг error handler руу дамжуулна (400).
 */
export const validate =
  (schema: Joi.ObjectSchema) =>
  (req: Request, _res: Response, next: NextFunction) => {
    const source = req.method === "GET" ? req.query : req.body;
    const { error, value } = schema.validate(source, {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });
    if (error) return next(error);
    if (req.method === "GET") {
      Object.assign(req.query, value);
    } else {
      req.body = value;
    }
    next();
  };

export const objectId = Joi.string().uuid();
