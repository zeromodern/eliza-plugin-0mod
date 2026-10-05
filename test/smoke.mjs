#!/usr/bin/env node
/**
 * Dependency-light smoke test for @zeromodern/eliza-plugin-0mod.
 *
 * Imports the BUILT entry (build/index.js) and asserts the plugin action
 * surface. The count must be 10 because every remaining action maps 1:1 to a
 * live `/api/v1/*` gateway route (see the discovery document). The 9 actions
 * that previously targeted non-existent routes were removed in the v2.0.1
 * cleanup; if this count changes, re-verify each action's endpoint against
 * https://api.0mod.com/api/v1/discovery before republishing.
 */
import assert from "node:assert";
import zeroModPlugin, { zeroModPlugin as named } from "../build/index.js";

assert.strictEqual(zeroModPlugin.actions.length, 10, `expected 10 eliza actions, got ${zeroModPlugin.actions.length}`);
assert.strictEqual(named.actions.length, 10, "named export mismatch");

const names = zeroModPlugin.actions.map((a) => a.name).sort();
const expected = [
  "AIRGAP_PII_SCRUB",
  "CRYPTO_COVERAGE",
  "CRYPTO_DISLOCATIONS",
  "CRYPTO_EXECUTION_LATENCY",
  "CRYPTO_IMPACT_SIMULATION",
  "CRYPTO_SPREAD_CANDLES",
  "DEX_PRICE_SUMMARY",
  "DOMAIN_CHECK",
  "IMAGE_OCR_SHRINK",
  "STEALTH_DOM_FETCH",
];
assert.deepStrictEqual(names, expected, "action surface diverged from the 10 live gateway routes");

console.log("smoke: eliza-plugin-0mod actions =", zeroModPlugin.actions.length);
console.log("smoke: action names =", names.join(", "));
console.log("SMOKE PASS: @zeromodern/eliza-plugin-0mod");
