# @zeromodern/eliza-plugin-0mod

[![npm](https://img.shields.io/npm/v/@zeromodern/eliza-plugin-0mod?style=flat-square)](https://www.npmjs.com/package/@zeromodern/eliza-plugin-0mod) [![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue?style=flat-square)](https://www.typescriptlang.org/) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)

**Zero-Trust Agent Firewall & Web Ingestion for [elizaOS](https://github.com/elizaos/eliza).**

Equip any autonomous Eliza agent with 7 battle-tested security, sanitization, and web-ingestion actions backed by [0mod](https://0mod.com) x402-api v2 — no API keys, no subscriptions, pay-per-call in USDC on Base (`eip155:8453`) via HTTP 402.

## Why @zeromodern/eliza-plugin-0mod?

- **Zero-trust before the LLM:** Defend against indirect prompt injection, PII/PCI leakage, and SSRF before untrusted web content ever hits your context window.
- **Token-efficient ingestion:** Convert noisy HTML, JS-heavy SPAs, and images into compact, LLM-ready Markdown (saving up to ~95% of raw image tokens).
- **Single-pass security classifier & inline decision engine:** Score injection risk, content trust, counterparty domains, and batch triage up to 10 items in one pass.
- **Zero-friction x402 v2 billing:** Automatic HTTP 402 micropayment signing when `PAYER_PRIVATE_KEY` is configured — no dashboards or static secrets to rotate.

## Pricing (x402-api v2 on Base USDC)

> Prices are served dynamically at runtime via HTTP 402 `PAYMENT-REQUIRED` headers and the live discovery document at [`https://api.0mod.com/api/v1/discovery`](https://api.0mod.com/api/v1/discovery). No prices are hardcoded in this package.

| Action | Endpoint | Pricing | Description |
| :--- | :--- | :--- | :--- |
| `STEALTH_DOM_FETCH` | `POST /api/v1/stealth-dom` | Dynamic (HTTP 402 `PAYMENT-REQUIRED` / [discovery](https://api.0mod.com/api/v1/discovery)) | SSRF-validated edge fetch returning raw HTML or clean Markdown (up to 10,000 chars) |
| `URL_MARKDOWN` | `POST /api/v1/url-markdown` | Dynamic (HTTP 402 `PAYMENT-REQUIRED` / [discovery](https://api.0mod.com/api/v1/discovery)) | Hybrid edge fetch + optional headless JS rendering to clean LLM-ready Markdown |
| `AIRGAP_PII_SCRUB` | `POST /api/v1/airgap-scrub` | Dynamic (HTTP 402 `PAYMENT-REQUIRED` / [discovery](https://api.0mod.com/api/v1/discovery)) | PII/PCI redaction (SSN, cards, phone, email, ZIP) + single-pass security classifier injection guard |
| `SAFE_FETCH` | `POST /api/v1/safe-fetch` | Dynamic (HTTP 402 `PAYMENT-REQUIRED` / [discovery](https://api.0mod.com/api/v1/discovery)) | SSRF-validated Markdown extraction + single-pass security classifier prompt-injection & trust scoring |
| `IMAGE_OCR_SHRINK` | `POST /api/v1/image-ocr-shrink` | Dynamic (HTTP 402 `PAYMENT-REQUIRED` / [discovery](https://api.0mod.com/api/v1/discovery)) | Vision OCR-to-Markdown from public image URLs (~95% token savings) |
| `DOMAIN_CHECK` | `POST /api/v1/domain-check` | Dynamic (HTTP 402 `PAYMENT-REQUIRED` / [discovery](https://api.0mod.com/api/v1/discovery)) | Composite RDAP/WHOIS, DoH SPF/DMARC, TLS/redirect probe, and inline decision engine risk scoring |
| `CLEF_ROUTE` | `POST /api/v1/clef-route` | Dynamic (HTTP 402 `PAYMENT-REQUIRED` / [discovery](https://api.0mod.com/api/v1/discovery)) | Batch triage router powered by an inline decision engine (1–10 items, up to 16,000 input tokens) |

## Requirements

- Node.js >= 18
- A Base Mainnet (`eip155:8453`) wallet funded with USDC for x402 micropayments

## Install

```bash
npm install @zeromodern/eliza-plugin-0mod
```

## Copy-Paste Setup

### 1. Register in your elizaOS character config

```json
{
  "name": "FirewallAgent",
  "plugins": ["@zeromodern/eliza-plugin-0mod"]
}
```

### 2. Set your payer key in `.env`

```env
PAYER_PRIVATE_KEY=0x_your_base_wallet_private_key
```

(`EVM_PRIVATE_KEY` and `X402_PRIVATE_KEY` are also supported.)

### 3. Call an action programmatically

```typescript
import { safeFetchAction, airgapScrubAction } from "@zeromodern/eliza-plugin-0mod";

// Fetch & score a URL for prompt injection before passing it to your LLM
await safeFetchAction.handler(
  {},
  { content: { text: "https://example.com" } },
  undefined,
  undefined,
  (response) => {
    const page = JSON.parse(response.text);
    if (page.recommended_action !== "allow") {
      throw new Error(`Blocked untrusted page: ${page.attack_vector}`);
    }
    console.log("Safe Markdown:", page.markdown);
  }
);

// Redact sensitive fields and guard against prompt injection
await airgapScrubAction.handler(
  {},
  { content: { text: "Call me at 555-0199 or email user@example.com" } },
  undefined,
  undefined,
  (response) => {
    console.log("Scrubbed:", JSON.parse(response.text).scrubbed);
  }
);
```

### Full Pipeline Example

See [`examples/safe_ingestion_pipeline.ts`](./examples/safe_ingestion_pipeline.ts) for an end-to-end Zero-Trust ingestion pipeline chaining `DOMAIN_CHECK`, `SAFE_FETCH`, `AIRGAP_PII_SCRUB`, and `CLEF_ROUTE`.

## Upgrading from v2.x

v3.0.0 removes all retired legacy actions to align strictly with the 7 live x402-api v2 SKUs. Use `SAFE_FETCH`, `URL_MARKDOWN`, `STEALTH_DOM_FETCH`, `AIRGAP_PII_SCRUB`, `IMAGE_OCR_SHRINK`, `DOMAIN_CHECK`, and `CLEF_ROUTE`.

## Build More with 0mod

Need direct HTTP access, enterprise rate limits, custom security policies, or multi-agent billing across your stack?

- **Live Gateway & Discovery:** [https://api.0mod.com](https://api.0mod.com)
- **Platform, Docs & Plans:** [https://0mod.com](https://0mod.com)
- **MCP Server:** [`@zeromodern/mcp-server-0mod`](https://github.com/zeromodern/mcp-server-0mod)
- **Coinbase AgentKit Provider:** [`@zeromodern/agentkit-provider-0mod`](https://github.com/zeromodern/agentkit-provider-0mod)

## License

MIT
