import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { seedPassword, seedUsers } from "../../../../fixtures/seedUsers";
import { reviewEndpoints } from "../../../fixtures/endpoints/reviewEndpoints";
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
} from "../../../fixtures/models/reviewModel";
import { cypressCustomer } from "../../../support/login";
import { card, expectKeys, login, shipAddress } from "../../support/api";
import { state } from "../../support/state";

function findUnreviewed(
  products: { sku: string; available: number }[],
  author: string,
  index = 0,
): Cypress.Chainable<string> {
  const stocked = products.filter((product) => product.available > 0);
  if (index >= stocked.length) {
    throw new Error("No unreviewed in-stock product left for this customer.");
  }
  const product = stocked[index]!;
  return cy
    .request("GET", reviewEndpoints.list(product.sku))
    .then((reviews): Cypress.Chainable<string> => {
      expect(reviews.status).to.eq(200);
      const taken = (reviews.body.reviews as { author: string }[]).some(
        (review) => review.author === author,
      );
      if (!taken) return cy.wrap(product.sku);
      return findUnreviewed(products, author, index + 1);
    });
}

When("they review a product they have not bought", () => {
  cy.request({
    method: "POST",
    url: reviewEndpoints.list("NO-SUCH"),
    body: { rating: 5, body: "Never bought it." },
    failOnStatusCode: false,
  }).then((response) => {
    state.last = response;
  });
});

Then("the review is refused", () => {
  expect(state.last?.status).to.eq(403);
  expectKeys(state.last!.body, reviewErrorKeys);
  expect(state.last?.body).to.include(notPurchasedError);
});

When("they submit a rating outside the allowed range", () => {
  cy.request({
    method: "POST",
    url: reviewEndpoints.list("NO-SUCH"),
    body: { rating: 9, body: "Too high." },
    failOnStatusCode: false,
  }).then((response) => {
    state.last = response;
  });
});

Then("that rating is refused", () => {
  expect(state.last?.status).to.eq(400);
  expectKeys(state.last!.body, reviewErrorKeys);
  expect(state.last?.body).to.include(invalidReviewError);
});

Given("a product is available that this customer has not reviewed", () => {
  const who = cypressCustomer("api");
  login(seedUsers.staff.email, seedPassword);
  cy.request("GET", `${reviewEndpoints.products}?pageSize=50`).then((products) => {
    expect(products.status).to.eq(200);
    return findUnreviewed(
      products.body.products as { sku: string; available: number }[],
      who.name,
    ).then((sku) => {
      state.sku = sku;
    });
  });
});

Given("they have bought that product", () => {
  const who = cypressCustomer("api");
  cy.request("PUT", reviewEndpoints.cartItems, { sku: state.sku, quantity: 1 })
    .its("status")
    .should("eq", 200);
  cy.request("POST", reviewEndpoints.checkout, {
    ...shipAddress(who.name),
    card: card(),
    saveCard: false,
  })
    .its("status")
    .should("eq", 201);
});

When("they review that product", () => {
  cy.request("POST", reviewEndpoints.list(state.sku), reviewRequestModel).then((created) => {
    expect(created.status).to.eq(201);
    expectKeys(created.body, reviewResourceKeys);
    const review = created.body.review as Record<string, unknown>;
    expectKeys(review, createdReviewKeys);
    expect(review.id).to.be.a("string").and.not.equal("");
    expect(review).to.include(postedReview);
    state.reviewId = review.id as string;
  });
});

Then("the review is visible", () => {
  const who = cypressCustomer("api");
  cy.request("GET", reviewEndpoints.list(state.sku)).then((list) => {
    expect(list.status).to.eq(200);
    expectKeys(list.body, reviewListKeys);
    expect(list.body.average).to.be.a("number");
    expect(list.body.count).to.be.greaterThan(0);
    const review = (list.body.reviews as Record<string, unknown>[]).find(
      (row) => row.id === state.reviewId,
    );
    expect(review, "posted review").to.not.equal(undefined);
    expectKeys(review!, listedReviewKeys);
    expect(review).to.include({ ...postedReview, author: who.name });
    expect(review!.createdAt).to.be.a("string");
  });
});

When("they review that product again", () => {
  cy.request({
    method: "POST",
    url: reviewEndpoints.list(state.sku),
    body: reviewRequestModel,
    failOnStatusCode: false,
  }).then((response) => {
    state.last = response;
  });
});

Then("the duplicate review is refused", () => {
  expect(state.last?.status).to.eq(409);
  expectKeys(state.last!.body, reviewErrorKeys);
  expect(state.last?.body).to.include(duplicateReviewError);
});

When("staff hides that review", () => {
  login(seedUsers.staff.email, seedPassword);
  cy.request("POST", reviewEndpoints.hide(state.reviewId)).then((hidden) => {
    expect(hidden.status).to.eq(200);
    expectKeys(hidden.body, hideBodyKeys);
    expect(hidden.body).to.include({ id: state.reviewId, hidden: true });
    cy.request("GET", reviewEndpoints.list(state.sku)).then((staffList) => {
      const staffReview = (staffList.body.reviews as { id: string; hidden: boolean }[]).find(
        (row) => row.id === state.reviewId,
      );
      expect(staffReview).to.include({ id: state.reviewId, hidden: true });
    });
  });
});

Then("the customer no longer sees that review", () => {
  const who = cypressCustomer("api");
  login(who.email, who.password);
  cy.request("GET", reviewEndpoints.list(state.sku)).then((customerList) => {
    const stillVisible = (customerList.body.reviews as { id: string }[]).find(
      (row) => row.id === state.reviewId,
    );
    expect(stillVisible).to.equal(undefined);
  });
});
