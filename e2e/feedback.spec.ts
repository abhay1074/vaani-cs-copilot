import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("add feedback, export the product note, and close the loop", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());

  await page.goto("/accounts/sample-motors");
  await page.getByRole("button", { name: "Reset demo data" }).click();
  await expect(page.getByText("Demo data reset.")).toBeVisible();

  await page.getByRole("link", { name: "Add feedback" }).click();
  await expect(page.getByLabel("Account", { exact: true })).toHaveValue("sample-motors");
  await page.getByLabel("What they said").fill("The reply comes a beat too late.");
  await page.getByLabel("Who said it").fill("Showroom manager");
  await page.getByRole("button", { name: "Add feedback" }).click();
  await expect(page.getByText("Choose one of the options.")).toBeVisible();
  await page.getByLabel("Theme").selectOption("Latency");
  await page.getByRole("button", { name: "Add feedback" }).click();
  await expect(page.getByText("Feedback added.")).toBeVisible();

  const latency = page.getByRole("region", { name: "Latency" });
  await expect(latency).toContainText("3 accounts, 3 mentions, 3 still open. 7,635 calls last week");

  await latency.getByText("Product note for Latency").click();
  const download = page.waitForEvent("download");
  await latency.getByRole("button", { name: "Download as markdown" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("feedback-latency.md");
  const note = await readFile(await file.path(), "utf8");
  expect(note).toContain("- Accounts affected: 3");
  expect(note).toContain('> "The reply comes a beat too late."');

  // Closing the loop: shipped is not done until the customer is told.
  const untold = page.getByText("1 item has shipped, but the customer has not been told yet.");
  await expect(untold).toBeVisible();
  const status = page.getByLabel('Status of "I need the promised payment dates in a file I can sort."');
  await status.selectOption("Told the customer");
  await expect(page.getByText("Saved.")).toBeVisible();
  await expect(untold).toHaveCount(0);
  await page.reload();
  await expect(status).toHaveValue("Told the customer");

  await page.getByRole("link", { name: "About" }).click();
  await expect(page.getByRole("heading", { name: "About this demo" })).toBeVisible();
  expect(errors).toEqual([]);
});
