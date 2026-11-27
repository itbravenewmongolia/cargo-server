import { Router } from "express";
import { notificationCreateRouter } from "./create";
import { notificationDeleteRouter } from "./delete";
import { notificationGetRouter } from "./get";
import { notificationListRouter } from "./list";

export const notificationRouter = Router();

notificationRouter.use(
  Router()
    .use(notificationCreateRouter)
    .use(notificationDeleteRouter)
    .use(notificationGetRouter)
    .use(notificationListRouter),
);
