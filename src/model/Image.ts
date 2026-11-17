import mongoose, { Document } from "mongoose";
import { IAdmin } from "./Admin";

export interface IImage extends Document {
  name: string;
  url: string;
  key: string;
  blurHash: string;
  height: number;
  width: number;
  size: number;
  mime: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  deletedBy: IAdmin | string;
}

const ImageSchema = new mongoose.Schema<IImage>(
  {
    name: String,
    url: String,
    key: String,
    blurHash: String,
    height: Number,
    width: Number,
    size: Number,
    mime: String,
    deletedAt: { type: Date, default: null },
    deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
  },
  { timestamps: true },
);

export const Image = mongoose.model<IImage>("Image", ImageSchema);
