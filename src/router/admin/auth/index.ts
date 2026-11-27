import { Router } from "express";
import { authChangePasswordRouter } from "./change-password";
import { authLoginRouter } from "./login";
import { authLogoutRouter } from "./logout";
import { authMeRouter } from "./me";

export const authRouter = Router();

authRouter.use(
  Router()
    .use(authLoginRouter)
    .use(authMeRouter)
    .use(authLogoutRouter)
    .use(authChangePasswordRouter),
);
