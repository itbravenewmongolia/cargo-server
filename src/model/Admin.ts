import bcrypt from "bcryptjs";
import { defineModel } from "../db/store";
import { ValidationError } from "../utils/error-handlers";

export interface IAdmin {
  _id: string;
  avatar: string | null;
  userName: string | null;
  lastName: string | null;
  firstName: string | null;
  password?: string;
  role: string | null;
  isSuperAdmin: boolean;
  sessionScope: string;
  warehouseIds: string[];
  email: string | null;
  phone: string | null;
  userSuspended: boolean;
  userStatus: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  deletedBy: string | null;
  hasPasswordValidated: boolean;
  set: (patch: Record<string, unknown>) => IAdmin;
  save: () => Promise<IAdmin>;
  toObject: () => Record<string, unknown>;
  validatePassword: (password: string) => Promise<boolean>;
  createPassword: (password: string) => Promise<string>;
}

export const Admin = defineModel("Admin", {
  hide: ["password"],
  methods: {
    async validatePassword(password: string) {
      const self = this as IAdmin;
      if (!self.password) {
        throw new ValidationError("Нэвтрэх нэр эсвэл нууц үг буруу.");
      }
      return bcrypt.compare(password, self.password);
    },
    async createPassword(password: string) {
      const self = this as IAdmin;
      self.hasPasswordValidated = true;
      self.password = await bcrypt.hash(password, 10);
      await self.save();
      return self.password;
    },
  },
});
