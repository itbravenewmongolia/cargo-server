import { Router } from "express";
import { roleCreateRouter } from "./create";
import { roleDeleteRouter } from "./delete";
import { roleGetRouter } from "./get";
import { roleListRouter } from "./list";
import { roleSelectRouter } from "./select";
import { roleUpdateRouter } from "./update";

export const roleRouter = Router();

roleRouter.use(
  Router()
    .use(roleSelectRouter)
    .use(roleCreateRouter)
    .use(roleDeleteRouter)
    .use(roleGetRouter)
    .use(roleListRouter)
    .use(roleUpdateRouter),
);
