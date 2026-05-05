import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";
import { withMetrics } from "@/lib/metrics";
import type { User } from "@/lib/types";

async function handler(request: Request) {
  const { email, password } = await request.json();

  if (!email || !password) {
    return NextResponse.json(
      { error: "email and password required" },
      { status: 400 },
    );
  }

  const db = getDb();
  const user = db
    .prepare("SELECT * FROM users WHERE email = ?")
    .get(email) as User | undefined;

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return NextResponse.json({ error: "invalid credentials" }, { status: 401 });
  }

  const session = await getSession();
  session.user = {
    id: user.id,
    email: user.email,
    display_name: user.display_name,
  };
  await session.save();

  return NextResponse.json({ ok: true });
}

export const POST = withMetrics(handler, { route: "/api/auth/login" });
