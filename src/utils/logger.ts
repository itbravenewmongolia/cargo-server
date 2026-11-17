import pino from "pino";
import { config } from "../config";

const isProduction =
  config.SERVER_ENV === "production" || process.env.NODE_ENV === "production";

/**
 * Төвлөрсөн logger (pino).
 * - Production: JSON лог stdout руу
 * - Dev: pino-pretty өнгөтэй
 * - Мэдрэг талбарууд (нууц үг, token) автоматаар [REDACTED]
 */
export const logger = pino({
  level: config.LOG_LEVEL || (isProduction ? "info" : "debug"),
  redact: {
    paths: [
      "password",
      "newPassword",
      "oldPassword",
      "currentPassword",
      "token",
      "accessToken",
      "refreshToken",
      "authorization",
      "req.headers.authorization",
      "*.password",
      "*.token",
    ],
    censor: "[REDACTED]",
  },
  ...(isProduction
    ? {}
    : {
        transport: {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "SYS:HH:MM:ss",
            ignore: "pid,hostname",
          },
        },
      }),
});

export const createLogger = (module: string) => logger.child({ module });
