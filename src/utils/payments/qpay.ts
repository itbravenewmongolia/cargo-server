import { qpayRequest, QpayPaymentRow } from "../../3dparty/qpay";
import { createLogger } from "../logger";

type QpayInvoiceDoc = {
  id: string;
  description: string;
  amount: number;
  set: (data: Record<string, unknown>) => { save: () => Promise<unknown> };
};

const log = createLogger("qpay:invoice");

/**
 * Нэхэмжлэлд QPay invoice үүсгэж QR-ийг хадгална. Бүтэн QPay хариуг буцаана,
 * алдаа бол null (token авч чадаагүй / QPay 4xx).
 */
export const createInvoiceQpay = async (invoice: QpayInvoiceDoc) => {
  const accessToken = await qpayRequest.getToken();
  if (!accessToken) return null;

  const result = await qpayRequest.createInvoice(
    {
      invoiceId: invoice.id,
      description: invoice.description,
      amount: invoice.amount,
    },
    accessToken,
  );

  if (!result?.invoice_id) {
    log.warn({ invoiceId: invoice.id }, "QPay invoice үүссэнгүй");
    return null;
  }

  await invoice
    .set({
      qpayInvoiceId: result.invoice_id,
      qpay: {
        invoice_id: result.invoice_id,
        qr_text: result.qr_text,
        qr_image: result.qr_image,
        qPay_shortUrl: result.qPay_shortUrl ?? null,
        urls: result.urls ?? [],
      },
    })
    .save();

  return result;
};

/** QPay дээр invoice-ийг цуцална — тэр QR-ээр цаашид төлөх боломжгүй. Амжилттай бол true. */
export const cancelQpayInvoice = async (qpayInvoiceId: string) => {
  const accessToken = await qpayRequest.getToken();
  if (!accessToken) return false;
  return Boolean(await qpayRequest.cancelInvoice(qpayInvoiceId, accessToken));
};

/** QPay payment/check — нэхэмжлэл дээрх PAID мөрийг (байвал) буцаана. */
export const findPaidQpayRow = async (
  qpayInvoiceId: string,
): Promise<QpayPaymentRow | null> => {
  const accessToken = await qpayRequest.getToken();
  if (!accessToken) return null;

  const result = await qpayRequest.checkPayment(qpayInvoiceId, accessToken);
  const rows = result?.rows ?? [];
  return rows.find((r) => r.payment_status === "PAID") ?? rows[0] ?? null;
};

/** QPay payment/:id — callback-аар ирсэн төлбөрийг сервер талаас баталгаажуулах. */
export const getQpayPayment = async (paymentId: string) => {
  const accessToken = await qpayRequest.getToken();
  if (!accessToken) return null;
  return qpayRequest.getPayment(paymentId, accessToken);
};
