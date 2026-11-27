import { Router } from "express";
import { paymentCreateRouter } from "./create";
import { paymentDeleteRouter } from "./delete";
import { paymentGetRouter } from "./get";
import { paymentListRouter } from "./list";

export const paymentRouter = Router();

paymentRouter.use(
  Router()
    .use(paymentCreateRouter)
    .use(paymentDeleteRouter)
    .use(paymentGetRouter)
    .use(paymentListRouter),
);
