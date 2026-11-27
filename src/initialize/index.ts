import { initAdmin } from "./admin";
import { initCargo } from "./cargo";
import { initSetting } from "./setting";

export default async () => {
  await initAdmin();
  await initSetting();
  await initCargo();
};
