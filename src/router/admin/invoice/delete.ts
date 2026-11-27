import { NextFunction, Router } from "express";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { Invoice } from "../../../model/Invoice";
import { NotfoundError, ValidationError } from "../../../utils/error-handlers";

export const invoiceDeleteRouter = Router().delete(
  "/:id",
  auth,
  requirePermission(PERMISSION_CODE.INVOICE, "isRemove"),
  async (req: Request, res: Response, next: NextFunction) => {
    const invoice = await Invoice.findOne({ _id: req.params.id, deletedAt: null });
    if (!invoice) return next(new NotfoundError("Нэхэмжлэл олдсонгүй."));
    if (invoice.amountPaid > 0) {
      return next(new ValidationError("Төлбөр орсон нэхэмжлэлийг устгахгүй."));
    }
    invoice.set({ deletedAt: new Date(), deletedBy: req.admin?._id });
    await invoice.save();
    res.status(200).json({ success: true });
  },
);
