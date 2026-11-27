import { NextFunction, Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Customer } from "../../../model/Customer";
import { NotfoundError } from "../../../utils/error-handlers";

export const customerStatusRouter = Router().put(
  "/:id/status",
  auth,
  requirePermission(PERMISSION_CODE.CUSTOMER, "isEdit"),
  async (req: Request, res: Response, next: NextFunction) => {
    const customer = await Customer.findOne({ _id: req.params.id, deletedAt: null });
    if (!customer) return next(new NotfoundError("Хэрэглэгч олдсонгүй."));

    customer.set({ isActive: false });
    await customer.save();
    res.status(200).json(customer.toObject());
  },
);
