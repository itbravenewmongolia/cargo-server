import { Router } from "express";
import { superAdminRouter as tengerAdminRouter } from "./tenger";
import { bnmRouter } from "./bnm";
import { generalRouter } from "./general";
import { imageRouter } from "./image";
import { authRouter } from "./auth";

export const adminRouter = Router();

adminRouter.use("/auth", Router().use(authRouter));
adminRouter.use("/general", Router().use(generalRouter));
adminRouter.use("/image", Router().use(imageRouter));
adminRouter.use("/tenger", Router().use(tengerAdminRouter));
adminRouter.use("/bnm", Router().use(bnmRouter));
