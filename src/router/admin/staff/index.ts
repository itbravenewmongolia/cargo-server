import { Router } from "express";
import { staffCreateRouter } from "./create";
import { staffDeleteRouter } from "./delete";
import { staffGetRouter } from "./get";
import { staffListRouter } from "./list";
import { staffUpdateRouter } from "./update";

export const staffRouter = Router();

staffRouter.use(
  Router()
    .use(staffCreateRouter)
    .use(staffDeleteRouter)
    .use(staffGetRouter)
    .use(staffListRouter)
    .use(staffUpdateRouter),
);
