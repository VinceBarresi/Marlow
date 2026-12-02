import { expect, test, type APIRequestContext } from "@playwright/test";
import { seedPassword, seedUsers } from "../../fixtures/seedUsers";
import { reviewEndpoints } from "../../cypress/fixtures/endpoints/reviewEndpoints";
import {
  createdReviewKeys,
  duplicateReviewError,
  hideBodyKeys,
  invalidReviewError,
  listedReviewKeys,
  notPurchasedError,
  postedReview,
  reviewErrorKeys,
  reviewListKeys,
  reviewRequestModel,
  reviewResourceKeys,
} from "../../cypress/fixtures/models/reviewModel";
import { playwrightCustomer } from "../support/login";

const expYear = new Date().getFullYear() + 2;

async function login(request: APIRequestContext, email: string, password: string) {
  expect((await request.post("/api/login", { data: { email, password } })).status()).toBe(200);
}

async function findUnreviewed(request: APIRequestContext, author: string) {
  const products = await request.get(`${reviewEndpoints.products}?pageSize=50`);
  expect(products.status()).toBe(200);
  const stocked = (
    (await products.json()).products as { sku: string; name: string; available: number }[]
  ).filter((product) => product.available > 0);
  for (const product of stocked) {
    const reviews = await request.get(reviewEndpoints.list(product.sku));
    expect(reviews.status()).toBe(200);
    const taken = ((await reviews.json()).reviews as { author: string }[]).some(
      (review) => review.author === author,
    );
    if (!taken) return product;
  }
  throw new Error("No unreviewed in-stock product left for this customer.");
}

test.describe("product reviews API", () => {
  test("rejects a review before purchase and a rating outside 1 to 5", async ({ request }) => {
    const who = playwrightCustomer();
    await login(request, who.email, who.password);

    const missing = await request.post(reviewEndpoints.list("NO-SUCH"), {
      data: { rating: 5, body: "Never bought it." },
    });
    expect(missing.status()).toBe(403);
    const missingBody = await missing.json();
    expect(Object.keys(missingBody).sort()).toEqual([...reviewErrorKeys]);
    expect(missingBody).toMatchObject(notPurchasedError);

    const invalid = await request.post(reviewEndpoints.list("NO-SUCH"), {
      data: { rating: 9, body: "Too high." },
    });
    expect(invalid.status()).toBe(400);
    const invalidBody = await invalid.json();
    expect(Object.keys(invalidBody).sort()).toEqual([...reviewErrorKeys]);
    expect(invalidBody).toMatchObject(invalidReviewError);
  });

  test("posts a review after checkout and lets staff hide it", async ({ request }) => {
    const who = playwrightCustomer();
    await login(request, seedUsers.staff.email, seedPassword);
    const product = await findUnreviewed(request, who.name);

    await login(request, who.email, who.password);
    expect(
      (
        await request.put(reviewEndpoints.cartItems, { data: { sku: product.sku, quantity: 1 } })
      ).status(),
    ).toBe(200);
    expect(
      (
        await request.post(reviewEndpoints.checkout, {
          data: {
            fulfillment: "ship",
            shipName: who.name,
            shipLine1: "100 Congress Ave",
            shipCity: "Austin",
            shipRegion: "TX",
            shipPostalCode: "78701",
            card: { number: "4242424242424242", expMonth: 12, expYear, cvc: "123" },
            saveCard: false,
          },
        })
      ).status(),
    ).toBe(201);

    const created = await request.post(reviewEndpoints.list(product.sku), {
      data: reviewRequestModel,
    });
    expect(created.status()).toBe(201);
    const createdBody = await created.json();
    expect(Object.keys(createdBody).sort()).toEqual([...reviewResourceKeys]);
    expect(Object.keys(createdBody.review).sort()).toEqual([...createdReviewKeys].sort());
    expect(createdBody.review.id).toEqual(expect.any(String));
    expect(createdBody.review.id.length).toBeGreaterThan(0);
    expect(createdBody.review).toMatchObject(postedReview);
    const id = createdBody.review.id as string;

    const list = await request.get(reviewEndpoints.list(product.sku));
    expect(list.status()).toBe(200);
    const listBody = await list.json();
    expect(Object.keys(listBody).sort()).toEqual([...reviewListKeys].sort());
    expect(typeof listBody.average).toBe("number");
    expect(listBody.count).toBeGreaterThan(0);
    const review = (listBody.reviews as Record<string, unknown>[]).find((row) => row.id === id);
    expect(Object.keys(review!).sort()).toEqual([...listedReviewKeys].sort());
    expect(review).toMatchObject({ ...postedReview, author: who.name });
    expect(review!.createdAt).toEqual(expect.any(String));

    const duplicate = await request.post(reviewEndpoints.list(product.sku), {
      data: reviewRequestModel,
    });
    expect(duplicate.status()).toBe(409);
    const duplicateBody = await duplicate.json();
    expect(Object.keys(duplicateBody).sort()).toEqual([...reviewErrorKeys]);
    expect(duplicateBody).toMatchObject(duplicateReviewError);

    await login(request, seedUsers.staff.email, seedPassword);
    const hidden = await request.post(reviewEndpoints.hide(id));
    expect(hidden.status()).toBe(200);
    const hiddenBody = await hidden.json();
    expect(Object.keys(hiddenBody).sort()).toEqual([...hideBodyKeys].sort());
    expect(hiddenBody).toMatchObject({ id, hidden: true });

    const staffList = await request.get(reviewEndpoints.list(product.sku));
    const staffReview = (
      (await staffList.json()).reviews as { id: string; hidden: boolean }[]
    ).find((row) => row.id === id);
    expect(staffReview).toMatchObject({ id, hidden: true });

    await login(request, who.email, who.password);
    const customerList = await request.get(reviewEndpoints.list(product.sku));
    const stillVisible = ((await customerList.json()).reviews as { id: string }[]).find(
      (row) => row.id === id,
    );
    expect(stillVisible).toBeUndefined();
  });
});
