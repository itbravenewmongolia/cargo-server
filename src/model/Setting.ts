import { defineModel } from "../db/store";

export const Setting = defineModel("Setting");

export const getSetting = async () => {
  const existing = await Setting.findOne();
  if (existing) return existing;
  return Setting.create({});
};
