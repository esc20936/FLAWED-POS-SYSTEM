export const TAX_RATE = 0.08;

export function calcSubtotal(
  items: Array<{ qty: number; unit_price_cents: number }>,
): number {
  return items.reduce(
    (sum, item) => sum + item.qty * item.unit_price_cents,
    0,
  );
}

export function calcTax(subtotal_cents: number, rate: number = TAX_RATE): number {
  return Math.round(subtotal_cents * rate);
}

export function calcTotal(subtotal_cents: number, tax_cents: number): number {
  return subtotal_cents + tax_cents;
}

export function formatMoney(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
