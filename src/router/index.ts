import { Router } from "express";
import { adminRouter } from "./admin";
import { tengerRouter } from "./tenger";
import { bnmRouter } from "./bnm";

export const router = Router();

router.use("/admin", adminRouter);
router.use("/tenger", tengerRouter);
router.use("/bnm", bnmRouter);
