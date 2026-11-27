import { NextFunction, Request, Response } from "express";
import Joi from "joi";
import mongoose from "mongoose";
import { logger } from "./logger";

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
  }
}

export class UnauthorizedError extends Error {
  constructor(message: string) {
    super(message);
  }
}

export class ForbiddenError extends Error {
  constructor(message: string) {
    super(message);
  }
}

export class NotfoundError extends Error {
  constructor(message: string) {
    super(message);
  }
}

export class UniqueError extends Error {
  constructor(message: string) {
    super(message);
  }
}

export function errorCatcher(
  error: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (error instanceof Joi.ValidationError) {
    return res.status(400).json({ message: error.details[0]?.message });
  }
  if (error instanceof ValidationError) {
    return res.status(400).json({ message: error.message });
  }
  if (error instanceof NotfoundError) {
    return res.status(404).json({ message: error.message });
  }
  if (error instanceof UnauthorizedError) {
    return res.status(401).json({ message: error.message });
  }
  if (error instanceof ForbiddenError) {
    return res.status(403).json({ message: error.message });
  }
  if (error instanceof UniqueError) {
    return res.status(409).json({ message: error.message });
  }
  if (error instanceof mongoose.Error.CastError) {
    return res.status(400).json({ message: error.message });
  }
  if (error instanceof mongoose.Error.ValidationError) {
    const keys = Object.keys(error.errors);
    const first = keys[0];
    return res.status(400).json({
      message: first ? error.errors[first].message : error.message,
    });
  }

  const mongoCode = (error as { code?: number | string }).code;
  if (mongoCode === 11000 || mongoCode === "P2002") {
    return res.status(409).json({ message: "Давхардсан бүртгэл." });
  }
  const prismaMessage = String((error as { message?: string }).message || "");
  if (
    mongoCode === "P2023" ||
    prismaMessage.includes("invalid input syntax for type uuid")
  ) {
    return res.status(400).json({ message: "ID буруу байна." });
  }

  logger.error({ err: error }, "Серверт алдаа гарлаа");
  res.status(500).json({ message: "Серверт алдаа гарлаа" });
}
