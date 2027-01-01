#!/usr/bin/env node
/**
 * Dependency-light smoke test for @zeromodern/eliza-plugin-0mod v3.0.0.
 *
 * Imports the BUILT entry (build/index.js) and asserts the plugin action
 * surface matches the 7 live x402-api v2 `/api/v1/*` gateway routes.
 */
import assert from "node:assert";
import zeroModPlugin, { zeroModPlugin as named } from "../build/index.js";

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

console.log("smoke: eliza-plugin-0mod actions =", zeroModPlugin.actions.length);
console.log("smoke: action names =", names.join(", "));
console.log("SMOKE PASS: @zeromodern/eliza-plugin-0mod");
