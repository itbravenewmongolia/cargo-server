import { defineModel } from "../db/store";

export interface IRole {
  _id: string;
  name: string;
  description: string;
  status: boolean;
  createdBy: string | null;
  updatedBy: string | null;
  deletedAt: Date | null;
}

export const Role = defineModel("Role");
