import { IAdmin } from "../model/Admin";
import { ForbiddenError } from "./error-handlers";

type AccessAdmin = Pick<IAdmin, "isSuperAdmin" | "warehouseIds"> | null | undefined;

const idOf = (value: unknown) => {
  if (value && typeof value === "object" && "_id" in value) {
    return String((value as { _id: unknown })._id);
  }
  return String(value ?? "");
};

/** null = бүх агуулах (super admin, эсвэл агуулах оноогоогүй оффисын ажилтан). */
export const assignedWarehouseIds = (admin: AccessAdmin): string[] | null => {
  if (!admin || admin.isSuperAdmin) return null;
  const ids = (admin.warehouseIds || []).map((id) => idOf(id));
  return ids.length ? ids : null;
};

export const assertWarehouseAccess = (admin: AccessAdmin, warehouseId: unknown) => {
  const ids = assignedWarehouseIds(admin);
  if (!ids) return;
  if (!ids.includes(idOf(warehouseId))) {
    throw new ForbiddenError("Энэ агуулахын хандалт байхгүй.");
  }
};

export const canSeeWarehouses = (admin: AccessAdmin, warehouseIds: unknown[]) => {
  const ids = assignedWarehouseIds(admin);
  if (!ids) return true;
  return warehouseIds.some((id) => id && ids.includes(idOf(id)));
};
