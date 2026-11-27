import { NextFunction, Router } from "express";
import Joi from "joi";
import { PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { validate } from "../../../middlewares/validate.middleware";
import { Invoice } from "../../../model/Invoice";
import { NotfoundError, ValidationError } from "../../../utils/error-handlers";
import { refreshInvoiceMoney } from "../../../utils/cargo-links";

const schema = Joi.object({
  notes: Joi.string().max(1000).optional().allow(null, ""),
  dueAt: Joi.date().optional().allow(null),
  status: Joi.string().valid("VOID").optional(),
});

export const invoiceUpdateRouter = Router().put(
  "/:id",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.INVOICE, "isEdit"),
  async (req: Request, res: Response, next: NextFunction) => {
    const invoice = await Invoice.findOne({ _id: req.params.id, deletedAt: null });
    if (!invoice) return next(new NotfoundError("Нэхэмжлэл олдсонгүй."));

    if (req.body.status === "VOID") {
      if (invoice.amountPaid > 0) {
        return next(new ValidationError("Төлбөр орсон нэхэмжлэлийг цуцлахгүй."));
      }
      invoice.set({ status: "VOID", outstanding: 0 });
    }
    if (req.body.notes !== undefined) invoice.set({ notes: req.body.notes || null });
    if (req.body.dueAt !== undefined) invoice.set({ dueAt: req.body.dueAt });

    if (invoice.status !== "VOID") {
      invoice.set(refreshInvoiceMoney(invoice.total, invoice.amountPaid, invoice.status));
    }
    await invoice.save();
    res.status(200).json(invoice);
  },
);
