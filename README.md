# @zeromodern/eliza-plugin-0mod

[![npm](https://img.shields.io/npm/v/@zeromodern/eliza-plugin-0mod?style=flat-square)](https://www.npmjs.com/package/@zeromodern/eliza-plugin-0mod) [![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue?style=flat-square)](https://www.typescriptlang.org/) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)

[ElizaOS](https://github.com/elizaos/eliza) plugin delivering **institutional CEX-DEX crypto arbitrage and real-time execution telemetry** alongside modular edge developer tools as autonomous Eliza bot actions. Per-call micropayments are settled on Base USDC via HTTP 402.

## Wallet & Network Prerequisites

0mod gateway utilities use **x402 HTTP 402 micropayments** on Base EVM:
- **Network:** Base Mainnet (`eip155:8453`)
- **Asset:** USDC on Base
- **Environment Variable:** `PAYER_PRIVATE_KEY=0x...` (or `EVM_PRIVATE_KEY` / `X402_PRIVATE_KEY`)

When `PAYER_PRIVATE_KEY` is present in your bot's environment, actions transparently sign payment authorizations and execute with zero manual intervention.

## Requirements

- Node.js >= 18
- npm >= 9

## Install

```bash
npm install @zeromodern/eliza-plugin-0mod
```

## Setup & Usage

### 1. Register Plugin in Eliza Character Config

Add the plugin to your ElizaOS character JSON file:

```json
{
  "name": "MyAgent",
  "plugins": ["@zeromodern/eliza-plugin-0mod"]
}
```

### 2. Environment Configuration

Set your wallet private key in your `.env` file:

```env
PAYER_PRIVATE_KEY=0x_your_private_key_here
```

### 3. Programmatic Usage Example

```typescript
import { zeroModPlugin, domainCheckAction } from "@zeromodern/eliza-plugin-0mod";

// The plugin automatically handles x402 payment signing when PAYER_PRIVATE_KEY is set in process.env
const result = await domainCheckAction.handler(
  runtime,
  { content: { text: "check domain example.com" } },
  state,
  options,
  (response) => {
    console.log("Domain Check Output:", response.text);
  }
);
```

## Practical Real-World Example: Autonomous DeFi Swap Guard ($1k/mo Execution Feed Alternative)

DeFi agents executing swaps on Base (Aerodrome, Uniswap) are vulnerable to toxic price divergence and MEV sandwiching. Traditional institutional execution protection feeds cost $1,000+/month.

Using `@zeromodern/eliza-plugin-0mod`, an agent can inspect live CEX-DEX spread candles and dislocation ticks via dynamic HTTP 402 micropayments on Base (see [api.0mod.com](https://api.0mod.com) for live pricing) prior to execution, halting or adjusting limit orders if adverse spread conditions are active.

See [`examples/dislocation_swap_guard.ts`](./examples/dislocation_swap_guard.ts) for the full runnable script.


## Available Actions

> 💡 **Pricing**: For live per-call pricing and endpoint status across all actions, visit [api.0mod.com](https://api.0mod.com) or fetch `https://api.0mod.com/api/v1/discovery`.

### Institutional Crypto Telemetry & Execution Analytics
| Action Name | Description | Price | Input Payload Example |
| :--- | :--- | :--- | :--- |
| `CRYPTO_DISLOCATIONS` | Cross-venue market dislocation & spread arbitrage events | dynamic ($0.045) | `{ "text": "dislocations AERO/USD 2026-09-14" }` |
| `CRYPTO_EXECUTION_LATENCY` | Benchmark cross-venue execution speed, venue latencies, and fill rates | dynamic ($0.075) | `{ "text": "latency benchmarks 2026-09-14" }` |
| `CRYPTO_IMPACT_SIMULATION` | Pre-trade impact sim vs LIVE L2 book (VWAP, slippage, fill probability) | dynamic ($0.075) | `{ "text": "simulate buy $25000 impact on AERO/USD" }` |
| `CRYPTO_SPREAD_CANDLES` | Fetch cross-venue CEX-DEX spread candles (OHLC) | dynamic ($0.015) | `{ "text": "spread candles AERO/USD 2026-09-14" }` |
| `CRYPTO_COVERAGE` | Check active data coverage, supported pairs (13+ pairs), and date boundaries | Free | `{ "text": "coverage for AERO/USD" }` |

### Modular Edge Utilities & Developer Tools
| Action Name | Description | Price | Input Payload Example |
| :--- | :--- | :--- | :--- |
| `DEX_PRICE_SUMMARY` | Real-time DEX token price, volume, liquidity across chains | dynamic ($0.0015) | `{ "text": "USDC" }` |
| `STEALTH_DOM_FETCH` | Headless edge web page fetch (HTML or clean Markdown) | dynamic ($0.004) | `{ "text": "https://example.com" }` |
| `AIRGAP_PII_SCRUB` | Redact SSN, phone, email, ZIP via Workers AI | dynamic ($0.004) | `{ "text": "Call me at 555-0199" }` |
| `DOMAIN_CHECK` | Query global RDAP registry for domain availability & nameservers | dynamic ($0.008) | `{ "text": "example.com" }` |
| `IMAGE_OCR_SHRINK` | Vision OCR text and table extraction from images | dynamic ($0.008) | `{ "text": "https://..." }` |

> ℹ️ Prices are set dynamically by the gateway's HTTP 402 challenge. Every action above maps 1:1 to a live `/api/v1/*` route in the gateway discovery document. All prices are per HTTP 402 micropayment and are settled automatically when `PAYER_PRIVATE_KEY` is set.

### Usage Example: `CRYPTO_IMPACT_SIMULATION`

Pre-flight every swap: ask the gateway what a hypothetical order would actually do to the live L2 book *before* touching custody. `executable: false` (or a low `fill_ratio`) means the order would sweep too deep and should be resized.

```typescript
import { zeroModPlugin } from "@zeromodern/eliza-plugin-0mod";

const action = zeroModPlugin.actions.find(a => a.name === "CRYPTO_IMPACT_SIMULATION")!;

// "buy" + "$25000" are parsed into { side: "buy", size_usd: 25000 } by the action's handler.
await action.handler(
  {},
  { content: { text: "simulate buy $25000 impact on AERO/USD" } },
  undefined,
  undefined,
  (response: any) => {
    const sim = JSON.parse(response.text);
    console.log(`VWAP ${sim.expected_fill_price} · slippage ${sim.slippage_bps} bps · fill ratio ${sim.fill_ratio}`);
    if (!sim.executable || sim.fill_ratio < 0.9) {
      throw new Error(`Order too large: only ${sim.fillable_size_usd} USD fillable. Resize before executing.`);
    }
  }
);
```


## Ecosystem Packages

- 🤖 **MCP Server (Any AI Agent):** [`@zeromodern/mcp-server-0mod`](https://github.com/zeromodern/mcp-server-0mod)
- 🟣 **ElizaOS Plugin:** [`@zeromodern/eliza-plugin-0mod`](https://github.com/zeromodern/eliza-plugin-0mod)
- 🔵 **Coinbase AgentKit Provider:** [`@zeromodern/agentkit-provider-0mod`](https://github.com/zeromodern/agentkit-provider-0mod)
- ⚡️ **Live Gateway Service:** [api.0mod.com](https://api.0mod.com)

## Troubleshooting

- **Actions not loading:** Verify the plugin string matches exactly: `"@zeromodern/eliza-plugin-0mod"` in your character config.
- **Payment / Auth errors:** Ensure `PAYER_PRIVATE_KEY` is set with a valid Base EVM private key holding a USDC balance for x402 micropayments.

## Release Process

Releases are cut manually by the owner via a **GitHub Release**. Creating the
Release publishes to npm; the owner chooses the major/minor/patch bump. Pushing
to `master` does **not** publish or create tags.

1. `npm version major|minor|patch` (updates `package.json` / `package-lock.json`, creates the `vX.Y.Z` commit + tag).
2. `git push origin master --follow-tags`.
3. Create a GitHub Release on the matching `vX.Y.Z` tag.
4. [`.github/workflows/publish.yml`](./.github/workflows/publish.yml) verifies the tag matches `package.json` and runs `npm publish --access public --provenance` **exactly once**.

See [RELEASING.md](./RELEASING.md) for full details, including the required
`NPM_TOKEN` GitHub secret.

## License

MIT
