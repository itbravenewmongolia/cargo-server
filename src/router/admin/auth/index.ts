import { Router } from "express";
import { authMeRouter } from "./me";
import { authLogoutRouter } from "./logout";
import { authChangePasswordRouter } from "./change-password";
import { authOtpRouter } from "./otp";

export const authRouter = Router();

// Нууц үгээр нэвтрэх (login) endpoint-ийг зориудаар хассан.
// Admin зөвхөн email OTP-ээр нэвтэрнэ (./otp/get, ./otp/verify).
// Нээлттэй /register-ийг ХАССАН — admin зөвхөн нэвтэрсэн admin-ийн CRUD-аар
// (admin/tenger/admin, admin/bnm/admin) эсвэл initialize-аар үүснэ.
authRouter.use(
  Router()
    .use(authOtpRouter)
    .use(authMeRouter)
    .use(authLogoutRouter)
    .use(authChangePasswordRouter),
);
