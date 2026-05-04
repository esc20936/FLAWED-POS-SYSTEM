import { getDb } from "@/lib/db";
import { OrderTable } from "@/components/OrderTable";
import { getSession } from "@/lib/session";
import type { Order, OrderItem, OrderWithItems, User } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function UserOrdersPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;
  const session = await getSession();
  const db = getDb();

  // FLAW #1 (BOLA / IDOR): trusts userId from the URL.
  // No check that the logged-in user owns this resource.
  const targetUser = db
    .prepare("SELECT id, email, display_name FROM users WHERE id = ?")
    .get(userId) as Pick<User, "id" | "email" | "display_name"> | undefined;

  // FLAW #3 (no pagination): SELECT *, no LIMIT.
  const orders = db
    .prepare("SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC")
    .all(userId) as Order[];

  const items = db
    .prepare(
      `SELECT * FROM order_items WHERE order_id IN (
         SELECT id FROM orders WHERE user_id = ?
       )`,
    )
    .all(userId) as OrderItem[];

  const itemsByOrder = new Map<string, OrderItem[]>();
  for (const it of items) {
    const arr = itemsByOrder.get(it.order_id) ?? [];
    arr.push(it);
    itemsByOrder.set(it.order_id, arr);
  }

  const ordersWithItems: OrderWithItems[] = orders.map((o) => ({
    ...o,
    items: itemsByOrder.get(o.id) ?? [],
  }));

  const isOwn = session.user?.id === userId;
  const heading = isOwn
    ? "Your orders"
    : `Orders for ${targetUser?.display_name || targetUser?.email || "unknown user"}`;

  return (
    <div>
      <div className="flex items-baseline justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{heading}</h1>
          <p className="text-xs text-zinc-500 font-mono mt-1">
            user_id: {userId}
          </p>
        </div>
        <p className="text-sm text-zinc-500">
          <span className="font-medium text-zinc-900">
            {ordersWithItems.length}
          </span>{" "}
          total
        </p>
      </div>
      <OrderTable orders={ordersWithItems} />
    </div>
  );
}
