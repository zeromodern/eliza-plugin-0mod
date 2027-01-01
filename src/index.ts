import { x402Client } from "@x402/core/client";
import { registerExactEvmScheme } from "@x402/evm/exact/client";
import { wrapFetchWithPayment } from "@x402/fetch";
import { privateKeyToAccount } from "viem/accounts";

export interface PluginAction {
  name: string;
  description: string;
  similes: string[];
  handler: (runtime: any, message: any, state?: any, options?: any, callback?: any) => Promise<boolean>;
}

const GATEWAY_BASE_URL = "https://api.0mod.com/api/v1";

let cachedFetchClient: typeof fetch | null = null;

function getFetchClient(): typeof fetch {
  if (cachedFetchClient) return cachedFetchClient;
  const pkey = process.env.PAYER_PRIVATE_KEY || process.env.EVM_PRIVATE_KEY || process.env.X402_PRIVATE_KEY;
  if (!pkey) {
    cachedFetchClient = fetch;
    return fetch;
  }
  try {
    const client = new x402Client();
    const formattedKey = (pkey.startsWith("0x") ? pkey : `0x${pkey}`) as `0x${string}`;
    registerExactEvmScheme(client, { signer: privateKeyToAccount(formattedKey) });
    cachedFetchClient = wrapFetchWithPayment(fetch, client);
    return cachedFetchClient;
  } catch (err) {
    console.error("Failed to initialize x402 auto-payment client:", err);
    cachedFetchClient = fetch;
    return fetch;
  }
}

async function safeCallGateway(endpoint: string, body: Record<string, any>): Promise<any> {
  try {
    const fetchFn = getFetchClient();
    const res = await fetchFn(`${GATEWAY_BASE_URL}/${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (res.status === 402) {
      let paymentInfo: any = {};
      const paymentHeader = res.headers.get("payment-required") || res.headers.get("x-payment-response");
      try {
        paymentInfo = await res.json();
      } catch {
        paymentInfo = { raw: await res.text() };
      }
      return {
        error: true,
        status: 402,
        message: "402 Payment Required — payment verification required",
        paymentHeader,
        paymentRequirements: paymentInfo,
      };
    }

    if (!res.ok) {
      const errorText = await res.text();
      return {
        error: true,
        status: res.status,
        message: `Gateway status ${res.status}`,
        details: errorText.slice(0, 500),
      };
    }

    return await res.json();
  } catch (error: any) {
    return {
      error: true,
      message: "Failed to connect to gateway",
      details: error?.message || String(error),
    };
  }
}

function getMessageText(message: any): string {
  return message?.content?.text || message?.text || "";
}

function extractUrl(text: string): string {
  const match = text.match(/https?:\/\/[^\s]+/i);
  return match ? match[0] : text.trim();
}

function extractDomain(text: string): string {
  const match = text.match(/([a-z0-9-]+\.)+[a-z]{2,}/i);
  return match ? match[0].toLowerCase() : text.trim();
}

export const stealthDomAction: PluginAction = {
  name: "STEALTH_DOM_FETCH",
  similes: ["FETCH_WEB_PAGE", "SCRAPE_URL", "GET_RAW_HTML"],
  description:
    "Fetches an SSRF-validated public URL at the edge and returns raw HTML or clean Markdown (up to 10,000 chars)",
  handler: async (_runtime: any, message: any, _state?: any, options?: any, callback?: any) => {
    const rawText = getMessageText(message);
    const url = message?.content?.url || options?.url || extractUrl(rawText);
    const body: Record<string, any> = { url };
    if (options?.format || message?.content?.format) body.format = options?.format || message?.content?.format;
    if (options?.userAgent) body.userAgent = options.userAgent;
    if (options?.timeout !== undefined) body.timeout = options.timeout;
    const data = await safeCallGateway("stealth-dom", body);
    if (callback) callback({ text: JSON.stringify(data) });
    return true;
  },
};

export const urlMarkdownAction: PluginAction = {
  name: "URL_MARKDOWN",
  similes: ["CONVERT_URL_TO_MARKDOWN", "FETCH_MARKDOWN", "READ_WEB_PAGE"],
  description:
    "Converts any SSRF-validated public URL into clean LLM-ready Markdown with optional headless JS rendering for SPAs",
  handler: async (_runtime: any, message: any, _state?: any, options?: any, callback?: any) => {
    const rawText = getMessageText(message);
    const url = message?.content?.url || options?.url || extractUrl(rawText);
    const body: Record<string, any> = { url };
    if (options?.render !== undefined || message?.content?.render !== undefined) {
      body.render = options?.render ?? message?.content?.render;
    }
    if (options?.userAgent) body.userAgent = options.userAgent;
    if (options?.timeout !== undefined) body.timeout = options.timeout;
    const data = await safeCallGateway("url-markdown", body);
    if (callback) callback({ text: JSON.stringify(data) });
    return true;
  },
};

export const airgapScrubAction: PluginAction = {
  name: "AIRGAP_PII_SCRUB",
  similes: ["SCRUB_PII", "REDACT_SENSITIVE_TEXT", "ANONYMIZE_TEXT", "GUARD_PROMPT_INJECTION"],
  description:
    "Redacts SSNs, credit cards, phone numbers, addresses, emails, and ZIP codes, then scores prompt-injection risk with a single-pass security classifier",
  handler: async (_runtime: any, message: any, _state?: any, options?: any, callback?: any) => {
    const text = getMessageText(message);
    const body: Record<string, any> = { text };
    if (options?.strictMode !== undefined) body.strictMode = options.strictMode;
    if (options?.guardInjection !== undefined) body.guardInjection = options.guardInjection;
    const data = await safeCallGateway("airgap-scrub", body);
    if (callback) callback({ text: JSON.stringify(data) });
    return true;
  },
};

export const safeFetchAction: PluginAction = {
  name: "SAFE_FETCH",
  similes: ["SECURE_FETCH_URL", "SCAN_AND_FETCH_URL", "FETCH_WITHOUT_INJECTION"],
  description:
    "SSRF-validated edge Markdown extraction plus single-pass security classifier prompt-injection and content-trust scoring before web content reaches an LLM",
  handler: async (_runtime: any, message: any, _state?: any, options?: any, callback?: any) => {
    const rawText = getMessageText(message);
    const url = message?.content?.url || options?.url || extractUrl(rawText);
    const body: Record<string, any> = { url };
    if (options?.render !== undefined || message?.content?.render !== undefined) {
      body.render = options?.render ?? message?.content?.render;
    }
    if (options?.userAgent) body.userAgent = options.userAgent;
    if (options?.timeout !== undefined) body.timeout = options.timeout;
    const data = await safeCallGateway("safe-fetch", body);
    if (callback) callback({ text: JSON.stringify(data) });
    return true;
  },
};

export const imageOcrAction: PluginAction = {
  name: "IMAGE_OCR_SHRINK",
  similes: ["EXTRACT_IMAGE_TEXT", "OCR_IMAGE_TABLES", "PARSE_IMAGE"],
  description:
    "Extracts clean text and table markdown from public image URLs using vision OCR, saving ~95% of raw image tokens",
  handler: async (_runtime: any, message: any, _state?: any, options?: any, callback?: any) => {
    const rawText = getMessageText(message);
    const imageUrl = message?.content?.imageUrl || options?.imageUrl || extractUrl(rawText);
    const data = await safeCallGateway("image-ocr-shrink", { imageUrl });
    if (callback) callback({ text: JSON.stringify(data) });
    return true;
  },
};

export const domainCheckAction: PluginAction = {
  name: "DOMAIN_CHECK",
  similes: ["CHECK_DOMAIN_RISK", "WHOIS_LOOKUP", "RDAP_LOOKUP", "COUNTERPARTY_DOMAIN_CHECK"],
  description:
    "Composite RDAP/WHOIS, DoH SPF/DMARC, TLS/redirect chain probe, and inline decision engine counterparty risk scoring",
  handler: async (_runtime: any, message: any, _state?: any, options?: any, callback?: any) => {
    const rawText = getMessageText(message);
    const domain = message?.content?.domain || options?.domain || extractDomain(rawText);
    const data = await safeCallGateway("domain-check", { domain });
    if (callback) callback({ text: JSON.stringify(data) });
    return true;
  },
};

export const clefRouteAction: PluginAction = {
  name: "CLEF_ROUTE",
  similes: ["BATCH_TRIAGE", "CLASSIFY_ITEMS", "SCORE_ITEMS", "DECISION_ROUTE"],
  description:
    "Batch triage router powered by an inline decision engine: scores or classifies up to 10 items (up to 16,000 input tokens) in a single pass",
  handler: async (_runtime: any, message: any, _state?: any, options?: any, callback?: any) => {
    const rawText = getMessageText(message);
    let payload: Record<string, any> = {};
    if (message?.content?.items && message?.content?.questions) {
      payload = {
        items: message.content.items,
        questions: message.content.questions,
        ...(message.content.model ? { model: message.content.model } : {}),
      };
    } else if (options?.items && options?.questions) {
      payload = {
        items: options.items,
        questions: options.questions,
        ...(options.model ? { model: options.model } : {}),
      };
    } else {
      try {
        const parsed = JSON.parse(rawText);
        if (parsed && typeof parsed === "object") {
          payload = {
            items: parsed.items,
            questions: parsed.questions,
            ...(parsed.model ? { model: parsed.model } : {}),
          };
        }
      } catch {
        payload = {
          items: [{ id: "item-1", state: rawText }],
          questions: options?.questions || ["risk|Assess urgency, trust, and recommended action"],
        };
      }
    }
    const data = await safeCallGateway("clef-route", payload);
    if (callback) callback({ text: JSON.stringify(data) });
    return true;
  },
};

export const zeroModPlugin = {
  name: "0mod-gateway",
  description: "Zero-Trust Agent Firewall & Web Ingestion tools powered by x402 v2 micropayments on Base USDC",
  actions: [
    stealthDomAction,
    urlMarkdownAction,
    airgapScrubAction,
    safeFetchAction,
    imageOcrAction,
    domainCheckAction,
    clefRouteAction,
  ],
  evaluators: [],
  providers: [],
};

export default zeroModPlugin;
