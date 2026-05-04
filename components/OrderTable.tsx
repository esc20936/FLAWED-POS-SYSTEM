import type { OrderWithItems } from "@/lib/types";
import { formatMoney } from "@/lib/totals";

function StatusBadge({ status }: { status: string }) {
  const styles =
    status === "paid"
      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
      : "bg-zinc-100 text-zinc-700 ring-zinc-200";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${styles}`}
    >
      {status}
    </span>
  );
}

export function OrderTable({ orders }: { orders: OrderWithItems[] }) {
  if (orders.length === 0) {
    return (
      <div className="bg-white border border-zinc-200 rounded-xl py-16 text-center text-sm text-zinc-500">
        No orders yet.
      </div>
    );
  }

  return (
    <div className="bg-white border border-zinc-200 rounded-xl shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="text-left px-4 py-3 font-medium">Order</th>
              <th className="text-left px-4 py-3 font-medium">User</th>
              <th className="text-left px-4 py-3 font-medium">Customer</th>
              <th className="text-left px-4 py-3 font-medium">Items</th>
              <th className="text-right px-4 py-3 font-medium">Total</th>
              <th className="text-left px-4 py-3 font-medium">Status</th>
              <th className="text-left px-4 py-3 font-medium">Notes</th>
              <th className="text-left px-4 py-3 font-medium whitespace-nowrap">
                Created
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {orders.map((o) => (
              <tr key={o.id} className="align-top hover:bg-zinc-50/60">
                <td className="px-4 py-3 font-mono text-xs text-zinc-700">
                  {o.id.slice(0, 8)}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-zinc-500">
                  {o.user_id.slice(0, 8)}
                </td>
                <td className="px-4 py-3 text-zinc-900">{o.customer_name}</td>
                <td className="px-4 py-3">
                  <ul className="text-xs space-y-0.5 text-zinc-700">
                    {o.items.map((it) => (
                      <li key={it.id}>
                        <span className="font-medium">{it.qty}×</span> {it.name}{" "}
                        <span className="text-zinc-400">
                          ({formatMoney(it.unit_price_cents)})
                        </span>
                      </li>
                    ))}
                  </ul>
                </td>
                <td className="px-4 py-3 text-right font-medium tabular-nums">
                  {formatMoney(o.total_cents)}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={o.status} />
                </td>
                <td className="px-4 py-3 text-xs text-zinc-500 max-w-[200px] truncate">
                  {o.notes || ""}
                </td>
                <td className="px-4 py-3 text-xs text-zinc-500 whitespace-nowrap">
                  {o.created_at}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
