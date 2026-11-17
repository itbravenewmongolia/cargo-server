import mongoose, { Document, Schema } from "mongoose";
import { VerifySessionStatus } from "../3dparty/verify-mn";

export const PHONE_VERIFY_PURPOSE = {
  /** Сургууль бүртгэсэн сурагч апп-д анх удаа өөрөө нууц үг тавина. */
  REGISTER: "REGISTER",
  /** Нууц үгээ мартсан — SMS-ээр баталгаажуулаад шинэ нууц үг тавина. */
  FORGOT: "FORGOT",
} as const;

export type PhoneVerifyPurpose =
  (typeof PHONE_VERIFY_PURPOSE)[keyof typeof PHONE_VERIFY_PURPOSE];

/**
 * verify.mn-ийн нэг баталгаажуулалт. Сурагч биш УТСАНД холбогдоно — нэг утсанд
 * (эцэг эх) хэд хэдэн хүүхэд байж болох тул сурагчдыг эцэслэх үед утсаар хайна.
 */
export interface IPhoneVerification extends Document {
  _id: mongoose.Types.ObjectId;
  purpose: PhoneVerifyPurpose;
  /** normalizePhone хийсэн (99112233). */
  phone: string;
  /** Хэрэглэгч 144773 руу илгээх нэг удаагийн код. */
  code: string;
  /**
   * Санамсаргүй нууц түлхүүр — status/complete-д ЗААВАЛ. `_id` (ObjectId)
   * таамаглагдах тул зөвхөн id-гаар бусдын баталгаажуулалтыг ашиглахаас сэргийлнэ.
   */
  statusToken: string;
  sessionId: string | null;
  displayInstruction: string | null;
  smsUri: string | null;
  status: VerifySessionStatus;
  expiresAt: Date | null;
  verifiedAt: Date | null;
  /** Нууц үг тавихад ашигласан мөч — нэг SMS = нэг үйлдэл. */
  consumedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const PhoneVerificationSchema = new Schema<IPhoneVerification>(
  {
    purpose: {
      type: String,
      enum: Object.values(PHONE_VERIFY_PURPOSE),
      required: true,
    },
    phone: { type: String, required: true, index: true },
    code: { type: String, required: true },
    statusToken: { type: String, required: true, select: false },
    sessionId: { type: String, default: null },
    displayInstruction: { type: String, default: null },
    smsUri: { type: String, default: null },
    status: {
      type: String,
      enum: ["PENDING", "VERIFIED", "EXPIRED"],
      default: "PENDING",
    },
    expiresAt: { type: Date, default: null },
    verifiedAt: { type: Date, default: null },
    consumedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// Хуучин бичлэгүүд хэрэггүй — 7 хоногийн дараа Mongo өөрөө устгана.
PhoneVerificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7 * 24 * 3600 });

export const PhoneVerification = mongoose.model<IPhoneVerification>(
  "PhoneVerification",
  PhoneVerificationSchema,
);
