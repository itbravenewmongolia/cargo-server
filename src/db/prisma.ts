import { PrismaClient } from "@prisma/client";
import { config } from "../config";

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = config.DATABASE_URL;
}

export const prisma = new PrismaClient();
