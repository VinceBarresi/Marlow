import { seedPassword, seedUsers } from "../../../fixtures/seedUsers";
import { stockAlertEndpoints } from "../../fixtures/endpoints/stockAlertEndpoints";
import {
  backInStockNotice,
  noticeKeys,
  notificationsBodyKeys,
  receiveBodyKeys,
  stockAlertBodyKeys,
  stockAlertWaiting,
} from "../../fixtures/models/stockAlertModel";
import { loginAsCustomer } from "../../support/login";

const sku = "BED-10314";
const expYear = new Date().getFullYear() + 2;

function reserveRemaining(available: number, shipName: string): Cypress.Chainable<null> {
  if (available > 0) {
    cy.request("PUT", stockAlertEndpoints.cartItems, { sku, quantity: available }).then((cart) => {
      expect(cart.status).to.eq(200);
    });
    cy.request("POST", stockAlertEndpoints.checkout, {
      fulfillment: "ship",
      shipName,
      shipLine1: "100 Congress Ave",
      shipCity: "Austin",
      shipRegion: "TX",
      shipPostalCode: "78701",
      card: { number: "4242424242424242", expMonth: 12, expYear, cvc: "123" },
      saveCard: false,
    }).then((checkout) => {
      expect(checkout.status).to.eq(201);
      expect(checkout.body.order.status).to.eq("paid");
    });
  }
  return cy.wrap<null>(null);
}

describe("back-in-stock alerts API", () => {
  it("notifies the customer after staff receives an out-of-stock item", () => {
    const who = loginAsCustomer("api");

    cy.request("GET", stockAlertEndpoints.product(sku)).then((product) => {
      expect(product.status).to.eq(200);
      const item = product.body.product as { name: string; available: number };
      expect(item.available).to.be.a("number");

      reserveRemaining(item.available, who.name).then(() => {
        cy.request("POST", stockAlertEndpoints.alerts, { sku }).then((alert) => {
          expect(alert.status).to.eq(201);
          expect(alert.body).to.have.all.keys(...stockAlertBodyKeys);
          expect(alert.body).to.include({ sku, ...stockAlertWaiting });

          cy.request("POST", "/api/login", {
            email: seedUsers.staff.email,
            password: seedPassword,
          })
            .its("status")
            .should("eq", 200);

          cy.request("POST", stockAlertEndpoints.receive(sku), { quantity: 1 }).then((received) => {
            expect(received.status).to.eq(200);
            expect(received.body).to.have.all.keys(...receiveBodyKeys);
            expect(received.body).to.include({ sku, received: 1 });
            expect(received.body.available).to.be.a("number").and.be.greaterThan(0);
            expect(received.body.notified).to.be.a("number").and.be.greaterThan(0);

            loginAsCustomer("api");
            cy.request("GET", stockAlertEndpoints.notifications).then((inbox) => {
              expect(inbox.status).to.eq(200);
              expect(inbox.body).to.have.all.keys(...notificationsBodyKeys);
              const notice = (
                inbox.body.notifications as {
                  id: string;
                  kind: string;
                  title: string;
                  body: string;
                  sku: string;
                  readAt: string | null;
                  createdAt: string;
                }[]
              ).find((row) => row.sku === sku);
              expect(notice, "back-in-stock notice").to.not.equal(undefined);
              expect(notice).to.have.all.keys(...noticeKeys);
              expect(notice!.id).to.be.a("string").and.not.equal("");
              expect(notice!.createdAt).to.be.a("string").and.not.equal("");
              expect(notice).to.include(backInStockNotice(item.name, sku));
            });
          });
        });
      });
    });
  });
});
