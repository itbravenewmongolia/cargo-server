import bcrypt from "bcryptjs";
import { defineModel } from "../db/store";

export const Customer = defineModel("Customer", {
  hide: ["password"],
  methods: {
    async createPassword(password: string) {
      const self = this as { password?: string; save: () => Promise<unknown> };
      self.password = await bcrypt.hash(password, 10);
      await self.save();
      return self.password;
    },
  },
});
