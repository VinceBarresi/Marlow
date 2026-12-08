import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect } from "@playwright/test";
import { Then, When } from "./fixtures";

const publicPhotoSku = "BED-10332";
const alarmClockSku = "BED-10331";
const alarmClockImage = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../../fixtures/images/black-analog-alarm-clock.jpg",
);

let uploadedImageId = "";
let uploadedImageUrl = "";

When("they look at a product that has a photo", async function () {
  this.sku = publicPhotoSku;
  const response = await this.request.get(`/api/products/${encodeURIComponent(publicPhotoSku)}`);
  expect(response.status()).toBe(200);
  const product = (await response.json()).product as { imageUrl?: string | null };
  expect(product.imageUrl).toMatch(/^\/api\/images\//);
  uploadedImageUrl = product.imageUrl!;
});

Then("anyone can view that photo", async function () {
  const anon = await this.playwright.request.newContext({ baseURL: this.baseURL });
  this.anon = anon;
  const image = await anon.get(uploadedImageUrl);
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toMatch(/^image\//);
  expect((await image.body()).byteLength).toBeGreaterThan(0);
});

When("they add a photo of the Black Analog Alarm Clock", async function () {
  const buffer = readFileSync(alarmClockImage);
  expect(buffer.byteLength).toBeGreaterThan(10_000);
  const upload = await this.request.post(
    `/api/products/${encodeURIComponent(alarmClockSku)}/image`,
    {
      multipart: {
        file: {
          name: "black-analog-alarm-clock.jpg",
          mimeType: "image/jpeg",
          buffer,
        },
      },
    },
  );
  expect(upload.status()).toBe(201);
  const body = await upload.json();
  expect(body.image).toMatchObject({
    sku: alarmClockSku,
    contentType: "image/jpeg",
    isPrimary: true,
  });
  expect(body.image.imageUrl).toMatch(/^\/api\/images\//);
  expect(body.image.byteSize).toBe(buffer.byteLength);
  uploadedImageId = body.image.id as string;
  uploadedImageUrl = body.image.imageUrl as string;
});

Then("that photo is shown on the product", async function () {
  const image = await this.request.get(uploadedImageUrl);
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toMatch(/image\/jpeg/);
  const buffer = readFileSync(alarmClockImage);
  expect((await image.body()).byteLength).toBe(buffer.byteLength);

  const response = await this.request.get(`/api/products/${encodeURIComponent(alarmClockSku)}`);
  expect(response.status()).toBe(200);
  const product = (await response.json()).product as { name: string; imageUrl?: string | null };
  expect(product.name).toBe("Black Analog Alarm Clock");
  expect(product.imageUrl).toBe(uploadedImageUrl);
});

When("they remove the photo of the Black Analog Alarm Clock", async function () {
  expect(uploadedImageId).not.toEqual("");
  const deleted = await this.request.delete(
    `/api/products/${encodeURIComponent(alarmClockSku)}/image/${encodeURIComponent(uploadedImageId)}`,
  );
  expect(deleted.status()).toBe(200);
  expect(await deleted.json()).toMatchObject({ id: uploadedImageId, deleted: true });
});

Then("that photo is no longer shown", async function () {
  const gone = await this.request.get(uploadedImageUrl);
  expect(gone.status()).toBe(404);
  const response = await this.request.get(`/api/products/${encodeURIComponent(alarmClockSku)}`);
  expect(response.status()).toBe(200);
  const product = (await response.json()).product as {
    imageId?: string | null;
    imageUrl?: string | null;
  };
  expect(product.imageId).toBeNull();
  expect(product.imageUrl).toBeNull();
});

When("they try to add a product photo", async function () {
  const buffer = readFileSync(alarmClockImage);
  this.last = await this.request.post(`/api/products/${encodeURIComponent(alarmClockSku)}/image`, {
    multipart: {
      file: {
        name: "black-analog-alarm-clock.jpg",
        mimeType: "image/jpeg",
        buffer,
      },
    },
  });
});

Then("the photo change is refused", async function () {
  expect(this.last!.status()).toBe(403);
  expect(await this.last!.json()).toHaveProperty("error");
});
