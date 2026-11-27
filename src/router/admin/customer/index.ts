import { Router } from "express";
import { customerCreateRouter } from "./create";
import { customerDeleteRouter } from "./delete";
import { customerGetRouter } from "./get";
import { customerListRouter } from "./list";
import { customerPasswordRouter } from "./password";
import { customerSelectRouter } from "./select";
import { customerStatusRouter } from "./status";
import { customerUpdateRouter } from "./update";

export const customerRouter = Router();

customerRouter.use(
  Router()
    .use(customerSelectRouter)
    .use(customerCreateRouter)
    .use(customerPasswordRouter)
    .use(customerStatusRouter)
    .use(customerDeleteRouter)
    .use(customerGetRouter)
    .use(customerListRouter)
    .use(customerUpdateRouter),
);
