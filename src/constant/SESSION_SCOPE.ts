export enum SESSION_SCOPE {
  AUTHORIZED = "AUTHORIZED",
  CHANGE_PASSWORD = "CHANGE_PASSWORD",
  NONE = "NONE",
}

/**
 * Token эзэмшигчийн төрөл. Админ болон багшийн token нэг л нууц түлхүүрээр
 * гарын үсэг зурагддаг тул нэгийг нөгөөгийнх нь route-д ашиглахаас сэргийлж
 * `typ` claim-ийг ЗААВАЛ шалгана.
 */
export enum TOKEN_ACTOR {
  ADMIN = "ADMIN",
  TEACHER = "TEACHER",
  STUDENT = "STUDENT",
}

/**
 * Сурагчийн апп-ын token-ийн хүчинтэй хугацаа (цаг). Гар утсанд өдөр бүр
 * нэвтрүүлэх нь төвөгтэй тул 30 хоног; хугацаа дуусвал апп дахин login хийнэ.
 */
export const STUDENT_TOKEN_HOURS = 30 * 24;
