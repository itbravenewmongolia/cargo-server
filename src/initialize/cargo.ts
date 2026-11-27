import { logger } from "../utils/logger";
import { Route } from "../model/Route";
import { Tariff } from "../model/Tariff";
import { Warehouse } from "../model/Warehouse";

/**
 * Хоосон систем дээр гадаад/Монгол агуулах, чиглэл, тариф үүсгэнэ.
 * Аль хэдийн байвал хөндөхгүй.
 */
export const initCargo = async () => {
  const existing = await Warehouse.countDocuments({ deletedAt: null });
  if (existing > 0) return;

  const origin = await Warehouse.create({
    code: "CAN-GZ",
    name: "Гуанжоу агуулах",
    countryCode: "CN",
    city: "Guangzhou",
    addressLine: "88 Xingang Road",
    timezone: "Asia/Shanghai",
    type: "ORIGIN",
    phone: "+86-20-0000-0000",
  });
  const destination = await Warehouse.create({
    code: "ULN-UB",
    name: "Улаанбаатар агуулах",
    countryCode: "MN",
    city: "Ulaanbaatar",
    addressLine: "Сонгинохайрхан",
    timezone: "Asia/Ulaanbaatar",
    type: "DESTINATION",
    phone: "+976-7000-0000",
  });
  const route = await Route.create({
    code: "CN-MN",
    name: "Гуанжоу — Улаанбаатар",
    originWarehouse: origin._id,
    destinationWarehouse: destination._id,
    originCountry: origin.countryCode,
    destinationCountry: destination.countryCode,
    estimatedTransitDays: 14,
    isActive: true,
  });
  await Tariff.create({
    code: "STD-CN-MN",
    name: "Стандарт кг тариф",
    route: route._id,
    serviceType: "STANDARD",
    currency: "USD",
    pricePerKg: 8,
    volumetricDivisor: 5000,
    chargeableWeightBasis: "GREATER_OF",
    minimumCharge: 5,
    extraFees: [{ name: "Гааль", amount: 2 }],
    isActive: true,
  });

  logger.info("[init] ✅ Агуулах, чиглэл, тариф үүсгэлээ.");
};
