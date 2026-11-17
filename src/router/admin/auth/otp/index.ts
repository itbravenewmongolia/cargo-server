import { Router } from "express";
import { authOtpGetRouter } from "./get";
import { authOtpVerifyRouter } from "./verify";

export const authOtpRouter = Router()
  .use(authOtpGetRouter)
  .use(authOtpVerifyRouter);
