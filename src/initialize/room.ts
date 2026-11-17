import { Room } from "../model/Room";
import { logger } from "../utils/logger";

/**
 * Анхны 3 өрөөг ЗӨВХӨН ХООСОН систем дээр seed хийнэ.
 * Өрөө аль хэдийн байвал хөндөхгүй — импортын дараа default өрөөнүүд
 * дахин ургахаас сэргийлнэ.
 */
export const initRooms = async () => {
  const existing = await Room.countDocuments({ deletedAt: null });
  if (existing > 0) return;

  const result = await Room.bulkWrite(
    [1, 2, 3].map((n) => ({
      updateOne: {
        filter: { name: `Өрөө ${n}`, deletedAt: null },
        update: {
          $setOnInsert: { name: `Өрөө ${n}`, sort: n, isActive: true, deletedAt: null },
        },
        upsert: true,
      },
    })),
  );
  if (result.upsertedCount) {
    logger.info(`[init] ✅ ${result.upsertedCount} өрөө үүсгэлээ.`);
  }
};
