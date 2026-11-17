import { NextFunction, Router } from "express";
import { auth, Request, Response } from "../../../middlewares/admin-auth";

export const authMeRouter = Router().get("/me", auth, async (req: Request, res: Response, next: NextFunction) => {
  res.json({
    ...req.admin?.toObject(),
    permissions: req.permissions
  });
});
