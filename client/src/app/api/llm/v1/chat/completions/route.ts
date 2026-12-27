import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Simple per-IP sliding-window rate limiter (30 requests per 10 minutes)
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 30;
const MAX_BODY_BYTES = 180_000;
const MAX_COMPLETION_TOKENS = 1536;

const ipBuckets = new Map<string, number[]>();

function getCorsHeaders(request: NextRequest): Record<string, string> {
  const origin = request.headers.get("origin");
  return {
    "Access-Control-Allow-Origin": origin || "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  };
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const timestamps = (ipBuckets.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    ipBuckets.set(ip, timestamps);
    return false;
  }
  timestamps.push(now);
  ipBuckets.set(ip, timestamps);
  // Prevent unbounded memory growth
  if (ipBuckets.size > 500) {
    const oldestKey = ipBuckets.keys().next().value;
    if (oldestKey) ipBuckets.delete(oldestKey);
  }
  return true;
}

interface UpstreamConfig {
  url: string;
  apiKey: string;
  model: string;
  extraHeaders?: Record<string, string>;
}

function resolveUpstream(): UpstreamConfig | null {
  if (process.env.OTARI_API_KEY) {
    const base = (process.env.OTARI_BASE_URL || "https://api.otari.ai/api/v1").replace(/\/+$/, "");
    return {
      url: `${base}/chat/completions`,
      apiKey: process.env.OTARI_API_KEY,
      model: process.env.OTARI_MODEL || "alibaba/qwen3.8-flash",
    };
  }
  if (process.env.GROQ_API_KEY) {
    return {
      url: "https://api.groq.com/openai/v1/chat/completions",
      apiKey: process.env.GROQ_API_KEY,
      model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
    };
  }
  if (process.env.OPENROUTER_API_KEY) {
    return {
      url: "https://openrouter.ai/api/v1/chat/completions",
      apiKey: process.env.OPENROUTER_API_KEY,
      model: process.env.OPENROUTER_MODEL || "qwen/qwen3-32b",
      extraHeaders: {
        "HTTP-Referer": "https://agent.repomap.armanx.online",
        "X-Title": "RepoMap Agent",
      },
    };
  }
  if (process.env.OPENAI_API_KEY) {
    return {
      url: "https://api.openai.com/v1/chat/completions",
      apiKey: process.env.OPENAI_API_KEY,
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
    };
  }
  return null;
}

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders(request) });
}

export async function POST(request: NextRequest) {
  const cors = getCorsHeaders(request);

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";

  if (!checkRateLimit(ip)) {
    return new NextResponse(
      "Today's free allowance on this site is temporarily rate-limited. Add your own key in AI model settings to keep chatting immediately.",
      { status: 429, headers: { ...cors, "Content-Type": "text/plain; charset=utf-8" } }
    );
  }

  const upstream = resolveUpstream();
  if (!upstream) {
    return new NextResponse(
      "Default site inference is not configured on this server. Add your own API key (Otari, OpenRouter, Groq, or OpenAI) in AI model settings.",
      { status: 503, headers: { ...cors, "Content-Type": "text/plain; charset=utf-8" } }
    );
  }

  const rawBody = await request.text();
  if (rawBody.length > MAX_BODY_BYTES) {
    return new NextResponse("Request payload too large.", {
      status: 413,
      headers: { ...cors, "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return new NextResponse("Invalid JSON body.", {
      status: 400,
      headers: { ...cors, "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  // Never forward any browser Authorization header; always use the server's configured key
  // and enforce model allowlisting + max_tokens cap.
  const forwardedBody: Record<string, unknown> = {
    messages: body.messages,
    model: upstream.model,
    stream: Boolean(body.stream),
    max_tokens: Math.min(Number(body.max_tokens) || MAX_COMPLETION_TOKENS, MAX_COMPLETION_TOKENS),
  };

  if (Array.isArray(body.tools) && body.tools.length > 0) {
    forwardedBody.tools = body.tools;
    if (body.tool_choice !== undefined) {
      forwardedBody.tool_choice = body.tool_choice;
    }
  }
  if (typeof body.temperature === "number") {
    forwardedBody.temperature = Math.min(Math.max(body.temperature, 0), 1.2);
  }

  try {
    const upstreamRes = await fetch(upstream.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${upstream.apiKey}`,
        ...(upstream.extraHeaders || {}),
      },
      body: JSON.stringify(forwardedBody),
    });

    const contentType = upstreamRes.headers.get("content-type") || "application/json";
    return new NextResponse(upstreamRes.body, {
      status: upstreamRes.status,
      headers: {
        ...cors,
        "Content-Type": contentType,
        "Cache-Control": "no-cache, no-transform",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upstream inference error";
    return new NextResponse(`Site inference router error: ${message}`, {
      status: 502,
      headers: { ...cors, "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
