/**
 * Zero-Trust Agent Firewall & Web Ingestion Pipeline for elizaOS
 *
 * Demonstrates chaining @zeromodern/eliza-plugin-0mod v3.0.1 actions before
 * untrusted external web content or user text reaches your agent's LLM:
 *   1. DOMAIN_CHECK     — verify counterparty domain risk
 *   2. SAFE_FETCH       — SSRF-validated Markdown + prompt-injection scoring
 *   3. AIRGAP_PII_SCRUB — redact PII/PCI + single-pass security classifier
 *   4. CLEF_ROUTE       — batch triage up to 10 items with an inline decision engine
 *
 * Pricing is dynamic — inspect live HTTP 402 PAYMENT-REQUIRED headers or
 * https://api.0mod.com/api/v1/discovery for current amounts.
 *
 * Prerequisites:
 *   npm install @zeromodern/eliza-plugin-0mod viem
 *   export PAYER_PRIVATE_KEY="0x..." # Base wallet holding USDC
 */

import {
  domainCheckAction,
  safeFetchAction,
  airgapScrubAction,
  clefRouteAction,
} from "@zeromodern/eliza-plugin-0mod";

function unwrapResponse(response: any): any {
  return response?.text ? JSON.parse(response.text) : response;
}

export async function ingestUntrustedUrl(targetUrl: string): Promise<{
  allowed: boolean;
  reason: string;
  markdown?: string;
}> {
  const domain = new URL(targetUrl).hostname;
  const mockRuntime = {};

  // 1. Check domain reputation and email/TLS posture
  let domainResult: any = null;
  await domainCheckAction.handler(
    mockRuntime,
    { content: { text: `check domain ${domain}`, domain } },
    undefined,
    undefined,
    (res: any) => {
      domainResult = unwrapResponse(res);
    }
  );
  if (domainResult?.error) {
    return { allowed: false, reason: `Domain check failed: ${domainResult.message}` };
  }

  // 2. Fetch page as clean Markdown and score indirect prompt-injection risk
  let fetchResult: any = null;
  await safeFetchAction.handler(
    mockRuntime,
    { content: { text: targetUrl, url: targetUrl } },
    undefined,
    undefined,
    (res: any) => {
      fetchResult = unwrapResponse(res);
    }
  );
  if (fetchResult?.error) {
    return { allowed: false, reason: `Safe fetch failed: ${fetchResult.message}` };
  }
  if (fetchResult?.recommended_action && fetchResult.recommended_action !== "allow") {
    return {
      allowed: false,
      reason: `Blocked by prompt-injection firewall (${fetchResult.attack_vector || "risk"})`,
    };
  }

  // 3. Redact PII/PCI before forwarding text to the LLM
  let scrubResult: any = null;
  await airgapScrubAction.handler(
    mockRuntime,
    { content: { text: fetchResult.markdown || "" } },
    undefined,
    undefined,
    (res: any) => {
      scrubResult = unwrapResponse(res);
    }
  );
  if (scrubResult?.error) {
    return { allowed: false, reason: `PII scrub failed: ${scrubResult.message}` };
  }

  // 4. Optional batch triage with the inline decision engine
  let routeResult: any = null;
  await clefRouteAction.handler(
    mockRuntime,
    {
      content: {
        items: [{ id: "doc-1", state: scrubResult.scrubbed || "" }],
        questions: ["priority|Classify urgency as low, medium, or high"],
      },
    },
    undefined,
    undefined,
    (res: any) => {
      routeResult = unwrapResponse(res);
    }
  );
  if (routeResult?.error) {
    return { allowed: false, reason: `Triage routing failed: ${routeResult.message}` };
  }

  return {
    allowed: true,
    reason: "Passed domain check, prompt-injection scan, PII scrub, and triage routing.",
    markdown: scrubResult.scrubbed,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  ingestUntrustedUrl("https://example.com")
    .then((result) => console.log("Pipeline result:", result))
    .catch(console.error);
}
