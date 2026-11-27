import { NextFunction, Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Payment } from "../../../model/Payment";
import { NotfoundError } from "../../../utils/error-handlers";

export const paymentGetRouter = Router().get(
  "/:id",
  auth,
  requirePermission(PERMISSION_CODE.PAYMENT, "isRead"),
  async (req: Request, res: Response, next: NextFunction) => {
    const payment = await Payment.findOne({ _id: req.params.id, deletedAt: null })
      .populate([
        { path: "customer", model: "Customer" },
        { path: "invoice", model: "Invoice" },
        { path: "recordedBy", model: "Admin", select: "firstName lastName email" },
      ])
      .lean();
    if (!payment) return next(new NotfoundError("Төлбөр олдсонгүй."));
    res.status(200).json(payment);
  },
);
