import { Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { Product } from "../../../pages/product.page";
import { wishlistPage } from "../../../pages/wishlist.page";
import { state } from "../../support/state";

When("they save that product to the wishlist", () => {
  Product.visit(state.sku);
  Product.addToWishlist();
});

Then("the save is confirmed", () => {
  Product.expectWishlistAdded();
});

Then("the wishlist includes that product", () => {
  wishlistPage.visit();
  wishlistPage.expectItem(state.sku);
});

When("they remove that product from the wishlist", () => {
  wishlistPage.remove(state.sku);
});

Then("the wishlist no longer includes that product", () => {
  wishlistPage.expectRemoved(state.sku);
});
