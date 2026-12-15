import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { seedPassword, seedUsers } from "../../../../fixtures/seedUsers";
import { stockAlertEndpoints } from "../../../fixtures/endpoints/stockAlertEndpoints";
import {
  backInStockNotice,
  noticeKeys,
  notificationsBodyKeys,
  receiveBodyKeys,
  stockAlertBodyKeys,
  stockAlertWaiting,
} from "../../../fixtures/models/stockAlertModel";
import { cypressCustomer } from "../../../support/login";
import { card, expectKeys, login, shipAddress } from "../../support/api";
import { state } from "../../support/state";

const watchedSku = "BTH-10214";

Given("they are watching a product that is out of stock", () => {
  const who = cypressCustomer("api");
  state.sku = watchedSku;
  cy.request("GET", stockAlertEndpoints.product(watchedSku)).then((productResponse) => {
    expect(productResponse.status).to.eq(200);
    const item = (productResponse.body.product ?? {}) as { name: string; available: number };
    expect(item.available).to.be.a("number");
    state.productName = item.name;
    const watch = () =>
      cy.request("POST", stockAlertEndpoints.alerts, { sku: watchedSku }).then((alert) => {
        expect(alert.status).to.eq(201);
        expectKeys(alert.body, stockAlertBodyKeys);
        expect(alert.body).to.include({ sku: watchedSku, ...stockAlertWaiting });
      });
    if (item.available <= 0) return watch();
    return cy
      .request("PUT", stockAlertEndpoints.cartItems, {
        sku: watchedSku,
        quantity: item.available,
      })
      .then((updated) => {
        expect(updated.status).to.eq(200);
        return cy
          .request("POST", stockAlertEndpoints.checkout, {
            ...shipAddress(who.name),
            card: card(),
            saveCard: false,
          })
          .then((checkout) => {
            expect(checkout.status).to.eq(201);
            expect((checkout.body.order as { status: string }).status).to.eq("paid");
            return watch();
          });
      });
  });
});

When("staff receives that product", () => {
  login(seedUsers.staff.email, seedPassword);
  cy.request("POST", stockAlertEndpoints.receive(state.sku), { quantity: 1 }).then((received) => {
    expect(received.status).to.eq(200);
    expectKeys(received.body, receiveBodyKeys);
    expect(received.body).to.include({ sku: state.sku, received: 1 });
    expect(received.body.available).to.be.greaterThan(0);
    expect(received.body.notified).to.be.greaterThan(0);
  });
});

Then("the customer is notified that it is back in stock", () => {
  const who = cypressCustomer("api");
  login(who.email, who.password);
  cy.request("GET", stockAlertEndpoints.notifications).then((inbox) => {
    expect(inbox.status).to.eq(200);
    expect(Object.keys(inbox.body).sort()).to.deep.equal([...notificationsBodyKeys]);
    const notice = (inbox.body.notifications as Record<string, unknown>[]).find(
      (row) => row.sku === state.sku,
    );
    expect(notice, "back-in-stock notice").to.not.equal(undefined);
    expectKeys(notice!, noticeKeys);
    expect(notice!.id).to.be.a("string").and.not.equal("");
    expect(notice!.createdAt).to.be.a("string");
    expect(notice).to.include(backInStockNotice(state.productName, state.sku));
  });
});
