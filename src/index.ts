import mongoose from "mongoose";
import { config } from "./config";
import { app } from "./app";
import initialize from "./initialize";
import { startAutoExtend } from "./helpers/auto-extend";
import { logger } from "./utils/logger";
import dotenv from "dotenv";

dotenv.config();

process.on("uncaughtException", (err) => {
  logger.error({ err }, "❌ Uncaught Exception");
});

process.on("unhandledRejection", (reason) => {
  logger.error({ err: reason }, "❌ Unhandled Rejection");
});

(async () => {
  mongoose.set("strictQuery", true);

  try {
    if (!config.DB_URI) {
      throw new Error("MongoDB connection string (DB) тодорхойлогдоогүй байна.");
    }
    await mongoose.connect(config.DB_URI);
    logger.info("✅ MongoDB холбогдлоо.");
  } catch (error: any) {
    logger.error({ err: error }, "MongoDB холболт амжилтгүй.");
    process.exit(1);
  }

  mongoose.connection.on("error", (error) => {
    logger.error({ err: error }, "MongoDB connection error");
  });

  const port = config.PORT;

  const server = app.listen(port, async () => {
    logger.info(`✅ Server ажиллаж байна: http://localhost:${port}`);
    await initialize();
    startAutoExtend();
  });

  process.on("SIGTERM", () => {
    logger.info("🛑 SIGTERM — server хааж байна...");
    server.close(() => {
      mongoose.connection
        .close()
        .then(() => {
          logger.info("✅ MongoDB холболт хаагдлаа.");
          process.exit(0);
        })
        .catch((err) => {
          logger.error({ err }, "MongoDB хаахад алдаа гарлаа.");
          process.exit(1);
        });
    });
  });
})();
