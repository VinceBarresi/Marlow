import { expect, type APIRequestContext } from "@playwright/test";
import { seedPassword, seedUsers } from "../../../../fixtures/seedUsers";
import { reviewEndpoints } from "../../../../cypress/fixtures/endpoints/reviewEndpoints";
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
} from "../../../../cypress/fixtures/models/reviewModel";
import { playwrightCustomer } from "../../../support/login";
import { card, login, loginCustomer, shipAddress } from "../../support/api";
import { Given, Then, When } from "./fixtures";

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

When("they review a product they have not bought", async function () {
  this.last = await this.request.post(reviewEndpoints.list("NO-SUCH"), {
    data: { rating: 5, body: "Never bought it." },
  });
});

Then("the review is refused", async function () {
  expect(this.last!.status()).toBe(403);
  const body = await this.last!.json();
  expect(Object.keys(body).sort()).toEqual([...reviewErrorKeys]);
  expect(body).toMatchObject(notPurchasedError);
});

When("they submit a rating outside the allowed range", async function () {
  this.last = await this.request.post(reviewEndpoints.list("NO-SUCH"), {
    data: { rating: 9, body: "Too high." },
  });
});

Then("that rating is refused", async function () {
  expect(this.last!.status()).toBe(400);
  const body = await this.last!.json();
  expect(Object.keys(body).sort()).toEqual([...reviewErrorKeys]);
  expect(body).toMatchObject(invalidReviewError);
});

Given("a product is available that this customer has not reviewed", async function () {
  const who = playwrightCustomer();
  await login(this.request, seedUsers.staff.email, seedPassword);
  this.sku = (await findUnreviewed(this.request, who.name)).sku;
});

Given("they have bought that product", async function () {
  const who = playwrightCustomer();
  expect(
    (
      await this.request.put(reviewEndpoints.cartItems, { data: { sku: this.sku, quantity: 1 } })
    ).status(),
  ).toBe(200);
  expect(
    (
      await this.request.post(reviewEndpoints.checkout, {
        data: { ...shipAddress(who.name), card: card(), saveCard: false },
      })
    ).status(),
  ).toBe(201);
});

When("they review that product", async function () {
  const created = await this.request.post(reviewEndpoints.list(this.sku), {
    data: reviewRequestModel,
  });
  expect(created.status()).toBe(201);
  const createdBody = await created.json();
  expect(Object.keys(createdBody).sort()).toEqual([...reviewResourceKeys]);
  expect(Object.keys(createdBody.review).sort()).toEqual([...createdReviewKeys].sort());
  expect(createdBody.review.id).toEqual(expect.any(String));
  expect(createdBody.review.id.length).toBeGreaterThan(0);
  expect(createdBody.review).toMatchObject(postedReview);
  this.reviewId = createdBody.review.id as string;
});

Then("the review is visible", async function () {
  const who = playwrightCustomer();
  const list = await this.request.get(reviewEndpoints.list(this.sku));
  expect(list.status()).toBe(200);
  const listBody = await list.json();
  expect(Object.keys(listBody).sort()).toEqual([...reviewListKeys].sort());
  expect(typeof listBody.average).toBe("number");
  expect(listBody.count).toBeGreaterThan(0);
  const review = (listBody.reviews as Record<string, unknown>[]).find(
    (row) => row.id === this.reviewId,
  );
  expect(Object.keys(review!).sort()).toEqual([...listedReviewKeys].sort());
  expect(review).toMatchObject({ ...postedReview, author: who.name });
  expect(review!.createdAt).toEqual(expect.any(String));
});

When("they review that product again", async function () {
  this.last = await this.request.post(reviewEndpoints.list(this.sku), {
    data: reviewRequestModel,
  });
});

Then("the duplicate review is refused", async function () {
  expect(this.last!.status()).toBe(409);
  const body = await this.last!.json();
  expect(Object.keys(body).sort()).toEqual([...reviewErrorKeys]);
  expect(body).toMatchObject(duplicateReviewError);
});

When("staff hides that review", async function () {
  await login(this.request, seedUsers.staff.email, seedPassword);
  const hidden = await this.request.post(reviewEndpoints.hide(this.reviewId));
  expect(hidden.status()).toBe(200);
  const hiddenBody = await hidden.json();
  expect(Object.keys(hiddenBody).sort()).toEqual([...hideBodyKeys].sort());
  expect(hiddenBody).toMatchObject({ id: this.reviewId, hidden: true });

  const staffList = await this.request.get(reviewEndpoints.list(this.sku));
  const staffReview = ((await staffList.json()).reviews as { id: string; hidden: boolean }[]).find(
    (row) => row.id === this.reviewId,
  );
  expect(staffReview).toMatchObject({ id: this.reviewId, hidden: true });
});

Then("the customer no longer sees that review", async function () {
  await loginCustomer(this.request);
  const customerList = await this.request.get(reviewEndpoints.list(this.sku));
  const stillVisible = ((await customerList.json()).reviews as { id: string }[]).find(
    (row) => row.id === this.reviewId,
  );
  expect(stillVisible).toBeUndefined();
});
