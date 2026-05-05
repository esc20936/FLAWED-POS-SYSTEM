import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";
import { withMetrics } from "@/lib/metrics";

async function handler(request: Request) {
  const { email, password, display_name } = await request.json();

  if (!email || !password) {
    return NextResponse.json(
      { error: "email and password required" },
      { status: 400 },
    );
  }

  const db = getDb();
  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (existing) {
    return NextResponse.json(
      { error: "email already registered" },
      { status: 409 },
    );
  }

  const id = crypto.randomUUID();
  const password_hash = await bcrypt.hash(password, 10);
  db.prepare(
    "INSERT INTO users (id, email, password_hash, display_name) VALUES (?, ?, ?, ?)",
  ).run(id, email, password_hash, display_name || null);

  const session = await getSession();
  session.user = { id, email, display_name: display_name || null };
  await session.save();

  return NextResponse.json({ ok: true });
}

export const POST = withMetrics(handler, { route: "/api/auth/signup" });
