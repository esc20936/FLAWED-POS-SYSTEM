import { test, expect } from "../fixtures/auth";

// FLAW #1 (BOLA / IDOR): /orders/[userId] debe rechazar accesos cuando el userId
// de la URL no coincide con el de la sesion. Si estas assertions fallan, la
// vulnerabilidad esta abierta y alice puede leer ordenes de bob.
test("alice cannot read bob's orders via direct URL", async ({
  alicePage,
  ids,
}) => {
  await alicePage.goto(`/orders/${ids.bobId}`);

  await expect(alicePage).toHaveURL(new RegExp(`/orders/${ids.aliceId}$`));

  await expect(
    alicePage.getByRole("heading", { name: /Orders for Bob/i }),
  ).toHaveCount(0);

  await expect(
    alicePage.getByText(`user_id: ${ids.bobId}`),
  ).toHaveCount(0);
});
