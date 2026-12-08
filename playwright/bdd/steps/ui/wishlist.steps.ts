import { ProductPage } from "../../../pages/product.page";
import { WishlistPage } from "../../../pages/wishlist.page";
import { Then, When } from "./fixtures";

When("they save that product to the wishlist", async function () {
  const product = new ProductPage(this.page);
  await product.goto(this.sku);
  await product.addToWishlist();
});

Then("the save is confirmed", async function () {
  await new ProductPage(this.page).expectWishlistAdded();
});

Then("the wishlist includes that product", async function () {
  const wishlist = new WishlistPage(this.page);
  await wishlist.goto();
  await wishlist.expectItem(this.sku);
});

When("they remove that product from the wishlist", async function () {
  await new WishlistPage(this.page).remove(this.sku);
});

Then("the wishlist no longer includes that product", async function () {
  await new WishlistPage(this.page).expectRemoved(this.sku);
});
