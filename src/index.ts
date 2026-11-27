import "dotenv/config";
import { config } from "./config";
import { app } from "./app";
import { prisma } from "./db/prisma";
import initialize from "./initialize";
import { logger } from "./utils/logger";

process.on("uncaughtException", (err) => {
  logger.error({ err }, "❌ Uncaught Exception");
});

process.on("unhandledRejection", (reason) => {
  logger.error({ err: reason }, "❌ Unhandled Rejection");
});

(async () => {
  try {
    if (!config.DATABASE_URL) {
      throw new Error("PostgreSQL connection string (DATABASE_URL) тодорхойлогдоогүй байна.");
    }
    await prisma.$connect();
    logger.info("✅ PostgreSQL холбогдлоо.");
  } catch (error: any) {
    logger.error({ err: error }, "PostgreSQL холболт амжилтгүй.");
    process.exit(1);
  }

  const port = config.PORT;

  const server = app.listen(port, async () => {
    logger.info(`✅ Server ажиллаж байна: http://localhost:${port}`);
    await initialize();
  });

  process.on("SIGTERM", () => {
    logger.info("🛑 SIGTERM — server хааж байна...");
    server.close(() => {
      prisma
        .$disconnect()
        .then(() => {
          logger.info("✅ PostgreSQL холболт хаагдлаа.");
          process.exit(0);
        })
        .catch((err) => {
          logger.error({ err }, "PostgreSQL хаахад алдаа гарлаа.");
          process.exit(1);
        });
    });
  });
})();
