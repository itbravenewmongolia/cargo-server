import { Router } from "express";
import { warehouseCreateRouter } from "./create";
import { warehouseDeleteRouter } from "./delete";
import { warehouseGetRouter } from "./get";
import { warehouseListRouter } from "./list";
import { warehouseSelectRouter } from "./select";
import { warehouseUpdateRouter } from "./update";

export const warehouseRouter = Router();

warehouseRouter.use(
  Router()
    .use(warehouseSelectRouter)
    .use(warehouseCreateRouter)
    .use(warehouseDeleteRouter)
    .use(warehouseGetRouter)
    .use(warehouseListRouter)
    .use(warehouseUpdateRouter),
);
