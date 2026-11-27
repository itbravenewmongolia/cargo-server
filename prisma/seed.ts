import "dotenv/config";
import { prisma } from "../src/db/prisma";
import initialize from "../src/initialize";

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed development credentials in production");
  }
  await prisma.$connect();
  await initialize();
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
