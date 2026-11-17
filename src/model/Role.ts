import mongoose, { Document, Schema } from "mongoose";
import { IAdmin } from "./Admin";

export interface IRole extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  description: string;
  status: boolean;
  createdBy: IAdmin | string;
  updatedBy: IAdmin | string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

const RoleSchema = new Schema<IRole>(
  {
    name: String,
    description: String,
    status: { type: Boolean, default: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "Admin" },
    updatedBy: { type: Schema.Types.ObjectId, ref: "Admin" },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const Role = mongoose.model<IRole>("Role", RoleSchema);
