import { expect, test, type APIRequestContext } from "@playwright/test";
import { seedUsers, withPassword } from "../../fixtures/seedUsers";
import { playwrightCustomer } from "../support/login";

async function login(request: APIRequestContext, email: string, password: string) {
  const response = await request.post("/api/login", {
    data: { email, password },
  });
  expect(response.status()).toBe(200);
}

async function firstSku(request: APIRequestContext) {
  const products = await request.get("/api/products");
  expect(products.status()).toBe(200);
  const body = await products.json();
  const product = (body.products as { sku: string; available: number }[]).find(
    (row) => row.available > 0,
  );
  expect(product).toBeTruthy();
  return product!.sku;
}

test.describe("wishlist API", () => {
  test("customer add and remove", async ({ request }) => {
    const who = playwrightCustomer();
    await login(request, who.email, who.password);
    const sku = await firstSku(request);
    const put = await request.put("/api/wishlist/items", { data: { sku } });
    expect(put.status()).toBe(200);
    expect(await put.json()).toMatchObject({ ok: true, sku });

    const list = await request.get("/api/wishlist");
    expect(list.status()).toBe(200);
    const body = await list.json();
    expect(Object.keys(body).sort()).toEqual(["items", "total"]);
    expect(body.items.map((item: { sku: string }) => item.sku)).toContain(sku);

    const del = await request.delete(`/api/wishlist/items/${encodeURIComponent(sku)}`);
    expect(del.status()).toBe(200);
  });

  test("staff forbidden", async ({ request }) => {
    const staff = withPassword(seedUsers.staff);
    await login(request, staff.email, staff.password);
    const response = await request.get("/api/wishlist");
    expect(response.status()).toBe(403);
    expect(await response.json()).toHaveProperty("error");
  });
});
