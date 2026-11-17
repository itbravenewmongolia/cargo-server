import jwt from "jsonwebtoken";
import express from "express";
import { config } from "../config";
import { IAdmin } from "../model/Admin";
import { SESSION_SCOPE, TOKEN_ACTOR } from "../constant";

export type Response = express.Response;

type SignProps = {
  admin: IAdmin;
  expiresIn?: number;
};

/**
 * Admin-д JWT олгож, httpOnly cookie тавина.
 * expiresIn нь ABSOLUTE epoch (createExpireIn-ээс) — шууд exp claim-д тавина.
 */
export const signIn = async (
  res: Response,
  { admin, expiresIn }: SignProps,
  scope: string = SESSION_SCOPE.AUTHORIZED,
) => {
  const accessToken = jwt.sign(
    {
      aid: admin._id.toString(),
      typ: TOKEN_ACTOR.ADMIN,
      scp: scope,
      ...(expiresIn ? { exp: expiresIn } : {}),
    },
    config.JWT_API_SECRET,
  );

  admin.set({ sessionScope: scope });
  await admin.save();

  res.cookie(config.SERVER_NAME + ".sec", accessToken, {
    expires: new Date((expiresIn || 1) * 1000),
    httpOnly: true,
    // Production дээр admin (Vercel) болон API (өөр домэйн) нь ӨӨР site тул
    // cookie дамжихын тулд SameSite=None + Secure заавал хэрэгтэй.
    // Локал дээр HTTPS байхгүй тул Secure тавьж болохгүй.
    secure: config.IS_PRODUCTION,
    sameSite: config.IS_PRODUCTION ? "none" : "lax",
  });

  res.json({
    tokenType: "Bearer",
    accessToken,
    sessionState: config.SERVER_ENV || "DEVELOPMENT",
    sessionScope: scope,
  });
};

export const signOut = (res: Response) => {
  res.clearCookie(config.SERVER_NAME + ".sec");
  res.json({});
};

export const createExpireIn = (expireIn: number, type: "hours" | "minutes") => {
  const seconds = type === "hours" ? expireIn * 60 * 60 : expireIn * 60;
  return Math.floor(Date.now() / 1000) + seconds;
};
