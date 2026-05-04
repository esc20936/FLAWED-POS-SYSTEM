export type User = {
  id: string;
  email: string;
  password_hash: string;
  display_name: string | null;
  created_at: string;
};

export type Order = {
  id: string;
  user_id: string;
  customer_name: string;
  notes: string;
  status: string;
  subtotal_cents: number;
  tax_cents: number;
  total_cents: number;
  created_at: string;
};

export type OrderItem = {
  id: string;
  order_id: string;
  sku: string;
  name: string;
  qty: number;
  unit_price_cents: number;
};

export type OrderWithItems = Order & { items: OrderItem[] };
