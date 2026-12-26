// Empties a test data folder. Refuses anything except the two folders the tests own.
import { rmSync } from "node:fs";
const dir = process.argv[2];
if (dir !== "data/test" && dir !== "data/e2e") { console.error("Only data/test and data/e2e can be cleaned."); process.exit(1); }
rmSync(new URL(`../${dir}`, import.meta.url), { recursive: true, force: true });
