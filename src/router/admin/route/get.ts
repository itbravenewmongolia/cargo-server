import { NextFunction, Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Route } from "../../../model/Route";
import { NotfoundError } from "../../../utils/error-handlers";

const populate = [
  { path: "originWarehouse", model: "Warehouse" },
  { path: "destinationWarehouse", model: "Warehouse" },
];

export const routeGetRouter = Router().get(
  "/:id",
  auth,
  requirePermission(PERMISSION_CODE.ROUTE, "isRead"),
  async (req: Request, res: Response, next: NextFunction) => {
    const route = await Route.findOne({ _id: req.params.id, deletedAt: null })
      .populate(populate)
      .lean();
    if (!route) return next(new NotfoundError("Чиглэл олдсонгүй."));
    res.status(200).json(route);
  },
);
