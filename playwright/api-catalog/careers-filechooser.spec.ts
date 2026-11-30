import { expect, test } from "@playwright/test";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loginPage } from "./harness";

const here = path.dirname(fileURLToPath(import.meta.url));
const resumeFixture = path.resolve(here, "../../fixtures/resume.txt");

test.describe("FileChooser (careers resume)", () => {
  test("setFiles via filechooser event", async ({ page }) => {
    await loginPage(page);
    const jobs = await page.request.get("/api/jobs");
    expect(jobs.ok()).toBeTruthy();
    const body = await jobs.json();
    const slug = (body.jobs as { slug: string }[])[0]?.slug;
    expect(slug).toBeTruthy();

    await page.goto(`/careers/${slug}`);
    const chooserPromise = page.waitForEvent("filechooser");
    await page.getByTestId("apply-resume").click();
    const chooser = await chooserPromise;
    expect(chooser.isMultiple()).toBeFalsy();
    expect(chooser.page()).toBeTruthy();
    expect(chooser.element()).toBeTruthy();
    await chooser.setFiles(resumeFixture);
  });
});
