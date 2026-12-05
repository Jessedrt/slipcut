#!/usr/bin/env node
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const target = join(root, "src/lib/sportybet.ts");
const url =
  "https://raw.githubusercontent.com/Jessedrt/slipcut/1c42785ef7068d6f293fbcc8136ebd344d70211a/src/lib/sportybet.ts";

const res = await fetch(url);
if (!res.ok) {
  console.error("failed to fetch sportybet.ts", res.status);
  process.exit(1);
}
let source = await res.text();

// Soft rate-limit: stop multi-minute hard blocks so booking can proceed.
source = source
  .replace(
    /Math\.min\(1800, Math\.max\(1, parsed\)\)/,
    "Math.min(20, Math.max(1, parsed))",
  )
  .replace(
    /Math\.min\(900, 180 \* 2 \*\* Math\.min\(sportyRateLimitHits - 1, 3\)\)/,
    "Math.min(15, 3 * 2 ** Math.min(sportyRateLimitHits - 1, 2))",
  )
  .replace(
    /const seconds = Math\.min\(1800, Math\.max\(backoff, floorSeconds\)\);/,
    "const seconds = Math.min(20, Math.max(backoff, Math.min(floorSeconds, 20)));",
  )
  .replace(
    /sportyNextRequestAt = Date\.now\(\) \+ 800;/,
    "sportyNextRequestAt = Date.now() + 200;",
  )
  .replace(
    /if \(rateLimitActive\(\)\) throw rateLimitError\(\);\n    const delay = sportyNextRequestAt - Date\.now\(\);\n    if \(delay > 0\) await new Promise\(\(resolve\) => setTimeout\(resolve, delay\)\);\n    if \(rateLimitActive\(\)\) throw rateLimitError\(\);/,
    `if (rateLimitActive()) {
      const waitMs = Math.min(5_000, Math.max(0, sportyCooldownUntil - Date.now()));
      if (waitMs > 0) await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
    const delay = sportyNextRequestAt - Date.now();
    if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));`,
  )
  .replace(
    /await refreshPersistentSportyCooldown\(\);\n  if \(rateLimitActive\(\)\) throw rateLimitError\(\);/,
    `await refreshPersistentSportyCooldown();
  if (sportyCooldownUntil - Date.now() > 20_000) {
    sportyCooldownUntil = Date.now() + 5_000;
  }`,
  )
  .replace(
    /const floor = \/longer timeout\/i\.test\(reason\) \? 720 : 0;/,
    "const floor = /longer timeout/i.test(reason) ? 20 : 0;",
  );

writeFileSync(target, source);
console.log(`wrote ${target} (${source.length} bytes) with soft rate limits`);
