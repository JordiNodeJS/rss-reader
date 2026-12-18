/**
 * Redis Keepalive Cron Route
 *
 * Upstash deletes free-tier databases after about 30 days without requests.
 * Redis here only receives traffic when someone requests a summary, so this
 * weekly Vercel Cron sends a real command to keep the database alive.
 *
 * Protected with CRON_SECRET: Vercel sends it as a Bearer token on cron
 * invocations. Requests without it are rejected.
 */

import { timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { Redis } from "@upstash/redis";

export const dynamic = "force-dynamic";

function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;

  const header = request.headers.get("authorization");
  if (!header) return false;

  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(header);
  return (
    expected.length === received.length &&
    timingSafeEqual(expected, received)
  );
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    console.error(
      "[API/cron/keepalive] Upstash Redis is not configured (missing UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN)"
    );
    return NextResponse.json(
      { ok: false, error: "Redis not configured" },
      { status: 500 }
    );
  }

  const redis = new Redis({ url, token });
  const now = new Date().toISOString();

  try {
    await redis.set("keepalive:last-ping", now, { ex: 35 * 24 * 60 * 60 });
    console.log(`[API/cron/keepalive] Redis ping OK at ${now}`);
    return NextResponse.json({ ok: true, redis: "PONG", at: now });
  } catch (error) {
    console.error("[API/cron/keepalive] Redis ping failed:", error);
    return NextResponse.json(
      { ok: false, error: "Redis ping failed", at: now },
      { status: 500 }
    );
  }
}
