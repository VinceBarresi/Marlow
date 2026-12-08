import { expect } from "@playwright/test";
import { CheckoutPage } from "../../../pages/checkout.page";
import { OrderPage } from "../../../pages/order.page";
import { Then, When } from "./fixtures";

When("they check out with the gift message {string}", async function (message: string) {
  const checkout = new CheckoutPage(this.page);
  await checkout.goto();
  await checkout.fillGiftMessage(message);
  await checkout.submit();
  await checkout.expectOnConfirmed();
  this.orderNumber = this.page.url().match(/\/orders\/([^/]+)\/confirmed/)![1];
});

Then("the order shows the gift message {string}", async function (message: string) {
  const order = new OrderPage(this.page);
  await order.goto(this.orderNumber);
  await order.expectGiftMessage(message);
});

Then("they can download the receipt", async function () {
  const download = await new OrderPage(this.page).downloadReceipt();
  expect(download.suggestedFilename()).toMatch(/receipt-/);
});
