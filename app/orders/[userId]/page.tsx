import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { OrderTable } from "@/components/OrderTable";
import { PaginationControls } from "@/components/PaginationControls";
import { getSession } from "@/lib/session";
import { getOrdersPage, parsePageParams } from "@/lib/orders";
import type { User } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function UserOrdersPage({
  params,
  searchParams,
}: {
  params: Promise<{ userId: string }>;
  searchParams: Promise<{ page?: string; pageSize?: string }>;
}) {
  const { userId } = await params;
  const { page: pageParam, pageSize: pageSizeParam } = await searchParams;
  const session = await getSession();

  // FLAW #1 fixed: enforce that the authenticated user can only view their own orders.
  if (!session.user || session.user.id !== userId) {
    redirect(`/orders/${session.user?.id ?? ""}`);
  }

  const db = getDb();

  const targetUser = db
    .prepare("SELECT id, email, display_name FROM users WHERE id = ?")
    .get(userId) as Pick<User, "id" | "email" | "display_name"> | undefined;

  // FLAW #3 fixed: paginacion via lib/orders.ts (LIMIT + OFFSET, validacion de params).
  const { page, pageSize } = parsePageParams({
    page: pageParam,
    pageSize: pageSizeParam,
  });
  const { orders: ordersWithItems, meta } = getOrdersPage(
    userId,
    page,
    pageSize,
  );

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
          <span className="font-medium text-zinc-900">{meta.totalCount}</span>{" "}
          total
        </p>
      </div>
      <OrderTable orders={ordersWithItems} />
      <PaginationControls
        userId={userId}
        page={meta.page}
        pageSize={meta.pageSize}
        totalPages={meta.totalPages}
        hasNextPage={meta.hasNextPage}
        hasPrevPage={meta.hasPrevPage}
      />
    </div>
  );
}
