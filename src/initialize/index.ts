import { initAdmin } from "./admin";
import { initSetting } from "./setting";
import { initInstruments } from "./instrument";
import { initRooms } from "./room";

export default async () => {
  await initAdmin();
  await initSetting();
  await initInstruments();
  await initRooms();
};
