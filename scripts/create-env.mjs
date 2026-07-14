// .env dosyası yoksa oluşturur (ilk kurulum için).
import { existsSync, writeFileSync } from "node:fs";

if (existsSync(".env")) {
  console.log(".env zaten var, dokunulmadı.");
  process.exit(0);
}

writeFileSync(
  ".env",
  `DATABASE_URL="file:./dev.db"\nNEXT_TELEMETRY_DISABLED=1\n`,
);

console.log(".env oluşturuldu.");
