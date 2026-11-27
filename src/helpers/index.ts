import { ValidationError } from "../utils/error-handlers";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** PostgreSQL uuid. Буруу формат бол 400. */
export const ObjectId = (id: string) => {
  if (!UUID.test(id)) {
    throw new ValidationError("ID буруу байна.");
  }
  return id;
};
