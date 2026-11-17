// Хэрэглэгчийн оруулсан текстийг regex-д аюулгүй болгож escape хийнэ (ReDoS-оос сэргийлнэ).
export const escapeRegex = (text: string): string =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
