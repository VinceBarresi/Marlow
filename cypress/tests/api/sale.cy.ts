import { loginEndpoints } from "../../fixtures/endpoints/loginEndpoints";
import { saleEndpoints } from "../../fixtures/endpoints/saleEndpoints";
import type { SaleResponseModel } from "../../fixtures/models/saleModel";

describe("sale API", () => {
  it("returns active, endsAt, and label", () => {
    cy.request("POST", loginEndpoints.login, {
      email: "customer@marlow.test",
      password: "datalab",
    });
    cy.request("GET", saleEndpoints.sale).then((response) => {
      expect(response.status).to.eq(200);
      const body = response.body as SaleResponseModel;
      expect(body).to.have.all.keys("active", "endsAt", "label");
      expect(body.active).to.be.a("boolean");
      expect(body.endsAt).to.be.a("string").and.not.equal("");
      expect(body.label).to.be.a("string").and.not.equal("");
      expect(Number.isNaN(Date.parse(body.endsAt))).to.eq(false);
    });
  });
});
