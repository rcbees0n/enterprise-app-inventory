import { PrismaClient } from "@prisma/client";
import { loadSampleData } from "../src/lib/sample-data";

const db = new PrismaClient();
loadSampleData(db)
  .then((n) => console.log(`Loaded ${n} sample applications.`))
  .finally(() => db.$disconnect());
