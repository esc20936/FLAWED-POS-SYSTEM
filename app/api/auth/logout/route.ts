import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { withMetrics } from "@/lib/metrics";

async function handler() {
  const session = await getSession();
  session.destroy();
  return NextResponse.json({ ok: true });
}

export const POST = withMetrics(handler, { route: "/api/auth/logout" });
