import { getDb } from "@/lib/db";
import type {
  Order,
  OrderItem,
  OrderWithItems,
  OrdersPage,
} from "@/lib/types";

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export function parsePageParams(input: {
  page?: string;
  pageSize?: string;
}): { page: number; pageSize: number } {
  const rawPage = parseInt(input.page ?? "1", 10);
  const rawSize = parseInt(input.pageSize ?? String(DEFAULT_PAGE_SIZE), 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const pageSize =
    Number.isFinite(rawSize) && rawSize > 0
      ? Math.min(rawSize, MAX_PAGE_SIZE)
      : DEFAULT_PAGE_SIZE;
  return { page, pageSize };
}

// FLAW #3 fix: paginacion centralizada. Esta capa NO verifica sesion a proposito,
// la autorizacion vive en la page (FLAW #1 fix).
export function getOrdersPage(
  userId: string,
  page: number,
  pageSize: number,
): OrdersPage {
  const db = getDb();
  const offset = (page - 1) * pageSize;

  const totalRow = db
    .prepare("SELECT count(*) AS c FROM orders WHERE user_id = ?")
    .get(userId) as { c: number };
  const totalCount = totalRow.c;

  const orders = db
    .prepare(
      "SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?",
    )
    .all(userId, pageSize, offset) as Order[];

  const orderIds = orders.map((o) => o.id);
  let items: OrderItem[] = [];
  if (orderIds.length > 0) {
    const placeholders = orderIds.map(() => "?").join(",");
    items = db
      .prepare(
        `SELECT * FROM order_items WHERE order_id IN (${placeholders})`,
      )
      .all(...orderIds) as OrderItem[];
  }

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

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return {
    orders: ordersWithItems,
    meta: {
      page,
      pageSize,
      totalCount,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}
