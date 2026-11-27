import { Router } from "express";
import { settingGetRouter } from "./get";
import { settingUpdateRouter } from "./update";

export const settingRouter = Router();

settingRouter.use(Router().use(settingGetRouter).use(settingUpdateRouter));
