export type Product = {
  sku: string;
  name: string;
  price_cents: number;
};

export const PRODUCTS: Product[] = [
  { sku: "ESP-001", name: "Espresso", price_cents: 350 },
  { sku: "CAP-001", name: "Cappuccino", price_cents: 450 },
  { sku: "LAT-001", name: "Latte", price_cents: 500 },
  { sku: "AMR-001", name: "Americano", price_cents: 400 },
  { sku: "MOC-001", name: "Mocha", price_cents: 525 },
  { sku: "FLT-001", name: "Flat White", price_cents: 475 },
  { sku: "CRO-001", name: "Croissant", price_cents: 350 },
  { sku: "MUF-001", name: "Blueberry Muffin", price_cents: 300 },
  { sku: "BAG-001", name: "Bagel", price_cents: 275 },
  { sku: "CKE-001", name: "Cheesecake Slice", price_cents: 575 },
  { sku: "TEA-001", name: "Earl Grey", price_cents: 325 },
  { sku: "JCE-001", name: "Orange Juice", price_cents: 425 },
];
