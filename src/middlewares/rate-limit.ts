import { NextFunction, Request, Response } from "express";

/**
 * Хамаарал нэмэхгүй, санах ойд суурилсан хөнгөн rate limiter (fixed window).
 * ⚠ Process бүрт тусдаа — олон instance бол Redis руу шилжүүлнэ.
 */
type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
let lastSweep = 0;

const sweep = (now: number) => {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
};

/**
 * X-Forwarded-For-ийг ӨӨРСДӨӨ задлахгүй: зүүн талын утгыг клиент өөрөө
 * тавьж болох тул хүсэлт бүрт өөр IP илгээж хязгаарыг тойрно. `req.ip` нь
 * app.ts-ийн `trust proxy` (hop-ийн тоо)-оор зөвхөн итгэмжит proxy-н нэмсэн
 * утгыг авна.
 */
const clientIp = (req: Request): string =>
  req.ip || req.socket?.remoteAddress || "unknown";

export const rateLimit = (opts: {
  windowMs: number;
  max: number;
  message?: string;
}) => {
  const { windowMs, max } = opts;
  const message =
    opts.message || "Хэт олон оролдлого. Түр хүлээгээд дахин оролдоно уу.";

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    sweep(now);

    const key = `${req.method}:${req.path}:${clientIp(req)}`;
    let bucket = buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }

    bucket.count += 1;

    if (bucket.count > max) {
      const retryAfter = Math.ceil((bucket.resetAt - now) / 1000);
      res.setHeader("Retry-After", String(retryAfter));
      return res.status(429).json({ message });
    }

    next();
  };
};

/**
 * Түлхүүр (ж: утас) тус бүрээр БУРУУ оролдлогыг тоолно — IP сольж ч нэг
 * дансыг brute force хийх боломжгүй. Амжилттай нэвтэрвэл тэглэнэ.
 * Fixed window: эхний алдаанаас хойш `windowMs`.
 * ⚠ Process бүрт тусдаа (rateLimit-тэй адил).
 */
export const failureLimiter = (opts: { windowMs: number; max: number }) => {
  const failures = new Map<string, Bucket>();
  let lastFailureSweep = 0;

  return {
    /** Хаагдсан бол дахин оролдох хүртэлх секунд, үгүй бол 0. */
    retryAfter(key: string): number {
      const now = Date.now();
      const bucket = failures.get(key);
      if (!bucket || bucket.resetAt <= now || bucket.count < opts.max) return 0;
      return Math.ceil((bucket.resetAt - now) / 1000);
    },
    fail(key: string) {
      const now = Date.now();
      if (now - lastFailureSweep >= 60_000) {
        lastFailureSweep = now;
        for (const [k, b] of failures) if (b.resetAt <= now) failures.delete(k);
      }
      const bucket = failures.get(key);
      if (!bucket || bucket.resetAt <= now) {
        failures.set(key, { count: 1, resetAt: now + opts.windowMs });
      } else {
        bucket.count += 1;
      }
    },
    reset(key: string) {
      failures.delete(key);
    },
  };
};
