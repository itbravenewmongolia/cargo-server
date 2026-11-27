import { Router } from "express";
import { shipmentCreateRouter } from "./create";
import { shipmentDeleteRouter } from "./delete";
import { shipmentGetRouter } from "./get";
import { shipmentListRouter } from "./list";
import { shipmentUpdateRouter } from "./update";

export const shipmentRouter = Router();

shipmentRouter.use(
  Router()
    .use(shipmentCreateRouter)
    .use(shipmentDeleteRouter)
    .use(shipmentGetRouter)
    .use(shipmentListRouter)
    .use(shipmentUpdateRouter),
);
