"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/totals";

type SearchResult = {
  id: string;
  user_id: string;
  customer_name: string;
  notes: string;
  total_cents: number;
  created_at: string;
};

export default function SearchPage() {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<SearchResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch(`/api/orders/search?q=${encodeURIComponent(q)}`);
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Search failed");
      setRows(null);
      return;
    }
    const data = await res.json();
    setRows(data.results || []);
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Search orders</h1>
        <p className="text-sm text-zinc-500 mt-1">
          Search by customer name or notes.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2 mb-6">
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="e.g. John Smith, VIP customer…"
          className="flex-1 h-10 rounded-md border border-zinc-300 bg-white px-3 text-sm placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10"
        />
        <button
          type="submit"
          disabled={loading}
          className="h-10 px-5 rounded-md bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors disabled:opacity-50"
        >
          {loading ? "Searching…" : "Search"}
        </button>
      </form>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2 mb-4">
          {error}
        </p>
      )}

      {rows !== null && (
        <div className="bg-white border border-zinc-200 rounded-xl shadow-sm overflow-hidden">
          <div className="px-4 py-2 border-b border-zinc-200 text-xs text-zinc-500">
            <span className="font-medium text-zinc-900">{rows.length}</span>{" "}
            result{rows.length !== 1 ? "s" : ""}
          </div>
          {rows.length === 0 ? (
            <p className="text-sm text-zinc-500 py-12 text-center">
              No matches.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-zinc-50 border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
                  <tr>
                    <th className="text-left px-4 py-2 font-medium">Order</th>
                    <th className="text-left px-4 py-2 font-medium">User ID</th>
                    <th className="text-left px-4 py-2 font-medium">Customer</th>
                    <th className="text-left px-4 py-2 font-medium">Notes</th>
                    <th className="text-right px-4 py-2 font-medium">Total</th>
                    <th className="text-left px-4 py-2 font-medium whitespace-nowrap">
                      Created
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {rows.map((r) => (
                    <tr key={r.id} className="hover:bg-zinc-50/60">
                      <td className="px-4 py-2 font-mono text-xs">
                        {r.id.slice(0, 8)}
                      </td>
                      <td className="px-4 py-2 font-mono text-xs text-zinc-500">
                        {r.user_id.slice(0, 8)}
                      </td>
                      <td className="px-4 py-2">{r.customer_name}</td>
                      <td className="px-4 py-2 text-xs text-zinc-500 max-w-[300px] truncate">
                        {r.notes || ""}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums">
                        {formatMoney(r.total_cents)}
                      </td>
                      <td className="px-4 py-2 text-xs text-zinc-500 whitespace-nowrap">
                        {r.created_at}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
