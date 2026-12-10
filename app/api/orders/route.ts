import { createHmac } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { parseOrder, resolveRequestId, whatsappLink } from "@/lib/order";

export const runtime = "nodejs";
const maxBodyBytes = 8192;

function answer(body: Record<string, unknown>, status: number, headers?: Record<string, string>) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

async function readBody(request: Request) {
  if (Number(request.headers.get("content-length")) > maxBodyBytes || !request.body) throw new Error("Invalid length");
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let total = 0;
  let text = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return JSON.parse(text + decoder.decode()) as unknown;
      total += value.byteLength;
      if (total > maxBodyBytes) {
        await reader.cancel();
        throw new Error("Invalid length");
      }
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site" ||
    !request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return answer({ error: "invalid" }, 400);
  }

  let input: unknown;
  try { input = await readBody(request); } catch { return answer({ error: "invalid" }, 400); }
  const requestId = resolveRequestId(input, request.headers.get("idempotency-key"));
  const order = parseOrder(input);
  if (!requestId || !order) return answer({ error: "invalid" }, 400);

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const salt = process.env.ORDER_RATE_LIMIT_SECRET;
  if (!url || !key || !salt || salt.length < 32) return answer({ error: "unavailable" }, 503);

  const caller = process.env.VERCEL === "1"
    ? request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim()
    : undefined;
  const hash = (value: string) => createHmac("sha256", salt).update(value).digest("hex");
  try {
    const database = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await database.rpc("submit_order_request", {
      p_request_id: requestId,
      p_name: order.name,
      p_phone: order.phone,
      p_address: order.address,
      p_quantity: order.quantity,
      p_phone_bucket: hash("phone:" + order.phoneDigits),
      p_network_bucket: caller ? hash("network:" + caller) : null,
    });
    if (error) {
      console.error("Order storage failed", error.code);
      return answer({ error: "unavailable" }, 503);
    }
    if (data === "limited") return answer({ error: "limited" }, 429, { "Retry-After": "60" });
    if (data === "conflict") return answer({ error: "invalid" }, 400);
    if (typeof data !== "string" || !/^SABRA-[A-F0-9]{16}$/.test(data)) return answer({ error: "unavailable" }, 503);
    return answer({ id: data, reference: data, whatsappUrl: whatsappLink(process.env.SABRA_WHATSAPP_NUMBER, data) }, 201);
  } catch {
    return answer({ error: "unavailable" }, 503);
  }
}
