import { NextFunction, Router } from "express";
import Joi from "joi";
import { CARGO_PAYMENT_METHOD, PERMISSION_CODE } from "../../../constant";
import { auth, Request, Response } from "../../../middlewares/admin-auth";
import { requirePermission } from "../../../middlewares/require-permission";
import { objectId, validate } from "../../../middlewares/validate.middleware";
import { Payment } from "../../../model/Payment";
import { applyPaymentToInvoice, recordNotification } from "../../../utils/cargo-links";

const schema = Joi.object({
  invoice: objectId.required(),
  amount: Joi.number().greater(0).required(),
  method: Joi.string().valid(...CARGO_PAYMENT_METHOD).required(),
  notes: Joi.string().max(500).optional().allow(null, ""),
});

export const paymentCreateRouter = Router().post(
  "/",
  validate(schema),
  auth,
  requirePermission(PERMISSION_CODE.PAYMENT, "isWrite"),
  async (req: Request, res: Response, next: NextFunction) => {
    const invoice = await applyPaymentToInvoice(req.body.invoice, req.body.amount);
    const payment = await Payment.create({
      customer: invoice.customer,
      invoice: invoice._id,
      amount: req.body.amount,
      currency: invoice.currency,
      method: req.body.method,
      notes: req.body.notes || null,
      recordedBy: req.admin?._id,
    });

    await recordNotification({
      customerId: String(invoice.customer),
      channel: "IN_APP",
      title: "Төлбөр бүртгэгдлээ",
      body: `${invoice.number} нэхэмжлэлд ${payment.amount} ${payment.currency}. Үлдэгдэл ${invoice.outstanding}.`,
      createdBy: req.admin?._id,
    });

    res.status(200).json({ payment, invoice });
  },
);
