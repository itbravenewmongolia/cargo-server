import { NextFunction, Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Payment } from "../../../model/Payment";
import { reversePaymentOnInvoice } from "../../../utils/cargo-links";
import { NotfoundError } from "../../../utils/error-handlers";

export const paymentDeleteRouter = Router().delete(
  "/:id",
  auth,
  requirePermission(PERMISSION_CODE.PAYMENT, "isRemove"),
  async (req: Request, res: Response, next: NextFunction) => {
    const payment = await Payment.findOne({ _id: req.params.id, deletedAt: null });
    if (!payment) return next(new NotfoundError("Төлбөр олдсонгүй."));

    await reversePaymentOnInvoice(payment.invoice, payment.amount);
    payment.set({ deletedAt: new Date(), deletedBy: req.admin?._id });
    await payment.save();
    res.status(200).json({ success: true });
  },
);
