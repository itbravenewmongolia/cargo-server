import { Router } from "express";

export const router = Router();

router.use("/app", adminRouter);
router.use("/web", tengerRouter);
