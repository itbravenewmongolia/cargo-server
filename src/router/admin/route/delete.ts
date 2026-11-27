import { NextFunction, Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Route } from "../../../model/Route";
import { Shipment } from "../../../model/Shipment";
import { Tariff } from "../../../model/Tariff";
import { NotfoundError, ValidationError } from "../../../utils/error-handlers";

export const routeDeleteRouter = Router().delete(
  "/:id",
  auth,
  requirePermission(PERMISSION_CODE.ROUTE, "isRemove"),
  async (req: Request, res: Response, next: NextFunction) => {
    const route = await Route.findOne({ _id: req.params.id, deletedAt: null });
    if (!route) return next(new NotfoundError("Чиглэл олдсонгүй."));

    const [tariffs, shipments] = await Promise.all([
      Tariff.exists({ route: route._id, deletedAt: null }),
      Shipment.exists({ route: route._id, deletedAt: null }),
    ]);
    if (tariffs || shipments) {
      return next(new ValidationError("Тариф эсвэл тээвэрт холбогдсон чиглэлийг устгахгүй."));
    }

    route.set({ deletedAt: new Date(), deletedBy: req.admin?._id });
    await route.save();
    res.status(200).json({ success: true });
  },
);
