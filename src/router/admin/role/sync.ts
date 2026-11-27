import { PERMISSION_CODES } from "../../../constant";
import { Permission } from "../../../model/Permission";
import { ValidationError } from "../../../utils/error-handlers";

export interface RolePermissionInput {
  code: string;
  isFull?: boolean;
  isRead?: boolean;
  isWrite?: boolean;
  isEdit?: boolean;
  isRemove?: boolean;
  isExport?: boolean;
  isApprove?: boolean;
}

export const syncRolePermissions = async (
  roleId: unknown,
  items: RolePermissionInput[],
) => {
  for (const item of items) {
    if (!PERMISSION_CODES.includes(item.code as (typeof PERMISSION_CODES)[number])) {
      throw new ValidationError(`Эрхийн код буруу: ${item.code}`);
    }
  }

  await Permission.deleteMany({ role: String(roleId) });
  if (!items.length) return;
  await Permission.insertMany(
    items.map((item) => ({
      role: String(roleId),
      code: item.code,
      isFull: Boolean(item.isFull),
      isRead: Boolean(item.isFull || item.isRead),
      isWrite: Boolean(item.isFull || item.isWrite),
      isEdit: Boolean(item.isFull || item.isEdit),
      isRemove: Boolean(item.isFull || item.isRemove),
      isExport: Boolean(item.isFull || item.isExport),
      isApprove: Boolean(item.isFull || item.isApprove),
    })),
  );
};
