interface Config {
  JWT_API_SECRET: string;
  JWT_API_EXPIRESIN: string;
  PORT: string;
  DB_URI: string;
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
  if (!process.env.JWTAPIEXPIRESIN) {
    throw new Error("process.env.JWTAPIEXPIRESIN not defined");
  } else if (!process.env.SALT) {
    throw new Error("process.env.SALT not defined");
  } else if (!process.env.DB) {
    throw new Error("process.env.DB not defined");
  } else if (!process.env.PORT) {
    throw new Error("process.env.PORT not defined");
  } else if (!process.env.JWTAPISECRET) {
    throw new Error("process.env.JWTAPISECRET not defined");
  }

  return {
    JWT_API_SECRET: process.env.JWTAPISECRET,
    SALT: process.env.SALT,
    DB_URI: process.env.DB,
    PORT: process.env.PORT,
    JWT_API_EXPIRESIN: process.env.JWTAPIEXPIRESIN,
    SERVER_NAME: "MUSIC_SCHOOL",
    SUPER_ADMIN_EMAIL: process.env.SUPER_ADMIN_EMAIL || "admin@cargo.mn",
    SUPER_ADMIN_PASSWORD: process.env.SUPER_ADMIN_PASSWORD || "Aa123123",
    SERVER_ENV: process.env.SERVER_ENV,
    IS_PRODUCTION:
      (process.env.SERVER_ENV || "").toLowerCase() === "production",
    LOG_LEVEL: process.env.LOG_LEVEL,
    AWS: {
      REGION: process.env.REGION || "",
      ACCESS_KEY_ID: process.env.ACCESS_KEY_ID || "",
      SECRET_ACCESS_KEY: process.env.SECRET_ACCESS_KEY || "",
      BUCKET: process.env.BUCKET || "",
    },
    PUBLIC_BASE_URL: (process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT}`).replace(/\/+$/, ""),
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
