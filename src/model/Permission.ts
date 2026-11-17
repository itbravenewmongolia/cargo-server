import mongoose, { Document, Schema } from "mongoose";

export interface IPermission extends Document {
  _id: mongoose.Types.ObjectId;
  role: string;
  code: string;
  isFull: boolean;
  isRead: boolean;
  isEdit: boolean;
  isWrite: boolean;
  isRemove: boolean;
  isExport: boolean;
  isApprove: boolean;
}

const PermissionSchema = new Schema<IPermission>(
  {
    role: String,
    code: String,
    isFull: Boolean,
    isRead: Boolean,
    isEdit: Boolean,
    isWrite: Boolean,
    isRemove: Boolean,
    isExport: Boolean,
    isApprove: Boolean,
  },
  { timestamps: true },
);

export const Permission = mongoose.model<IPermission>(
  "Permission",
  PermissionSchema,
);
