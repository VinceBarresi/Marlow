import { Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { state } from "../../support/state";

const publicPhotoSku = "BED-10332";
const alarmClockSku = "BED-10331";
const alarmClockImage = "fixtures/images/black-analog-alarm-clock.jpg";

let uploadedImageId = "";
let uploadedImageUrl = "";

type UploadBody = {
  image?: {
    id: string;
    imageUrl: string;
    byteSize: number;
    sku: string;
    contentType: string;
    isPrimary: boolean;
  };
  error?: string;
};

function alarmClockBytes(): Cypress.Chainable<Uint8Array> {
  return cy.readFile(alarmClockImage, null).then((file) => {
    const bytes = file instanceof Uint8Array ? file : new Uint8Array(file as ArrayBuffer);
    return bytes;
  });
}

function uploadAlarmClock(): Cypress.Chainable<{
  status: number;
  body: UploadBody;
  byteLength: number;
}> {
  return alarmClockBytes().then((bytes) => {
    return cy.window().then(async (win) => {
      const form = new win.FormData();
      form.set(
        "file",
        new win.Blob([bytes.slice()], { type: "image/jpeg" }),
        "black-analog-alarm-clock.jpg",
      );
      const response = await win.fetch(`/api/products/${encodeURIComponent(alarmClockSku)}/image`, {
        method: "POST",
        body: form,
        credentials: "include",
      });
      const text = await response.text();
      let body: UploadBody = {};
      if (text) {
        try {
          body = JSON.parse(text) as UploadBody;
        } catch {
          body = {};
        }
      }
      return { status: response.status, body, byteLength: bytes.byteLength };
    });
  });
}

When("they look at a product that has a photo", () => {
  state.sku = publicPhotoSku;
  cy.request("GET", `/api/products/${encodeURIComponent(publicPhotoSku)}`).then((response) => {
    expect(response.status).to.eq(200);
    const product = response.body.product as { imageUrl?: string | null };
    expect(product.imageUrl).to.match(/^\/api\/images\//);
    uploadedImageUrl = product.imageUrl!;
  });
});

Then("anyone can view that photo", () => {
  cy.clearCookies();
  cy.request({ method: "GET", url: uploadedImageUrl, encoding: "binary" }).then((image) => {
    expect(image.status).to.eq(200);
    expect(String(image.headers["content-type"])).to.match(/^image\//);
    expect(String(image.body).length).to.be.greaterThan(0);
  });
});

When("they add a photo of the Black Analog Alarm Clock", () => {
  alarmClockBytes().then((bytes) => {
    expect(bytes.byteLength).to.be.greaterThan(10_000);
  });
  uploadAlarmClock().then((upload) => {
    expect(upload.status).to.eq(201);
    expect(upload.body.image).to.include({
      sku: alarmClockSku,
      contentType: "image/jpeg",
      isPrimary: true,
    });
    expect(upload.body.image!.imageUrl).to.match(/^\/api\/images\//);
    expect(upload.body.image!.byteSize).to.eq(upload.byteLength);
    uploadedImageId = upload.body.image!.id;
    uploadedImageUrl = upload.body.image!.imageUrl;
  });
});

Then("that photo is shown on the product", () => {
  cy.request({ method: "GET", url: uploadedImageUrl, encoding: "binary" }).then((image) => {
    expect(image.status).to.eq(200);
    expect(String(image.headers["content-type"])).to.match(/image\/jpeg/);
    cy.readFile(alarmClockImage, null).then((file) => {
      const bytes = file instanceof Uint8Array ? file : new Uint8Array(file as ArrayBuffer);
      expect(String(image.body).length).to.eq(bytes.byteLength);
    });
  });
  cy.request("GET", `/api/products/${encodeURIComponent(alarmClockSku)}`).then((response) => {
    expect(response.status).to.eq(200);
    const product = response.body.product as { name: string; imageUrl?: string | null };
    expect(product.name).to.eq("Black Analog Alarm Clock");
    expect(product.imageUrl).to.eq(uploadedImageUrl);
  });
});

When("they remove the photo of the Black Analog Alarm Clock", () => {
  expect(uploadedImageId).to.not.equal("");
  cy.request(
    "DELETE",
    `/api/products/${encodeURIComponent(alarmClockSku)}/image/${encodeURIComponent(uploadedImageId)}`,
  ).then((deleted) => {
    expect(deleted.status).to.eq(200);
    expect(deleted.body).to.include({ id: uploadedImageId, deleted: true });
  });
});

Then("that photo is no longer shown", () => {
  cy.request({
    method: "GET",
    url: uploadedImageUrl,
    failOnStatusCode: false,
    encoding: "binary",
  }).then((gone) => {
    expect(gone.status).to.eq(404);
  });
  cy.request("GET", `/api/products/${encodeURIComponent(alarmClockSku)}`).then((response) => {
    expect(response.status).to.eq(200);
    const product = response.body.product as { imageId?: string | null; imageUrl?: string | null };
    expect(product.imageId).to.eq(null);
    expect(product.imageUrl).to.eq(null);
  });
});

When("they try to add a product photo", () => {
  uploadAlarmClock().then((upload) => {
    state.last = { status: upload.status, body: upload.body } as Cypress.Response<
      Record<string, unknown>
    >;
  });
});

Then("the photo change is refused", () => {
  expect(state.last?.status).to.eq(403);
  expect(state.last?.body).to.have.property("error");
});
