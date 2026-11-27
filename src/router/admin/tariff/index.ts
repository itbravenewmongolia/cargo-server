import { Router } from "express";
import { tariffCreateRouter } from "./create";
import { tariffDeleteRouter } from "./delete";
import { tariffGetRouter } from "./get";
import { tariffListRouter } from "./list";
import { tariffSelectRouter } from "./select";
import { tariffUpdateRouter } from "./update";

export const tariffRouter = Router();

tariffRouter.use(
  Router()
    .use(tariffSelectRouter)
    .use(tariffCreateRouter)
    .use(tariffDeleteRouter)
    .use(tariffGetRouter)
    .use(tariffListRouter)
    .use(tariffUpdateRouter),
);
