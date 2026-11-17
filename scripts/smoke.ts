// DB холболтгүйгээр app-ийн бүх модуль/route ачаалагдаж, сервер сонсож байгааг
// шалгах smoke test. index.ts-ийн mongoose.connect-ийг алгасана.
import { app } from "../src/app";

const server = app.listen(7777, () => {
  console.log("SMOKE: listening on 7777");
});

setTimeout(() => {
  server.close(() => process.exit(0));
}, 3000);
