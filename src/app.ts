import express, { NextFunction, Request, Response } from "express";
import bodyParser from "body-parser";
import cors from "cors";
import cookieParser from "cookie-parser";
import compression from "compression";
import fileUpload from "express-fileupload";
import pinoHttp from "pino-http";
import { errorCatcher } from "./utils/error-handlers";
import "./utils/patch-express-async";
import { router } from "./router";
import { logger } from "./utils/logger";
import { rateLimit } from "./middlewares/rate-limit";
import { config } from "./config";

export const app = express();

/**
 * Итгэх proxy hop-ийн тоо (Railway edge = 1). `true` бол X-Forwarded-For-ийн
 * ЗҮҮН утгыг (клиент өөрөө тавьж болно) req.ip гэж авч, login rate limit-ийг
 * тойрох боломж олгодог тул ТООГООР өгнө. Урд нь CDN (Cloudflare г.м.)
 * нэмбэл `TRUST_PROXY=2`.
 */
const TRUST_PROXY = Number(process.env.TRUST_PROXY ?? 1);
app.set(
  "trust proxy",
  Number.isInteger(TRUST_PROXY) && TRUST_PROXY >= 0 ? TRUST_PROXY : 1,
);

app.get("/api/test", (_req: Request, res: Response) => {
  res.json({ message: "Cargo service is working!" });
});

/**
 * Зөвшөөрөгдөх origin-ууд.
 *
 * Гурван эх сурвалжаас бүрдэнэ:
 *   SITE_ORIGINS  — сургуулийн үндсэн домэйн, үргэлж зөвшөөрөгдөнө
 *   LOCAL_ORIGINS — зөвхөн production БИШ үед
 *   ENV_ORIGINS   — CORS_ORIGINS env (таслалаар олон), нэмэлт хаяг
 *
 * Үндсэн домэйныг кодод бичсэн шалтгаан: env тохируулаагүй байхад ч
 * production ажиллах ёстой. Шинэ хаяг (Vercel preview, түр домэйн) нэмэхэд
 * код хөндөхгүйгээр `CORS_ORIGINS`-оор нэмнэ.
 *
 * `credentials: true` тул "*" ашиглах боломжгүй.
 */
const SITE_ORIGINS = (process.env.SITE_ORIGINS || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const LOCAL_ORIGINS = [
  "http://localhost:3000",
  "http://localhost:3001",
  "http://localhost:3002",
];
const ENV_ORIGINS = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

// Локал хаягийг зөвхөн production БИШ үед зөвшөөрнө.
const ALLOWED_ORIGINS = [
  ...new Set([
    ...SITE_ORIGINS,
    ...(config.IS_PRODUCTION ? [] : LOCAL_ORIGINS),
    ...ENV_ORIGINS,
  ]),
];

/** Vercel-ийн preview deployment. CORS_PREVIEW_PATTERN env-ээр тохируулна. */
const PREVIEW = process.env.CORS_PREVIEW_PATTERN
  ? new RegExp(process.env.CORS_PREVIEW_PATTERN)
  : null;

logger.info(`🔓 CORS: ${ALLOWED_ORIGINS.join(", ")}`);

app.use(
  cors({
    origin: (origin, cb) => {
      // origin байхгүй = same-origin / server-to-server / curl → зөвшөөрнө.
      if (!origin) return cb(null, true);
      if (ALLOWED_ORIGINS.includes(origin) || PREVIEW?.test(origin)) {
        return cb(null, true);
      }
      return cb(null, false);
    },
    credentials: true,
  }),
);

app.use(
  pinoHttp({
    logger,
    autoLogging: { ignore: (req) => req.url === "/api/test" },
  }),
);

app.use(fileUpload());
app.use(compression());
app.use(bodyParser.json());
app.use(cookieParser());

// Brute-force хамгаалалт — login endpoint дээр.
//
// Автомат тестийн 9 багц дараалан нэвтэрдэг тул 15/15мин хязгаарт мөргөж,
// тестүүд «accessToken алга» гэж унадаг. Тиймээс ЗӨВХӨН production БИШ орчинд,
// зөвхөн `RELAX_RATE_LIMIT=1` гэж ил зөвшөөрсөн үед сулруулна. Production дээр
// энэ env юу ч байсан хамаагүй — хязгаар хэвээр үлдэнэ.
const RELAXED = !config.IS_PRODUCTION && process.env.RELAX_RATE_LIMIT === "1";
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: RELAXED ? 1000 : 15,
});
app.use((req: Request, res: Response, next: NextFunction) => {
  if (req.method !== "POST") return next();
  if (/\/(login|forgot|register)$/.test(req.path)) {
    return authLimiter(req, res, next);
  }
  return next();
});

app.use("/", router);

app.use(errorCatcher);