import mongoose, { Document, Schema } from "mongoose";
import bcrypt from "bcryptjs";
import { ValidationError } from "../utils/error-handlers";
import { SESSION_SCOPE } from "../constant/SESSION_SCOPE";
import { IRole } from "./Role";

export interface IAdmin extends Document {
  _id: mongoose.Types.ObjectId;
  avatar: string | null;
  userName: string | null;
  lastName: string | null;
  firstName: string | null;
  password: string;
  role: IRole | string | null;
  // Super admin бол бүх эрхийг автоматаар авна (seed хийгдэнэ).
  isSuperAdmin: boolean;
  sessionScope: string;
  email: string | null;
  phone: string | null;
  userSuspended: boolean;
  userStatus: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  deletedBy: IAdmin | string;
  hasPasswordValidated: boolean;
  validatePassword: (password: string) => Promise<boolean>;
  createPassword: (password: string) => Promise<string>;
}

const AdminSchema = new Schema<IAdmin>(
  {
    password: { type: String, select: false },
    avatar: String,
    userName: String,
    lastName: String,
    firstName: String,
    phone: String,
    email: { type: String, index: true },
    role: { type: Schema.Types.ObjectId, ref: "Role", default: null },
    isSuperAdmin: { type: Boolean, default: false },
    userSuspended: { type: Boolean, default: false },
    userStatus: { type: String, default: "ACTIVE" },
    hasPasswordValidated: Boolean,
    sessionScope: { type: String, default: SESSION_SCOPE.NONE },
    deletedAt: { type: Date, default: null },
    deletedBy: { type: Schema.Types.ObjectId, ref: "Admin" },
  },
  { timestamps: true },
);

// Нууц үгийн hash JSON-д хэзээ ч гарахгүй (select: false-ийн нэмэлт хамгаалалт).
AdminSchema.set("toJSON", {
  transform: (_doc, ret: Record<string, any>) => {
    delete ret.password;
    return ret;
  },
});

AdminSchema.methods.createPassword = async function (password: string) {
  const SALT_ROUNDS = 10;
  const newPassword = await bcrypt.hash(password, SALT_ROUNDS);
  this.hasPasswordValidated = true;
  this.password = newPassword;
  await this.save();
  return newPassword;
};

AdminSchema.methods.validatePassword = async function (password: string) {
  if (!this.password) {
    throw new ValidationError("Нэвтрэх нэр эсвэл нууц үг буруу.");
  }
  try {
    return await bcrypt.compare(password, this.password);
  } catch (error) {
    throw new ValidationError("Нууц үг шалгахад алдаа гарлаа.");
  }
};

export const Admin = mongoose.model<IAdmin>("Admin", AdminSchema);
