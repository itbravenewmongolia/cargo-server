/**
 * Сургалтын төлбөрийн НЭХЭМЖЛЭЛ (TuitionInvoice)-ийн төлөв.
 * StudentPayment-ийн PAID/UNPAID (сар баталгаажсан эсэх)-ээс тусдаа:
 * нэхэмжлэл = «энэ QR-ээр N сарын төлбөр авах гэж байна» гэсэн нэг удаагийн бичлэг.
 */
export enum INVOICE_STATUS {
  PENDING = "PENDING",
  PAID = "PAID",
  CANCELLED = "CANCELLED",
}

export const INVOICE_STATUS_LABEL: Record<INVOICE_STATUS, string> = {
  [INVOICE_STATUS.PENDING]: "Төлбөр хүлээж байна",
  [INVOICE_STATUS.PAID]: "Төлсөн",
  [INVOICE_STATUS.CANCELLED]: "Цуцалсан",
};

export enum PAYMENT_METHOD {
  QPAY = "QPAY",
}

/** Нэг нэхэмжлэлээр хамгийн ихдээ хэдэн сар төлж болох вэ. */
export const MAX_INVOICE_MONTHS = 12;

/**
 * Нэг сурагчид адил саруудын PENDING нэхэмжлэл энэ хугацаанд үүссэн бол
 * шинээр үүсгэхгүй, хуучин QR-ийг дахин буцаана (давхар QR-ээс сэргийлнэ).
 */
export const INVOICE_REUSE_MINUTES = 30;

/**
 * Сурагч апп-аас хамгийн ихдээ хэдэн сарын ӨМНӨХ төлөөгүй сарыг төлж болох вэ.
 * Түүнээс хуучныг сургууль гараар шийднэ.
 */
export const STUDENT_PAY_BACK_MONTHS = 12;

/**
 * ОРОЛТЫН БАГЦ (LessonPurchase) — төлбөрийн үндсэн нэгж.
 *
 * Сурагч «сар» биш «N оролт» худалдаж авна. Нэг сард 8-аас илүү орох, эсвэл
 * удаан хугацаанд цөөн орох нь элбэг тул сараар тооцох нь үлдэгдлийг
 * зөрүүлдэг байсан. Худалдан авалт бүр оролтын тоо + дүнгээ snapshot хийнэ.
 */
export enum PURCHASE_STATUS {
  PAID = "PAID",
  /** Буруу бүртгэсэн / буцаалт хийсэн — үлдэгдэлд тооцохгүй. */
  VOID = "VOID",
}

export enum PURCHASE_METHOD {
  QPAY = "QPAY",
  CASH = "CASH",
  TRANSFER = "TRANSFER",
  CARD = "CARD",
  /** Хуучин «сараар төлсөн» бичлэгээс хөрвүүлсэн (`migrate-month-payments`). */
  LEGACY_MONTH = "LEGACY_MONTH",
}

export const PURCHASE_METHOD_LABEL: Record<PURCHASE_METHOD, string> = {
  [PURCHASE_METHOD.QPAY]: "QPay",
  [PURCHASE_METHOD.CASH]: "Бэлэн",
  [PURCHASE_METHOD.TRANSFER]: "Шилжүүлэг",
  [PURCHASE_METHOD.CARD]: "Карт",
  [PURCHASE_METHOD.LEGACY_MONTH]: "Сараар (хуучин)",
};

/** Админ гараар бүртгэж болох арга (QPAY, LEGACY нь систем өөрөө). */
export const MANUAL_PURCHASE_METHODS = [
  PURCHASE_METHOD.CASH,
  PURCHASE_METHOD.TRANSFER,
  PURCHASE_METHOD.CARD,
];

/** Нэг удаад хамгийн ихдээ хэдэн оролт авч болох вэ (12 сар × 8). */
export const MAX_PURCHASE_LESSONS = 96;

/** Апп-д санал болгох багцууд (тохиргоонд хоосон бол). */
export const DEFAULT_LESSON_PACKAGES = [8, 16, 24];
