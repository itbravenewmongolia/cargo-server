import { Router } from "express";
import { packageCreateRouter } from "./create";
import { packageDeleteRouter } from "./delete";
import { packageGetRouter } from "./get";
import { packageListRouter } from "./list";
import { packageSelectRouter } from "./select";
import { packageUpdateRouter } from "./update";

export const packageRouter = Router();

packageRouter.use(
  Router()
    .use(packageSelectRouter)
    .use(packageCreateRouter)
    .use(packageDeleteRouter)
    .use(packageGetRouter)
    .use(packageListRouter)
    .use(packageUpdateRouter),
);
