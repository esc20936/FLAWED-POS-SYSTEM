import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || "";

  // FLAW #2 (SQL injection): user input concatenated into raw SQL.
  // No parameter binding; no user_id filter, so any successful injection
  // returns rows from every user in the system.
  const sql = `
    SELECT id, user_id, customer_name, notes, total_cents, created_at
    FROM orders
    WHERE customer_name LIKE '%${q}%' OR notes LIKE '%${q}%'
    ORDER BY created_at DESC
    LIMIT 200
  `;

  try {
    const db = getDb();
    const results = db.prepare(sql).all();
    return NextResponse.json({ results, query: sql });
  } catch (e) {
    return NextResponse.json(
      { error: (e as Error).message, query: sql },
      { status: 500 },
    );
  }
}
