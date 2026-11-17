import { auth } from "../../../middlewares/admin-auth";
import { createImageRouter } from "../../../utils/image-router";

export const imageRouter = createImageRouter(auth);
