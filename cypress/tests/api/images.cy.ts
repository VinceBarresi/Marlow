describe("product images API", () => {
  const alarmClockSku = "BED-10331";
  const otherSku = "BED-10332";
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

  const login = (email: string) =>
    cy
      .request("POST", "/api/login", { email, password: "datalab" })
      .its("status")
      .should("eq", 200);

  function uploadAlarmClockJpeg() {
    return cy.readFile(alarmClockImage, null).then((file) => {
      const bytes = file instanceof Uint8Array ? file : new Uint8Array(file as ArrayBuffer);
      return cy.window().then(async (win) => {
        const form = new win.FormData();
        form.set(
          "file",
          new win.Blob([bytes.slice()], { type: "image/jpeg" }),
          "black-analog-alarm-clock.jpg",
        );
        const response = await win.fetch(
          `/api/products/${encodeURIComponent(alarmClockSku)}/image`,
          { method: "POST", body: form, credentials: "include" },
        );
        const text = await response.text();
        let body: UploadBody = {};
        if (text) {
          try {
            body = JSON.parse(text) as UploadBody;
          } catch {
            body = {};
          }
        }
        return { status: response.status, body };
      });
    });
  }

  it("includes imageUrl on products and serves public image bytes", () => {
    login("customer@marlow.test");
    cy.request("GET", `/api/products/${encodeURIComponent(otherSku)}`).then((response) => {
      expect(response.status).to.eq(200);
      expect(response.body.product.imageUrl).to.match(/^\/api\/images\//);
      cy.clearCookies();
      cy.request({
        method: "GET",
        url: response.body.product.imageUrl,
        encoding: "binary",
      }).then((image) => {
        expect(image.status).to.eq(200);
        expect(image.headers["content-type"]).to.match(/^image\//);
        expect(image.body.length).to.be.greaterThan(0);
      });
    });
  });

  it("staff uploads the Black Analog Alarm Clock catalog JPEG", () => {
    login("staff@marlow.test");
    cy.readFile(alarmClockImage, null).then((file) => {
      const bytes = file instanceof Uint8Array ? file : new Uint8Array(file as ArrayBuffer);
      expect(bytes.byteLength).to.be.greaterThan(10_000);

      uploadAlarmClockJpeg().then((upload) => {
        expect(upload.status).to.eq(201);
        expect(upload.body.image).to.include({
          sku: alarmClockSku,
          contentType: "image/jpeg",
          isPrimary: true,
        });
        expect(upload.body.image!.imageUrl).to.match(/^\/api\/images\//);
        expect(upload.body.image!.byteSize).to.eq(bytes.byteLength);

        uploadedImageId = upload.body.image!.id;
        uploadedImageUrl = upload.body.image!.imageUrl;

        cy.request({
          method: "GET",
          url: uploadedImageUrl,
          encoding: "binary",
        }).then((served) => {
          expect(served.status).to.eq(200);
          expect(served.headers["content-type"]).to.match(/image\/jpeg/);
          expect(served.body.length).to.eq(bytes.byteLength);
        });

        cy.request("GET", `/api/products/${encodeURIComponent(alarmClockSku)}`).then((product) => {
          expect(product.status).to.eq(200);
          expect(product.body.product.name).to.eq("Black Analog Alarm Clock");
          expect(product.body.product.imageUrl).to.eq(uploadedImageUrl);
        });
      });
    });
  });

  it("staff removes the uploaded Black Analog Alarm Clock image", () => {
    expect(uploadedImageId).to.not.equal("");
    login("staff@marlow.test");
    cy.request(
      "DELETE",
      `/api/products/${encodeURIComponent(alarmClockSku)}/image/${encodeURIComponent(uploadedImageId)}`,
    ).then((deleted) => {
      expect(deleted.status).to.eq(200);
      expect(deleted.body).to.deep.include({ id: uploadedImageId, deleted: true });
    });

    cy.request({
      method: "GET",
      url: uploadedImageUrl,
      failOnStatusCode: false,
      encoding: "binary",
    }).then((image) => {
      expect(image.status).to.eq(404);
    });

    cy.request("GET", `/api/products/${encodeURIComponent(alarmClockSku)}`).then((product) => {
      expect(product.status).to.eq(200);
      expect(product.body.product.imageId).to.eq(null);
      expect(product.body.product.imageUrl).to.eq(null);
    });
  });

  it("rejects customer image uploads", () => {
    login("customer@marlow.test");
    uploadAlarmClockJpeg().then((response) => {
      expect(response.status).to.eq(403);
      expect(response.body).to.have.property("error");
    });
  });
});
