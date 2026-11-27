import { defineModel } from "../db/store";

export interface IPermission {
  _id: string;
  role: string;
  code: string;
  isFull: boolean;
  isRead: boolean;
  isWrite: boolean;
  isEdit: boolean;
  isRemove: boolean;
  isExport: boolean;
  isApprove: boolean;
}

export const Permission = defineModel("Permission");
