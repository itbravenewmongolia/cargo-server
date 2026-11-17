/* eslint-disable camelcase */
// QPay v2 (merchant.qpay.mn) client — tenger-server-ээс порт хийсэн.
// Credential: config.QPAY (USERNAME / PASSWORD / INVOICE_CODE) — tenger-тэй нэг merchant.
// Callback: `${config.PUBLIC_BASE_URL}/pub/payment/qpay/<invoiceId>` — prod дээр PUBLIC_BASE_URL
// заавал ил hostname байх ёстой, эс бөгөөс QPay бидэнд мэдэгдэж чадахгүй
// (апп-ын polling хэвээр ажиллана).
import { config } from "../config";
import { createLogger } from "../utils/logger";

const log = createLogger("qpay");

const base = () => `https://${config.QPAY.HOST}/v2`;

export interface QpayInvoiceResponse {
  invoice_id: string;
  qr_text: string;
  qr_image: string;
  qPay_shortUrl?: string;
  urls: { name: string; description: string; logo: string; link: string }[];
}

export interface QpayPaymentRow {
  payment_id: string;
  payment_status: string;
  payment_amount: string | number;
  payment_currency?: string;
  payment_date?: string;
  object_type?: string;
  object_id?: string;
}

class QPayRequestClass {
  /** Нэг ажилбарын турш token дахин авахгүй байх богино кэш. */
  private token: { value: string; expiresAt: number } | null = null;

  async getToken(): Promise<string | null> {
    if (!config.QPAY.ENABLED) {
      log.warn("QPay credential тохируулаагүй (QPAY_USERNAME/QPAY_PASSWORD/INVOICE_CODE)");
      return null;
    }
    if (this.token && this.token.expiresAt > Date.now()) return this.token.value;

    const basicAuth =
      "Basic " +
      Buffer.from(`${config.QPAY.USERNAME}:${config.QPAY.PASSWORD}`).toString(
        "base64",
      );

    try {
      const response = await fetch(`${base()}/auth/token`, {
        method: "post",
        headers: {
          "Content-Type": "application/json",
          Authorization: basicAuth,
        },
      });
      if (response.status !== 200) {
        log.warn({ status: response.status }, "getToken амжилтгүй");
        return null;
      }
      const res: any = await response.json();
      if (!res?.access_token) return null;
      // QPay expires_in нь epoch секунд байдаг; тодорхойгүй бол 50 минут гэж үзнэ.
      const exp =
        typeof res.expires_in === "number" && res.expires_in > 1e9
          ? res.expires_in * 1000 - 60_000
          : Date.now() + 50 * 60_000;
      this.token = { value: res.access_token, expiresAt: exp };
      return res.access_token as string;
    } catch (error) {
      log.warn({ err: error }, "getToken алдаа");
      return null;
    }
  }

  async createInvoice(
    invoice: { invoiceId: string; description: string; amount: number },
    accessToken: string,
  ): Promise<QpayInvoiceResponse | null> {
    // Id-г замд тавина: URL-д query байхгүй тул QPay `?qpay_payment_id=`-аа
    // залгахад эвдрэхгүй.
    const callbackUrl = `${config.PUBLIC_BASE_URL}/pub/payment/qpay/${invoice.invoiceId}`;

    try {
      const response = await fetch(`${base()}/invoice`, {
        method: "post",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          invoice_code: config.QPAY.INVOICE_CODE,
          sender_invoice_no: invoice.invoiceId,
          invoice_receiver_code: "terminal",
          invoice_description: invoice.description,
          amount: invoice.amount,
          callback_url: callbackUrl,
        }),
      });
      if (response.status !== 200) {
        const text = await response.text().catch(() => "");
        log.warn({ status: response.status, text }, "createInvoice амжилтгүй");
        return null;
      }
      return (await response.json()) as QpayInvoiceResponse;
    } catch (error) {
      log.warn({ err: error }, "createInvoice алдаа");
      return null;
    }
  }

  async cancelInvoice(qpayInvoiceId: string, accessToken: string) {
    try {
      const response = await fetch(`${base()}/invoice/${qpayInvoiceId}`, {
        method: "delete",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (response.status !== 200) {
        const text = await response.text().catch(() => "");
        log.warn({ status: response.status, text }, "cancelInvoice амжилтгүй");
        return null;
      }
      // Хариу хоосон ирж болно — 200 бол амжилттай.
      return await response.json().catch(() => ({}));
    } catch (error) {
      log.warn({ err: error }, "cancelInvoice алдаа");
      return null;
    }
  }

  async getPayment(
    paymentId: string,
    accessToken: string,
  ): Promise<QpayPaymentRow | null> {
    try {
      const response = await fetch(`${base()}/payment/${paymentId}`, {
        method: "get",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (response.status !== 200) return null;
      return (await response.json()) as QpayPaymentRow;
    } catch (error) {
      log.warn({ err: error }, "getPayment алдаа");
      return null;
    }
  }

  /** payment/check — нэхэмжлэл дээр хийгдсэн төлбөрүүд (rows[]). */
  async checkPayment(
    qpayInvoiceId: string,
    accessToken: string,
  ): Promise<{ count: number; rows: QpayPaymentRow[] } | null> {
    try {
      const response = await fetch(`${base()}/payment/check`, {
        method: "post",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          object_type: "INVOICE",
          object_id: qpayInvoiceId,
          offset: { page_number: 1, page_limit: 100 },
        }),
      });
      if (response.status !== 200) return null;
      return (await response.json()) as { count: number; rows: QpayPaymentRow[] };
    } catch (error) {
      log.warn({ err: error }, "checkPayment алдаа");
      return null;
    }
  }
}

export const qpayRequest = new QPayRequestClass();
