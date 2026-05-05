import { test, expect } from "../fixtures/auth";

// FLAW #2 (SQL injection): /api/orders/search debe usar parameter binding y
// filtrar por user_id de la sesion. Una payload de inyeccion no debe
// devolver ordenes de otros usuarios. Si estas assertions fallan, la
// vulnerabilidad esta abierta.
test("SQL injection payloads do not leak other users' orders", async ({
  alicePage,
  ids,
}) => {
  const payloads = ["' OR '1'='1", "%' OR 1=1 --", "x' OR 1=1 --"];

  for (const p of payloads) {
    const res = await alicePage.request.get(
      `/api/orders/search?q=${encodeURIComponent(p)}`,
    );
    expect(res.ok(), `expected 2xx for payload "${p}"`).toBe(true);

    const body = (await res.json()) as {
      results?: Array<{ user_id: string }>;
    };
    const results = body.results ?? [];
    const foreign = results.filter((r) => r.user_id !== ids.aliceId);

    expect(
      foreign,
      `payload "${p}" returned ${foreign.length} rows belonging to other users`,
    ).toEqual([]);
  }
});
