import { NextFunction, Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Invoice } from "../../../model/Invoice";
import { Payment } from "../../../model/Payment";
import { NotfoundError } from "../../../utils/error-handlers";

export const invoiceGetRouter = Router().get(
  "/:id",
  auth,
  requirePermission(PERMISSION_CODE.INVOICE, "isRead"),
  async (req: Request, res: Response, next: NextFunction) => {
    const invoice = await Invoice.findOne({ _id: req.params.id, deletedAt: null })
      .populate([
        { path: "customer", model: "Customer" },
        { path: "lines.package", model: "Package" },
      ])
      .lean();
    if (!invoice) return next(new NotfoundError("Нэхэмжлэл олдсонгүй."));

    const payments = await Payment.find({ invoice: invoice._id, deletedAt: null })
      .sort({ createdAt: -1 })
      .lean();
    res.status(200).json({ ...invoice, payments });
  },
);
