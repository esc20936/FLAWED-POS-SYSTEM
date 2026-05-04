"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PRODUCTS } from "@/lib/products";
import {
  calcSubtotal,
  calcTax,
  calcTotal,
  formatMoney,
  TAX_RATE,
} from "@/lib/totals";

type CartItem = {
  sku: string;
  name: string;
  unit_price_cents: number;
  qty: number;
};

export default function NewOrderPage() {
  const router = useRouter();
  const [customer, setCustomer] = useState("");
  const [notes, setNotes] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function addProduct(sku: string) {
    const p = PRODUCTS.find((x) => x.sku === sku);
    if (!p) return;
    setCart((c) => {
      const existing = c.find((i) => i.sku === sku);
      if (existing) {
        return c.map((i) =>
          i.sku === sku ? { ...i, qty: i.qty + 1 } : i,
        );
      }
      return [
        ...c,
        {
          sku: p.sku,
          name: p.name,
          unit_price_cents: p.price_cents,
          qty: 1,
        },
      ];
    });
  }

  function setQty(sku: string, qty: number) {
    if (qty <= 0) {
      setCart((c) => c.filter((i) => i.sku !== sku));
      return;
    }
    setCart((c) => c.map((i) => (i.sku === sku ? { ...i, qty } : i)));
  }

  function removeItem(sku: string) {
    setCart((c) => c.filter((i) => i.sku !== sku));
  }

  const subtotal = calcSubtotal(cart);
  const tax = calcTax(subtotal);
  const total = calcTotal(subtotal, tax);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (cart.length === 0) {
      setError("Add at least one item to the cart.");
      return;
    }
    if (!customer.trim()) {
      setError("Customer name is required.");
      return;
    }
    setSubmitting(true);
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customer_name: customer, notes, items: cart }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Failed to create order");
      return;
    }
    router.push("/orders");
    router.refresh();
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">New order</h1>
        <p className="text-sm text-zinc-500 mt-1">
          Add items, then check out.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
        {/* Menu */}
        <div className="bg-white border border-zinc-200 rounded-xl shadow-sm p-4">
          <h2 className="text-sm font-medium mb-3 text-zinc-700">Menu</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {PRODUCTS.map((p) => (
              <button
                key={p.sku}
                type="button"
                onClick={() => addProduct(p.sku)}
                className="text-left p-3 border border-zinc-200 rounded-lg hover:border-zinc-900 hover:bg-zinc-50 transition-colors"
              >
                <div className="text-sm font-medium">{p.name}</div>
                <div className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                  {formatMoney(p.price_cents)}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Cart + customer */}
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-zinc-200 rounded-xl shadow-sm p-4 space-y-4 self-start"
        >
          <h2 className="text-sm font-medium text-zinc-700">Cart</h2>

          {cart.length === 0 ? (
            <p className="text-sm text-zinc-400 py-8 text-center border border-dashed border-zinc-200 rounded-lg">
              Empty.
            </p>
          ) : (
            <ul className="divide-y divide-zinc-100 -mx-4">
              {cart.map((item) => (
                <li
                  key={item.sku}
                  className="px-4 py-2 flex items-center gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-sm truncate">{item.name}</div>
                    <div className="text-xs text-zinc-500 tabular-nums">
                      {formatMoney(item.unit_price_cents)} ea
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setQty(item.sku, item.qty - 1)}
                      className="h-7 w-7 rounded-md border border-zinc-300 text-sm hover:bg-zinc-50"
                    >
                      −
                    </button>
                    <span className="w-6 text-center text-sm tabular-nums">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQty(item.sku, item.qty + 1)}
                      className="h-7 w-7 rounded-md border border-zinc-300 text-sm hover:bg-zinc-50"
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.sku)}
                    className="text-zinc-400 hover:text-red-600 text-xs"
                  >
                    remove
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="border-t border-zinc-200 pt-3 space-y-1 text-sm tabular-nums">
            <div className="flex justify-between">
              <span className="text-zinc-500">Subtotal</span>
              <span>{formatMoney(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">
                Tax ({(TAX_RATE * 100).toFixed(0)}%)
              </span>
              <span>{formatMoney(tax)}</span>
            </div>
            <div className="flex justify-between font-medium pt-1 border-t border-zinc-100">
              <span>Total</span>
              <span>{formatMoney(total)}</span>
            </div>
          </div>

          <div className="space-y-3 border-t border-zinc-200 pt-4">
            <div className="space-y-1.5">
              <label htmlFor="customer" className="text-sm font-medium">
                Customer name
              </label>
              <input
                id="customer"
                type="text"
                required
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
                placeholder="e.g. John Smith"
                className="w-full h-9 rounded-md border border-zinc-300 bg-white px-3 text-sm placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="notes" className="text-sm font-medium">
                Notes{" "}
                <span className="text-zinc-400 font-normal">(optional)</span>
              </label>
              <textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10"
              />
            </div>
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || cart.length === 0}
            className="w-full h-10 rounded-md bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed tabular-nums"
          >
            {submitting ? "Saving…" : `Place order · ${formatMoney(total)}`}
          </button>
        </form>
      </div>
    </div>
  );
}
