import { seedPassword, seedUsers } from "../../../fixtures/seedUsers";
import { reviewEndpoints } from "../../fixtures/endpoints/reviewEndpoints";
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
} from "../../fixtures/models/reviewModel";
import { loginAsCustomer } from "../../support/login";

const expYear = new Date().getFullYear() + 2;

type Stocked = { sku: string; name: string };

function findUnreviewed(author: string): Cypress.Chainable<Stocked> {
  return cy.request({ url: reviewEndpoints.products, qs: { pageSize: "50" } }).then((response) => {
    expect(response.status).to.eq(200);
    const stocked = (response.body.products as (Stocked & { available: number })[]).filter(
      (product) => product.available > 0,
    );
    const walk = (index: number): Cypress.Chainable<Stocked> => {
      expect(index, "unreviewed in-stock product").to.be.lessThan(stocked.length);
      const product = stocked[index]!;
      return cy.request("GET", reviewEndpoints.list(product.sku)).then((reviews) => {
        expect(reviews.status).to.eq(200);
        const taken = (reviews.body.reviews as { author: string }[]).some(
          (review) => review.author === author,
        );
        if (taken) return walk(index + 1);
        return cy.wrap<Stocked>({ sku: product.sku, name: product.name });
      }) as unknown as Cypress.Chainable<Stocked>;
    };
    return walk(0);
  });
}

describe("product reviews API", () => {
  it("rejects a review before purchase and a rating outside 1 to 5", () => {
    loginAsCustomer("api");
    cy.request({
      method: "POST",
      url: reviewEndpoints.list("NO-SUCH"),
      failOnStatusCode: false,
      body: { rating: 5, body: "Never bought it." },
    }).then((response) => {
      expect(response.status).to.eq(403);
      expect(response.body).to.have.all.keys(...reviewErrorKeys);
      expect(response.body).to.include(notPurchasedError);
    });

    cy.request({
      method: "POST",
      url: reviewEndpoints.list("NO-SUCH"),
      failOnStatusCode: false,
      body: { rating: 9, body: "Too high." },
    }).then((response) => {
      expect(response.status).to.eq(400);
      expect(response.body).to.have.all.keys(...reviewErrorKeys);
      expect(response.body).to.include(invalidReviewError);
    });
  });

  it("posts a review after checkout and lets staff hide it", () => {
    const who = loginAsCustomer("api");
    cy.request("POST", "/api/login", {
      email: seedUsers.staff.email,
      password: seedPassword,
    });

    findUnreviewed(who.name).then((product) => {
      loginAsCustomer("api");
      cy.request("PUT", reviewEndpoints.cartItems, { sku: product.sku, quantity: 1 })
        .its("status")
        .should("eq", 200);
      cy.request("POST", reviewEndpoints.checkout, {
        fulfillment: "ship",
        shipName: who.name,
        shipLine1: "100 Congress Ave",
        shipCity: "Austin",
        shipRegion: "TX",
        shipPostalCode: "78701",
        card: { number: "4242424242424242", expMonth: 12, expYear, cvc: "123" },
        saveCard: false,
      })
        .its("status")
        .should("eq", 201);

      cy.request("POST", reviewEndpoints.list(product.sku), reviewRequestModel).then((created) => {
        expect(created.status).to.eq(201);
        expect(created.body).to.have.all.keys(...reviewResourceKeys);
        expect(created.body.review).to.have.all.keys(...createdReviewKeys);
        expect(created.body.review.id).to.be.a("string").and.not.equal("");
        expect(created.body.review).to.include(postedReview);
        const id = created.body.review.id as string;

        cy.request("GET", reviewEndpoints.list(product.sku)).then((list) => {
          expect(list.status).to.eq(200);
          expect(list.body).to.have.all.keys(...reviewListKeys);
          expect(list.body.average).to.be.a("number");
          expect(list.body.count).to.be.a("number").and.be.greaterThan(0);
          const review = (list.body.reviews as { id: string; createdAt: string }[]).find(
            (row) => row.id === id,
          );
          expect(review).to.have.all.keys(...listedReviewKeys);
          expect(review).to.include({
            ...postedReview,
            author: who.name,
          });
          expect(review!.createdAt).to.be.a("string").and.not.equal("");
        });

        cy.request({
          method: "POST",
          url: reviewEndpoints.list(product.sku),
          failOnStatusCode: false,
          body: reviewRequestModel,
        }).then((duplicate) => {
          expect(duplicate.status).to.eq(409);
          expect(duplicate.body).to.have.all.keys(...reviewErrorKeys);
          expect(duplicate.body).to.include(duplicateReviewError);
        });

        cy.request("POST", "/api/login", {
          email: seedUsers.staff.email,
          password: seedPassword,
        });
        cy.request("POST", reviewEndpoints.hide(id)).then((hidden) => {
          expect(hidden.status).to.eq(200);
          expect(hidden.body).to.have.all.keys(...hideBodyKeys);
          expect(hidden.body).to.include({ id, hidden: true });
        });

        cy.request("GET", reviewEndpoints.list(product.sku)).then((staffList) => {
          const review = (staffList.body.reviews as { id: string; hidden: boolean }[]).find(
            (row) => row.id === id,
          );
          expect(review).to.include({ id, hidden: true });
        });

        loginAsCustomer("api");
        cy.request("GET", reviewEndpoints.list(product.sku)).then((customerList) => {
          const review = (customerList.body.reviews as { id: string }[]).find(
            (row) => row.id === id,
          );
          expect(review).to.equal(undefined);
        });
      });
    });
  });
});
