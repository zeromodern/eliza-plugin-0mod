#!/usr/bin/env node
/**
 * Dependency-light smoke test for @zeromodern/eliza-plugin-0mod v3.0.1.
 *
 * Imports the BUILT entry (build/index.js) and asserts the plugin action
 * surface matches the 7 live x402-api v2 `/api/v1/*` gateway routes.
 */
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zeroModPlugin, { zeroModPlugin as named } from "../build/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

assert.strictEqual(zeroModPlugin.actions.length, 7, `expected 7 eliza actions, got ${zeroModPlugin.actions.length}`);
assert.strictEqual(named.actions.length, 7, "named export mismatch");

const names = zeroModPlugin.actions.map((a) => a.name).sort();
const expected = [
  "AIRGAP_PII_SCRUB",
  "CLEF_ROUTE",
  "DOMAIN_CHECK",
  "IMAGE_OCR_SHRINK",
  "SAFE_FETCH",
  "STEALTH_DOM_FETCH",
  "URL_MARKDOWN",
];
assert.deepStrictEqual(names, expected, "action surface diverged from the 7 live x402-api v2 gateway routes");

for (const action of zeroModPlugin.actions) {
  assert.strictEqual(typeof action.handler, "function", `${action.name} missing handler`);
  assert.ok(action.description.length > 10, `${action.name} missing description`);
  assert.ok(Array.isArray(action.similes) && action.similes.length > 0, `${action.name} missing similes`);
  assert.ok(!/cloudflare clef|@cf\/cloudflare\/clef|workers ai/i.test(action.description), `${action.name} contains restricted copy`);
}

// Assert zero hardcoded $0.0xx price literals across package files
const pricePattern = /\$0\.0\d+/;
const filesToCheck = [
  "README.md",
  "src/index.ts",
  "examples/safe_ingestion_pipeline.ts",
  "package.json",
  "CHANGELOG.md",
];
for (const relPath of filesToCheck) {
  const fullPath = path.join(repoRoot, relPath);
  const content = fs.readFileSync(fullPath, "utf8");
  assert.ok(!pricePattern.test(content), `${relPath} contains a hardcoded price literal`);
}

console.log("smoke: eliza-plugin-0mod actions =", zeroModPlugin.actions.length);
console.log("smoke: action names =", names.join(", "));
console.log("SMOKE PASS: @zeromodern/eliza-plugin-0mod");
