#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";

function patch(path, replacements) {
  let source = readFileSync(path, "utf8");
  let changed = false;
  for (const [from, to, label] of replacements) {
    if (source.includes(from)) {
      source = source.replace(from, to);
      changed = true;
      continue;
    }
    if (to && source.includes(to)) continue;
    if (!to) {
      console.log(`${label}: source already absent`);
      continue;
    }
    throw new Error(`${label}: expected source not found in ${path}`);
  }
  if (changed) writeFileSync(path, source);
  console.log(`${path}: ${changed ? "patched" : "already patched"}`);
}

function removeBefore(path, start, end, label) {
  let source = readFileSync(path, "utf8");
  const from = source.indexOf(start);
  if (from < 0) {
    console.log(`${label}: source already absent`);
    return;
  }
  const to = source.indexOf(end, from + start.length);
  if (to < 0) throw new Error(`${label}: end marker not found in ${path}`);
  source = source.slice(0, from) + source.slice(to);
  writeFileSync(path, source);
  console.log(`${path}: removed ${label}`);
}

patch("src/lib/engine.ts", [
  [
    'const ENGINE_POLICY_VERSION = "odds-target-ladder-v7";',
    'const ENGINE_POLICY_VERSION = "odds-target-ladder-v8";',
    "engine cache version",
  ],
  [
    `  const ranked = results\n    .flatMap((r) =>\n      r.ok ? r.selections.filter((p) => p.analysisBasis === "mathematical_projection") : [],\n    )\n    .sort((a, b) => b.modelScore - a.modelScore);`,
    `  const ranked = results\n    .flatMap((r) => (r.ok ? r.selections : []))\n    .sort(\n      (a, b) =>\n        Number(b.analysisBasis === "mathematical_projection") -\n          Number(a.analysisBasis === "mathematical_projection") ||\n        b.modelScore - a.modelScore ||\n        (b.trackRecord.hitRate ?? -1) - (a.trackRecord.hitRate ?? -1) ||\n        (a.odds ?? 99) - (b.odds ?? 99),\n    );`,
    "engine market-only fallback",
  ],
  [
    '        : "Insufficient evidence-qualified Conservative selections for engine cards.",',
    '        : "Insufficient qualified Conservative selections for engine cards.",',
    "engine empty-pool message",
  ],
  [
    '    "The engine builds separate 2×, 3×, 5×, 10×, 20× and 50× target cards from evidence-qualified Conservative selections.",',
    '    "The engine builds separate 2×, 3×, 5×, 10×, 20× and 50× target cards from Conservative selections. Statistical projections rank first; live SportyBet fallbacks are used when history providers have no usable rows.",',
    "engine intro fallback copy",
  ],
  [
    '    "Settled hit rate prioritises stronger market families first; other mathematically qualified selections can fill longer cards when needed.",',
    '    "Settled hit rate prioritises stronger market families first; mathematically scored selections rank ahead of live-market fallbacks.",',
    "engine intro ranking copy",
  ],
]);

// Rate-limit work already made discover use requestedFixtureCount and a no-op
// refresh. Keep the football Aggressive 1.16–1.70 discovery cap on that shape.
patch("server/routes/api/miniapp/build.post.ts", [
  [
    `    discover: (sport, _limit, window) => listUpcomingPicks(sport, requestedFixtureCount, window),`,
    `    discover: async (sport, _limit, window) => {
      const listed = await listUpcomingPicks(sport, requestedFixtureCount, window);
      if (!Array.isArray(listed)) return listed;
      if (sport !== "football" || request.value.risk !== "aggressive") return listed;
      return listed.filter(
        (pick) => typeof pick.odds === "number" && pick.odds >= 1.16 && pick.odds <= 1.7,
      );
    },`,
    "football aggressive 1.70 discovery cap",
  ],
  [
    `  const result = await withBuildDeadline(buildSlip(request.value, dependencies));
  if (result.ok) {`,
    `  const result = await withBuildDeadline(buildSlip(request.value, dependencies));
  if (result.ok && request.value.sport === "football" && request.value.risk === "aggressive") {
    result.policy = {
      ...result.policy,
      maxOdds: 1.7,
      explanation: "Football Aggressive uses 1.16–1.70 per selection.",
    };
  }
  if (result.ok) {`,
    "football aggressive response policy",
  ],
]);

patch("src/components/mini-app-refresh.tsx", [
  [
    'type Tab = "build" | "cut" | "predict" | "engine" | "slips";',
    'type Tab = "build" | "cut" | "engine" | "slips";',
    "remove Predict tab type",
  ],
  [
    'type Pending = "build" | "cut" | "ingest" | "predict" | "book" | "history" | null;',
    'type Pending = "build" | "cut" | "ingest" | "book" | "history" | null;',
    "remove Predict pending state",
  ],
  [
    `  const [predictSport, setPredictSport] = useState<BookSport>("football");
  const [predictHome, setPredictHome] = useState("");
  const [predictAway, setPredictAway] = useState("");
  const [prediction, setPrediction] = useState<Extract<PredictionApiResult, { ok: true }>["prediction"] | null>(null);
`,
    "",
    "remove Predict component state",
  ],
]);

removeBefore(
  "src/components/mini-app-refresh.tsx",
  "type PredictionApiResult =",
  "type EngineCard = {",
  "Predict API response type",
);

removeBefore(
  "src/components/mini-app-refresh.tsx",
  "  async function runPrediction() {",
  "  async function createCode() {",
  "Predict request handler",
);

removeBefore(
  "src/components/mini-app-refresh.tsx",
  '        {tab === "predict" && (',
  '        {tab === "engine" && (',
  "Predict page section",
);

patch("src/components/mini-app-refresh.tsx", [
  [
    `        <div className="grid grid-cols-5 gap-1">
          {(
            [
              { id: "build", label: "Build", icon: Sparkles },`,
    `        <div className="grid grid-cols-4 gap-1">
          {(
            [
              { id: "build", label: "Build", icon: Sparkles },`,
    "four-item bottom navigation",
  ],
  [
    '              { id: "predict", label: "Predict", icon: Sparkles },\n',
    "",
    "remove Predict menu item",
  ],
  [
    ': "Aggressive: 1.16–2.75 odds · model score 45+ · wider qualifying price range and higher variance."}',
    `: sport === "football"\n                          ? "Aggressive: 1.16–1.70 odds · model score 45+ · wider qualifying price range and higher variance."\n                          : "Aggressive: 1.16–2.75 odds · model score 45+ · wider qualifying price range and higher variance."}`,
    "sport-specific Aggressive copy",
  ],
]);
