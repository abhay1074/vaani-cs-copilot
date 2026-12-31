import { openDb, resetDemoData } from "../src/db/index";

await resetDemoData(await openDb());
console.log("Demo data reset.");
