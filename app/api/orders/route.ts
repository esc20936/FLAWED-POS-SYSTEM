import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";
import { calcSubtotal, calcTax, calcTotal } from "@/lib/totals";
import { withMetrics } from "@/lib/metrics";

type IncomingItem = {
  sku: string;
  name: string;
  qty: number;
  unit_price_cents: number;
};

async function handler(request: Request) {
  const session = await getSession();
  if (!session.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;

  const body = await request.json();
  const customer_name: string = body.customer_name;
  const notes: string = body.notes || "";
  const items: IncomingItem[] = Array.isArray(body.items) ? body.items : [];

  if (!customer_name || items.length === 0) {
    return NextResponse.json(
      { error: "customer_name and at least one item required" },
      { status: 400 },
    );
  }

  const subtotal = calcSubtotal(items);
  const tax = calcTax(subtotal);
  const total = calcTotal(subtotal, tax);

  const db = getDb();
  const orderId = crypto.randomUUID();

  const tx = db.transaction(() => {
    db.prepare(
      "INSERT INTO orders (id, user_id, customer_name, notes, status, subtotal_cents, tax_cents, total_cents) VALUES (?, ?, ?, ?, 'paid', ?, ?, ?)",
    ).run(orderId, userId, customer_name, notes, subtotal, tax, total);
    const insertItem = db.prepare(
      "INSERT INTO order_items (id, order_id, sku, name, qty, unit_price_cents) VALUES (?, ?, ?, ?, ?, ?)",
    );
    for (const it of items) {
      insertItem.run(
        crypto.randomUUID(),
        orderId,
        it.sku,
        it.name,
        it.qty,
        it.unit_price_cents,
      );
    }
  });
  tx();

  return NextResponse.json({ ok: true, id: orderId });
}

export const POST = withMetrics(handler, { route: "/api/orders" });
