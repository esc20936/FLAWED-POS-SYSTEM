import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";
import { withMetrics } from "@/lib/metrics";

async function handler(request: Request) {
  const session = await getSession();
  if (!session.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || "";
  const userId = session.user.id;
  const pattern = `%${q}%`;

  // FLAW #2 fixed: use parameter binding (no string interpolation of user input)
  // and scope results to the authenticated user's own orders.
  const sql = `
    SELECT id, user_id, customer_name, notes, total_cents, created_at
    FROM orders
    WHERE (customer_name LIKE ? OR notes LIKE ?)
      AND user_id = ?
    ORDER BY created_at DESC
    LIMIT 200
  `;

  try {
    const db = getDb();
    const results = db.prepare(sql).all(pattern, pattern, userId);
    return NextResponse.json({ results });
  } catch (e) {
    return NextResponse.json(
      { error: "Search failed" },
      { status: 500 },
    );
  }
}

export const GET = withMetrics(handler, { route: "/api/orders/search" });
