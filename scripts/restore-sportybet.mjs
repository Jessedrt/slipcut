#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const target = join(root, "src/lib/sportybet.ts");
const current = existsSync(target) ? readFileSync(target, "utf8") : "";
if (current.trim() !== "PLACEHOLDER" && current.length >= 1000) {
  console.log(`src/lib/sportybet.ts already present (${current.length} bytes)`);
  process.exit(0);
}
const chunks = [];
for (let i = 0; i < 6; i++) {
  chunks.push(readFileSync(join(root, "scripts", `sportybet.b64.${i}`), "utf8").trim());
}
const restored = Buffer.from(chunks.join(""), "base64");
writeFileSync(target, restored);
console.log(`restored src/lib/sportybet.ts (${restored.length} bytes)`);
