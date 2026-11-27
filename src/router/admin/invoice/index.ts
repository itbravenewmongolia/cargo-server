import { Router } from "express";
import { invoiceCreateRouter } from "./create";
import { invoiceDeleteRouter } from "./delete";
import { invoiceGetRouter } from "./get";
import { invoiceListRouter } from "./list";
import { invoiceUpdateRouter } from "./update";

export const invoiceRouter = Router();

invoiceRouter.use(
  Router()
    .use(invoiceCreateRouter)
    .use(invoiceDeleteRouter)
    .use(invoiceGetRouter)
    .use(invoiceListRouter)
    .use(invoiceUpdateRouter),
);
