import mongoose, { Document, Schema } from "mongoose";
import { IAdmin } from "./Admin";

/**
 * Хичээлийн өрөө. Нэг өрөөнд нэг цагт нэг л хичээл орно (хатуу нөөц).
 */
export interface IRoom extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  description: string | null;
  sort: number;
  isActive: boolean;
  createdBy: IAdmin | string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

const RoomSchema = new Schema<IRoom>(
  {
    name: String,
    description: { type: String, default: null },
    sort: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "Admin" },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// Өрөөний нэр давхардуулахгүй (устгагдсаныг тооцохгүй).
RoomSchema.index(
  { name: 1 },
  { unique: true, partialFilterExpression: { deletedAt: null } },
);

export const Room = mongoose.model<IRoom>("Room", RoomSchema);
