// Creates .env.local with random development secrets the first time the project runs.
import { existsSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

const file = new URL("../.env.local", import.meta.url);
if (!existsSync(file)) {
  writeFileSync(file, [
    "# Generated for local development. Never commit this file.",
    `SESSION_SECRET=${randomBytes(32).toString("hex")}`,
    "ADMIN_EMAIL=admin@forma.test",
    `ADMIN_PASSWORD=${randomBytes(9).toString("base64url")}`,
    "",
  ].join("\n"), { mode: 0o600 });
  console.log("Created .env.local. The local admin sign-in is in that file.");
}
