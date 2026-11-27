interface Config {
  JWT_API_SECRET: string;
  JWT_API_EXPIRESIN: string;
  PORT: string;
  DB_URI: string;
  DATABASE_URL: string;
  SALT: string;
  SERVER_NAME: string;
  SUPER_ADMIN_EMAIL: string;
  SUPER_ADMIN_PASSWORD: string;
  SERVER_ENV?: string;
  IS_PRODUCTION: boolean;
  LOG_LEVEL?: string;
  AWS: {
    REGION: string;
    ACCESS_KEY_ID: string;
    SECRET_ACCESS_KEY: string;
    BUCKET: string;
  };
  /** Зургийн файл Cloudflare R2 дээр, бүртгэл нь PostgreSQL images хүснэгтэд. */
  R2: {
    ACCOUNT_ID: string;
    ACCESS_KEY_ID: string;
    SECRET_ACCESS_KEY: string;
    BUCKET: string;
    PUBLIC_URL: string;
    ENABLED: boolean;
  };
  // Серверийн ил гарц (callback / файлын URL үүсгэхэд).
  PUBLIC_BASE_URL: string;
  /**
   * QPay v2 merchant. tenger-server-тэй НЭГ merchant (нэг хүний бизнес) тул
   * credential-ийг тэндээс хуулж тавина. USERNAME/PASSWORD/INVOICE_CODE
   * тохируулаагүй бол QPay зам ажиллахгүй (ENABLED=false) — сервер босно.
   */
  QPAY: {
    HOST: string;
    USERNAME?: string;
    PASSWORD?: string;
    INVOICE_CODE?: string;
    ENABLED: boolean;
  };
  /**
   * verify.mn — сурагчийн бүртгэл / нууц үг сэргээх SMS баталгаажуулалт.
   * tenger-server-тэй НЭГ API key. Тохируулаагүй бол тэр урсгал л ажиллахгүй.
   */
  VERIFY_MN: {
    API_KEY?: string;
    BASE_URL?: string;
  };
}

function configure(): Config {
  const isProd =
    (process.env.SERVER_ENV || process.env.NODE_ENV || "").toLowerCase() ===
    "production";
  const read = (name: string, devFallback: string) => {
    const value = process.env[name];
    if (value) return value;
    if (!isProd) return devFallback;
    throw new Error(`process.env.${name} not defined`);
  };

  const port = read("PORT", "3000");

  return {
    JWT_API_SECRET: read("JWTAPISECRET", "dev-cargo-jwt-secret-change-me"),
    SALT: read("SALT", "cargo"),
    DATABASE_URL: read(
      "DATABASE_URL",
      "postgresql://cargo:cargo@localhost:5432/cargo",
    ),
    DB_URI: read(
      "DATABASE_URL",
      "postgresql://cargo:cargo@localhost:5432/cargo",
    ),
    PORT: port,
    JWT_API_EXPIRESIN: read("JWTAPIEXPIRESIN", "30d"),
    SERVER_NAME: "CARGO",
    SUPER_ADMIN_EMAIL: process.env.SUPER_ADMIN_EMAIL || "admin@cargo.mn",
    SUPER_ADMIN_PASSWORD: process.env.SUPER_ADMIN_PASSWORD || "Aa123123",
    SERVER_ENV: process.env.SERVER_ENV,
    IS_PRODUCTION: isProd,
    LOG_LEVEL: process.env.LOG_LEVEL,
    AWS: {
      REGION: process.env.REGION || "",
      ACCESS_KEY_ID: process.env.ACCESS_KEY_ID || "",
      SECRET_ACCESS_KEY: process.env.SECRET_ACCESS_KEY || "",
      BUCKET: process.env.BUCKET || "",
    },
    R2: {
      ACCOUNT_ID: process.env.R2_ACCOUNT_ID || "",
      ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID || "",
      SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY || "",
      BUCKET: process.env.R2_BUCKET || "",
      PUBLIC_URL: (process.env.R2_PUBLIC_URL || "").replace(/\/+$/, ""),
      ENABLED: Boolean(
        process.env.R2_ACCOUNT_ID &&
          process.env.R2_ACCESS_KEY_ID &&
          process.env.R2_SECRET_ACCESS_KEY &&
          process.env.R2_BUCKET &&
          process.env.R2_PUBLIC_URL,
      ),
    },
    PUBLIC_BASE_URL: (process.env.PUBLIC_BASE_URL || `http://localhost:${port}`).replace(/\/+$/, ""),
    QPAY: {
      HOST: process.env.QPAY_HOST || "merchant.qpay.mn",
      USERNAME: process.env.QPAY_USERNAME,
      PASSWORD: process.env.QPAY_PASSWORD,
      INVOICE_CODE: process.env.INVOICE_CODE,
      ENABLED: Boolean(
        process.env.QPAY_USERNAME &&
          process.env.QPAY_PASSWORD &&
          process.env.INVOICE_CODE,
      ),
    },
    VERIFY_MN: {
      API_KEY: process.env.VERIFY_MN_API_KEY,
      BASE_URL: process.env.VERIFY_MN_BASE_URL,
    },
  };
}

export const config = configure();
