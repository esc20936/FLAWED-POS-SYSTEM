import { request as pwRequest, type FullConfig } from "@playwright/test";
import path from "node:path";
import fs from "node:fs/promises";
import Database from "better-sqlite3";

const BASE_URL = "http://localhost:3001";
const PASSWORD = "demo1234";

export default async function globalSetup(_config: FullConfig) {
  const authDir = path.join(__dirname, ".auth");
  await fs.mkdir(authDir, { recursive: true });

  const dbPath = path.join(process.cwd(), "pos.db");
  const db = new Database(dbPath, { readonly: true });
  const rows = db
    .prepare("SELECT id, email FROM users")
    .all() as Array<{ id: string; email: string }>;
  db.close();

  const ids: Record<string, string> = {};
  for (const r of rows) {
    if (r.email === "alice@demo.test") ids.aliceId = r.id;
    if (r.email === "bob@demo.test") ids.bobId = r.id;
  }
  if (!ids.aliceId || !ids.bobId) {
    throw new Error(
      `Seed users missing. Found: ${rows.map((r) => r.email).join(", ")}. Run \`pnpm seed\`.`,
    );
  }
  await fs.writeFile(
    path.join(authDir, "userIds.json"),
    JSON.stringify(ids, null, 2),
  );

  const sessions: Array<[string, string]> = [
    ["alice", "alice@demo.test"],
    ["bob", "bob@demo.test"],
  ];
  for (const [name, email] of sessions) {
    const ctx = await pwRequest.newContext({ baseURL: BASE_URL });
    const res = await ctx.post("/api/auth/login", {
      data: { email, password: PASSWORD },
    });
    if (!res.ok()) {
      throw new Error(
        `Login failed for ${email}: HTTP ${res.status()} ${await res.text()}`,
      );
    }
    await ctx.storageState({
      path: path.join(authDir, `${name}.json`),
    });
    await ctx.dispose();
  }
}
