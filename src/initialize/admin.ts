import { Admin } from "../model/Admin";
import { config } from "../config";
import { logger } from "../utils/logger";

/**
 * Анхны super admin-ийг seed хийнэ (env-ээс). Байхгүй бол үүсгэж, нууц үг тавина.
 * Login: email + password (bcrypt).
 */
export const initAdmin = async () => {
  const email = config.SUPER_ADMIN_EMAIL.toLowerCase().trim();
  const existing = await Admin.findOne({ email });
  if (existing) return;

  const admin = new Admin({
    userName: "admin",
    email,
    firstName: "Super",
    lastName: "Admin",
    isSuperAdmin: true,
    sessionScope: "NONE",
  });
  await admin.save();
  await admin.createPassword(config.SUPER_ADMIN_PASSWORD);

  logger.info(`[init] ✅ Super admin үүсгэлээ: ${email}`);
};
