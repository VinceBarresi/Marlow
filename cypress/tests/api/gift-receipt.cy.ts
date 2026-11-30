import { loginEndpoints } from "../../fixtures/endpoints/loginEndpoints";

const expYear = new Date().getFullYear() + 2;

describe("gift message + receipt API", () => {
  it("stores giftMessage and serves a receipt download", () => {
    cy.request("POST", loginEndpoints.login, {
      email: "customer@marlow.test",
      password: "datalab",
    });
    cy.request("GET", "/api/products").then((products) => {
      const product = (products.body.products as { sku: string; available: number }[]).find(
        (row) => row.available > 0,
      );
      expect(product).to.not.equal(undefined);
      cy.request("PUT", "/api/cart/items", { sku: product!.sku, quantity: 1 });
      cy.request("POST", "/api/checkout", {
        fulfillment: "ship",
        shipName: "Mina Adler",
        shipLine1: "100 Congress Ave",
        shipCity: "Austin",
        shipRegion: "TX",
        shipPostalCode: "78701",
        giftMessage: "Happy birthday",
        card: { number: "4242424242424242", expMonth: 12, expYear, cvc: "123" },
        saveCard: false,
      }).then((checkout) => {
        expect(checkout.status).to.eq(201);
        const number = checkout.body.order.number as string;
        cy.request("GET", `/api/orders/${number}`).then((detail) => {
          expect(detail.status).to.eq(200);
          expect(detail.body.order.giftMessage).to.eq("Happy birthday");
        });
        cy.request("GET", `/api/orders/${number}/receipt`).then((receipt) => {
          expect(receipt.status).to.eq(200);
          expect(receipt.headers["content-disposition"]).to.match(/attachment/);
          expect(String(receipt.body)).to.match(/Gift message: Happy birthday/);
        });
      });
    });
  });
});
