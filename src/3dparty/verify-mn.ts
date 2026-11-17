// verify.mn — Монголын утасны дугаарыг Mobile-Originated SMS-ээр баталгаажуулна
// (хэрэглэгч өөрийн утаснаас кодыг 144773 руу илгээнэ). tenger-server-ээс порт
// хийсэн; tenger-тэй НЭГ API key (нэг хүний бизнес). Docs: https://verify.mn
//
// Callback ашиглахгүй — төлөвийг апп polling-оор асууна (GET /sessions/:id).
// API key-г хэзээ ч лог/алдааны мессежид гаргахгүй.
import { config } from "../config";

const REQUEST_TIMEOUT_MS = 10_000;

export const VERIFY_MN_SHORTCODE = "144773";

export type VerifySessionStatus = "PENDING" | "VERIFIED" | "EXPIRED";

export interface CreateSessionResponse {
  sessionId: string;
  phone: string;
  shortcode: string;
  text: string;
  /** ж: "sms:144773?body=482916" — гар утсанд товшоод SMS апп нээнэ. */
  smsUri: string;
  /** Хэрэглэгчид харуулах Монгол заавар. */
  displayInstruction: string;
  /** ISO; session 300с амьдарна. */
  expiresAt: string;
}

export interface GetSessionResponse {
  sessionId: string;
  phone: string;
  sessionStatus: VerifySessionStatus;
  callbackStatus: string;
  verifiedAt: string | null;
  expiresAt: string;
}

/** verify.mn-ийн аливаа алдаа. API key агуулахгүй. */
export class VerifyMnError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "VerifyMnError";
    this.status = status;
  }
}

const baseUrl = () => (config.VERIFY_MN.BASE_URL || "https://api.verify.mn").replace(/\/+$/, "");

const request = async <T>(path: string, init: RequestInit, context: string): Promise<T> => {
  let response: globalThis.Response;
  try {
    response = await fetch(`${baseUrl()}${path}`, {
      ...init,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    throw new VerifyMnError(`${context}: ${(error as Error)?.name ?? "network error"}`);
  }
  if (!response.ok) {
    if (response.status === 401) {
      throw new VerifyMnError(`${context}: invalid VERIFY_MN_API_KEY (401)`, 401);
    }
    const body = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new VerifyMnError(`${context}: ${body?.message || response.status}`, response.status);
  }
  return (await response.json()) as T;
};

/** POST /sessions — баталгаажуулалт эхлүүлнэ. `text` = хэрэглэгчийн илгээх код. */
export const createVerifySession = async (input: {
  phone: string;
  text: string;
}): Promise<CreateSessionResponse> => {
  if (!config.VERIFY_MN.API_KEY) {
    throw new VerifyMnError("VERIFY_MN_API_KEY env missing.");
  }
  return request<CreateSessionResponse>(
    "/sessions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.VERIFY_MN.API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ phone: input.phone, text: input.text }),
    },
    "verify.mn create session failed",
  );
};

/** GET /sessions/{id} — нэвтрэлтгүй. Одоогийн төлөв. */
export const getVerifySession = (sessionId: string): Promise<GetSessionResponse> =>
  request<GetSessionResponse>(
    `/sessions/${encodeURIComponent(sessionId)}`,
    { method: "GET" },
    "verify.mn get session failed",
  );
