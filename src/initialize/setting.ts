import { SchoolSetting } from "../model/SchoolSetting";
import { logger } from "../utils/logger";

/**
 * Сургуулийн singleton тохиргоог seed хийнэ — цагийн сүлжээ, ажлын өдөр,
 * тасалтын хязгаар бүгд default-оор орно.
 */
export const initSetting = async () => {
  const existing = await SchoolSetting.findOne();
  if (existing) return;
  const created = await SchoolSetting.create({});
  logger.info(
    `[init] ✅ Сургуулийн тохиргоо үүсгэлээ (${created.timeSlots.length} цаг).`,
  );
};
