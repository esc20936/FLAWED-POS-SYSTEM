import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { getDb } from "../lib/db";

const RESET = process.argv.includes("--reset");
const PASSWORD = "demo1234";

const USERS = [
  { email: "alice@demo.test", display_name: "Alice", orders: 600 },
  { email: "bob@demo.test", display_name: "Bob", orders: 500 },
  { email: "carol@demo.test", display_name: "Carol", orders: 400 },
];

const PRODUCTS = [
  { sku: "ESP-001", name: "Espresso", price_cents: 350 },
  { sku: "CAP-001", name: "Cappuccino", price_cents: 450 },
  { sku: "LAT-001", name: "Latte", price_cents: 500 },
  { sku: "AMR-001", name: "Americano", price_cents: 400 },
  { sku: "MAC-001", name: "Macchiato", price_cents: 425 },
  { sku: "MOC-001", name: "Mocha", price_cents: 525 },
  { sku: "FLT-001", name: "Flat White", price_cents: 475 },
  { sku: "CRO-001", name: "Croissant", price_cents: 350 },
  { sku: "MUF-001", name: "Blueberry Muffin", price_cents: 300 },
  { sku: "BAG-001", name: "Bagel", price_cents: 275 },
  { sku: "SAN-001", name: "Turkey Sandwich", price_cents: 850 },
  { sku: "SAN-002", name: "Veggie Wrap", price_cents: 750 },
  { sku: "SAL-001", name: "Caesar Salad", price_cents: 950 },
  { sku: "SAL-002", name: "Greek Salad", price_cents: 925 },
  { sku: "JCE-001", name: "Orange Juice", price_cents: 425 },
  { sku: "TEA-001", name: "Earl Grey", price_cents: 325 },
  { sku: "TEA-002", name: "Green Tea", price_cents: 325 },
  { sku: "WTR-001", name: "Sparkling Water", price_cents: 250 },
  { sku: "CHC-001", name: "Hot Chocolate", price_cents: 425 },
  { sku: "CKE-001", name: "Cheesecake Slice", price_cents: 575 },
];

const CUSTOMER_NAMES = [
  "John Smith", "Jane Doe", "Mark Johnson", "Emily Davis", "Robert Brown",
  "Sarah Wilson", "Michael Garcia", "Lisa Martinez", "David Anderson", "Karen Thomas",
  "Chris Taylor", "Laura Moore", "James Jackson", "Megan White", "Brian Harris",
  "Anna Martin", "Kevin Thompson", "Hannah Lee", "Steven Walker", "Rachel Hall",
  "Paul Allen", "Nicole Young", "Daniel King", "Olivia Wright", "Andrew Scott",
  "Sophia Green", "Ryan Baker", "Mia Adams", "Eric Nelson", "Chloe Carter",
  "Justin Hill", "Grace Mitchell", "Tyler Perez", "Avery Roberts", "Jacob Turner",
  "Samantha Phillips", "Nathan Campbell", "Ella Parker", "Jonathan Evans", "Madison Edwards",
  "Adam Collins", "Layla Stewart", "Patrick Sanchez", "Aria Morris", "Sean Rogers",
  "Zoe Reed", "Logan Cook", "Lily Bailey", "Cameron Rivera", "Nora Cooper",
];

const SPICY_NOTES = [
  "VIP customer - card ending 4242",
  "Corporate account - net 30 invoice",
  "Allergic to nuts - ALWAYS confirm",
  "Repeat customer - employee discount applied",
  "Loyalty card #88421 - 15% off",
  "Phone order, picked up curbside",
  "Catering order - delivered to office",
  "Refund pending on previous transaction",
  "Birthday discount applied",
  "Gift card balance: $42.18",
];

function randomChoice<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

async function main() {
  const db = getDb();

  if (RESET) {
    console.log("Resetting database...");
    db.exec("DELETE FROM order_items; DELETE FROM orders; DELETE FROM users;");
  }

  console.log("Hashing password (one-time)...");
  const password_hash = await bcrypt.hash(PASSWORD, 10);

  console.log("Creating users...");
  const userIds = new Map<string, string>();

  for (const u of USERS) {
    const existing = db
      .prepare("SELECT id FROM users WHERE email = ?")
      .get(u.email) as { id: string } | undefined;
    if (existing) {
      userIds.set(u.email, existing.id);
      console.log(`  ${u.email} already exists -> ${existing.id}`);
      continue;
    }
    const id = crypto.randomUUID();
    db.prepare(
      "INSERT INTO users (id, email, password_hash, display_name) VALUES (?, ?, ?, ?)",
    ).run(id, u.email, password_hash, u.display_name);
    userIds.set(u.email, id);
    console.log(`  created ${u.email} -> ${id}`);
  }

  const orderCount = (
    db.prepare("SELECT count(*) AS c FROM orders").get() as { c: number }
  ).c;
  if (orderCount > 0 && !RESET) {
    console.log(
      `Skipping orders - already have ${orderCount}. Use 'pnpm db:reset' to wipe and re-seed.`,
    );
    printSummary(userIds);
    return;
  }

  console.log("Creating orders + items...");
  const insertOrder = db.prepare(
    "INSERT INTO orders (id, user_id, customer_name, notes, status, subtotal_cents, tax_cents, total_cents, created_at) VALUES (?, ?, ?, ?, 'paid', ?, ?, ?, ?)",
  );
  const insertItem = db.prepare(
    "INSERT INTO order_items (id, order_id, sku, name, qty, unit_price_cents) VALUES (?, ?, ?, ?, ?, ?)",
  );

  const seedAll = db.transaction(() => {
    for (const u of USERS) {
      const userId = userIds.get(u.email)!;
      for (let i = 0; i < u.orders; i++) {
        const orderId = crypto.randomUUID();
        const itemCount = randomInt(1, 5);
        let subtotal = 0;
        const items: Array<{ sku: string; name: string; price_cents: number; qty: number }> = [];
        for (let j = 0; j < itemCount; j++) {
          const product = randomChoice(PRODUCTS);
          const qty = randomInt(1, 3);
          subtotal += product.price_cents * qty;
          items.push({ ...product, qty });
        }
        const tax = Math.round(subtotal * 0.08);
        const total = subtotal + tax;
        const customer = randomChoice(CUSTOMER_NAMES);
        const notes = Math.random() < 0.05 ? randomChoice(SPICY_NOTES) : "";
        const daysAgo = randomInt(0, 90);
        const createdAt = new Date(Date.now() - daysAgo * 86400_000)
          .toISOString()
          .replace("T", " ")
          .slice(0, 19);
        insertOrder.run(
          orderId,
          userId,
          customer,
          notes,
          subtotal,
          tax,
          total,
          createdAt,
        );
        for (const it of items) {
          insertItem.run(
            crypto.randomUUID(),
            orderId,
            it.sku,
            it.name,
            it.qty,
            it.price_cents,
          );
        }
      }
    }
  });

  seedAll();
  console.log("  done.");
  printSummary(userIds);
}

function printSummary(userIds: Map<string, string>) {
  const db = getDb();
  console.log("\n=== Demo users ===");
  for (const [email, id] of userIds) {
    const count = (
      db.prepare("SELECT count(*) AS c FROM orders WHERE user_id = ?").get(id) as { c: number }
    ).c;
    console.log(`  ${email.padEnd(20)} id=${id}  orders=${count}`);
  }
  console.log(`  Password for all: ${PASSWORD}\n`);

  const bobId = userIds.get("bob@demo.test");
  if (bobId) {
    console.log("BOLA demo URL (log in as alice, then visit):");
    console.log(`  http://localhost:3000/orders/user/${bobId}\n`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
