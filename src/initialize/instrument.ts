import { Instrument } from "../model/Instrument";
import { DEFAULT_INSTRUMENTS } from "../constant/TIME_SLOTS";
import { logger } from "../utils/logger";

/**
 * Хөгжмийн үндсэн төрлүүдийг ЗӨВХӨН ХООСОН систем дээр seed хийнэ.
 *
 * Аль хэдийн ямар нэг төрөл байвал хөндөхгүй — эс тэгвээс админ хэрэггүй
 * төрлийг устгах бүрд, эсвэл бодит өгөгдөл импортлосны дараа сервер асах
 * бүрд default-ууд дахин ургана.
 *
 * Хоосон үед нэрээр upsert хийдэг тул seed script-тэй зэрэг ажилласан ч
 * давхардахгүй (нэр дээр unique index бас байгаа).
 */
export const initInstruments = async () => {
  const existing = await Instrument.countDocuments({ deletedAt: null });
  if (existing > 0) return;

  const result = await Instrument.bulkWrite(
    DEFAULT_INSTRUMENTS.map((i) => ({
      updateOne: {
        filter: { name: i.name, deletedAt: null },
        update: { $setOnInsert: { ...i, lessonRate: 0, deletedAt: null } },
        upsert: true,
      },
    })),
  );
  if (result.upsertedCount) {
    logger.info(
      `[init] ✅ Хөгжмийн ${result.upsertedCount} төрөл үүсгэлээ (ханш 0 — тохиргооноос оруулна).`,
    );
  }
};
