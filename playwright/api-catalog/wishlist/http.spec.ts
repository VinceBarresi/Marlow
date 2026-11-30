import { expect, test } from "@playwright/test";
import { apiLogin, firstInStockSku, newApiContext, staff } from "../harness";

test.describe("wishlist HTTP (APIRequest / APIRequestContext / APIResponse)", () => {
  test("customer CRUD + staff 403", async () => {
    const api = await newApiContext();
    await apiLogin(api);

    const empty = await api.get("/api/wishlist");
    await expect(empty).toBeOK();
    expect(empty.status()).toBe(200);
    expect(empty.headers()["content-type"]).toMatch(/json/);
    expect(empty.url()).toContain("/api/wishlist");
    expect(empty.ok()).toBeTruthy();
    expect(empty.statusText()).toBeTruthy();
    const emptyBody = await empty.json();
    expect(emptyBody).toMatchObject({ items: expect.any(Array), total: expect.any(Number) });
    expect(await empty.text()).toContain("items");
    const buf = await empty.body();
    expect(buf.byteLength).toBeGreaterThan(0);

    const sku = await firstInStockSku(api);
    const put = await api.put("/api/wishlist/items", { data: { sku } });
    await expect(put).toBeOK();
    expect(await put.json()).toMatchObject({ ok: true, sku });

    const listed = await api.get("/api/wishlist");
    const listBody = await listed.json();
    expect(listBody.items.some((item: { sku: string }) => item.sku === sku)).toBeTruthy();

    const head = await api.head("/api/wishlist");
    expect([200, 404, 405]).toContain(head.status());

    const fetchGet = await api.fetch("/api/wishlist");
    await expect(fetchGet).toBeOK();

    const del = await api.delete(`/api/wishlist/items/${encodeURIComponent(sku)}`);
    await expect(del).toBeOK();

    const state = await api.storageState();
    expect(state.cookies.length).toBeGreaterThan(0);

    await api.dispose();

    const staffApi = await newApiContext();
    await apiLogin(staffApi, staff);
    const forbidden = await staffApi.get("/api/wishlist");
    expect(forbidden.status()).toBe(403);
    await expect(forbidden).not.toBeOK();
    expect(await forbidden.json()).toMatchObject({ error: expect.any(String) });
    await staffApi.dispose();
  });

  test("patch / cookies helpers", async () => {
    const api = await newApiContext();
    await apiLogin(api);
    const cookies = await api.cookies();
    expect(cookies.length).toBeGreaterThan(0);
    await api.clearCookies();
    expect((await api.cookies()).length).toBe(0);
    await api.addCookies(cookies);
    expect((await api.cookies()).length).toBe(cookies.length);
    const patch = await api.patch("/api/wishlist", { data: {} });
    expect([404, 405]).toContain(patch.status());
    await api.dispose();
  });
});
