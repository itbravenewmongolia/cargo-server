import { Router } from "express";
import { routeCreateRouter } from "./create";
import { routeDeleteRouter } from "./delete";
import { routeGetRouter } from "./get";
import { routeListRouter } from "./list";
import { routeSelectRouter } from "./select";
import { routeUpdateRouter } from "./update";

export const routeRouter = Router();

routeRouter.use(
  Router()
    .use(routeSelectRouter)
    .use(routeCreateRouter)
    .use(routeDeleteRouter)
    .use(routeGetRouter)
    .use(routeListRouter)
    .use(routeUpdateRouter),
);
