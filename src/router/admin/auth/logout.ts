import { NextFunction, Router } from "express";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { signOut } from "../../../middlewares/admin-sign";

export const authLogoutRouter = Router().post(
  "/logout",
  auth,
  async (req: Request, res: Response, next: NextFunction) => {
    signOut(res);
  },
);
