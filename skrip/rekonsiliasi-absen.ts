import "dotenv/config";
import { db } from "../src/lib/db";
import { rekonsiliasiAbsen } from "../src/lib/integrasi/rekonsiliasi";

rekonsiliasiAbsen()
  .then((h) => console.log(JSON.stringify({ ...h, galat: h.galat.length }, null, 2)))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
