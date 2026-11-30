import { wishlistEndpoints } from "../../fixtures/endpoints/wishlistEndpoints";
import type { WishlistResponseModel } from "../../fixtures/models/wishlistModel";
import { loginAsCustomer } from "../../support/login";
import { seedPassword, seedUsers } from "../../../fixtures/seedUsers";

describe("wishlist API", () => {
  it("lets a customer add and remove an item", () => {
    loginAsCustomer("api");
    cy.request("GET", "/api/products").then((products) => {
      expect(products.status).to.eq(200);
      const product = (products.body.products as { sku: string; available: number }[]).find(
        (row) => row.available > 0,
      );
      expect(product).to.not.equal(undefined);
      const sku = product!.sku;

      cy.request("PUT", wishlistEndpoints.items, { sku }).then((put) => {
        expect(put.status).to.eq(200);
        expect(put.body).to.include({ ok: true, sku });
      });

      cy.request("GET", wishlistEndpoints.wishlist).then((list) => {
        expect(list.status).to.eq(200);
        const body = list.body as WishlistResponseModel;
        expect(body).to.have.all.keys("items", "total");
        expect(body.items.map((item) => item.sku)).to.include(sku);
      });

      cy.request("DELETE", wishlistEndpoints.item(sku)).then((del) => {
        expect(del.status).to.eq(200);
        expect(del.body).to.deep.include({ ok: true });
      });
    });
  });

  it("rejects staff", () => {
    cy.request("POST", "/api/login", {
      email: seedUsers.staff.email,
      password: seedPassword,
    });
    cy.request({ url: wishlistEndpoints.wishlist, failOnStatusCode: false }).then((response) => {
      expect(response.status).to.eq(403);
      expect(response.body).to.have.key("error");
    });
  });
});
