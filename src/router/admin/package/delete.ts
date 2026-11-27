import { NextFunction, Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Invoice } from "../../../model/Invoice";
import { Package } from "../../../model/Package";
import { NotfoundError, ValidationError } from "../../../utils/error-handlers";
import { canSeeWarehouses } from "../../../utils/warehouse-access";

export const packageDeleteRouter = Router().delete(
  "/:id",
  auth,
  requirePermission(PERMISSION_CODE.PACKAGE, "isRemove"),
  async (req: Request, res: Response, next: NextFunction) => {
    const pkg = await Package.findOne({ _id: req.params.id, deletedAt: null });
    if (!pkg) return next(new NotfoundError("Ачаа олдсонгүй."));
    if (
      !canSeeWarehouses(req.admin, [
        pkg.originWarehouse,
        pkg.currentWarehouse,
        pkg.destinationWarehouse,
      ])
    ) {
      return next(new NotfoundError("Ачаа олдсонгүй."));
    }
    if (pkg.shipment) {
      return next(new ValidationError("Тээвэрт хуваарилагдсан ачааг устгахгүй."));
    }
    const invoiced = await Invoice.exists({
      deletedAt: null,
      status: { $ne: "VOID" },
      "lines.package": pkg._id,
    });
    if (invoiced) {
      return next(new ValidationError("Нэхэмжлэлд орсон ачааг устгахгүй."));
    }

    pkg.set({ deletedAt: new Date(), deletedBy: req.admin?._id });
    await pkg.save();
    res.status(200).json({ success: true });
  },
);
