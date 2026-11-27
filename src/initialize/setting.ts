import { logger } from "../utils/logger";
import { getSetting } from "../model/Setting";

/** Компанийн singleton тохиргоо. */
export const initSetting = async () => {
  const setting = await getSetting();
  logger.info(`[init] ✅ Тохиргоо: ${setting.companyName}`);
};
