import { PrismaClient } from "@prisma/client";
import { clearSampleData } from "../src/lib/sample-data";

const db = new PrismaClient();
clearSampleData(db)
  .then((n) => console.log(`Removed ${n} sample applications and all of their related records.`))
  .finally(() => db.$disconnect());
