import { expect, test } from "@playwright/test";

// The main flow: see who needs attention, draft a message, mark it as sent,
// then raise an issue and track it.
test("check in with the riskiest account, then raise an issue", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());

  await page.goto("/");
  await expect(page.getByText("Sample data. Everything here is made up for this demo.")).toBeVisible();
  await page.getByRole("button", { name: "Reset demo data" }).click();
  await expect(page.getByText("Demo data reset.")).toBeVisible();

  const priorities = page.getByRole("region", { name: "Today's priorities" });
  await expect(priorities.getByRole("listitem")).toHaveCount(3);
  await priorities.getByRole("link", { name: "1. Sample Admissions Co" }).click();
  await expect(page.getByText("30 of 100")).toBeVisible();
  await expect(page.getByText("12 days ago", { exact: true })).toBeVisible();

  // Draft: edits survive a change of tone and back.
  await page.getByRole("link", { name: "Draft check-in message" }).click();
  const message = page.getByLabel("Message", { exact: true });
  await expect(message).toHaveValue(/29% of calls were passed to someone/);
  await message.fill("My own words");
  await page.getByText("Formal", { exact: true }).click();
  await expect(message).toHaveValue(/^Dear Sample Admissions Co team/);
  await page.getByText("Friendly", { exact: true }).click();
  await expect(message).toHaveValue("My own words");
  await page.getByRole("button", { name: "Undo my edits" }).click();
  await expect(message).toHaveValue(/^Hi Sample Admissions Co team/);

  await page.getByRole("button", { name: "Copy message" }).click();
  await expect(page.getByText("Copied.")).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.replaceAll("\r\n", "\n")).toBe(await message.inputValue());

  // An empty summary is refused, and nothing typed is lost.
  await page.getByLabel("Summary").fill("");
  await page.getByLabel("Next step").fill("Call on Friday");
  await page.getByRole("button", { name: "Mark as sent" }).click();
  await expect(page.getByText("Write what you talked about.")).toBeVisible();
  await expect(page.getByLabel("Summary")).toBeFocused();
  await expect(page.getByLabel("Next step")).toHaveValue("Call on Friday");
  await page.getByLabel("Summary").fill("Asked about handoffs");
  await page.getByRole("button", { name: "Mark as sent" }).click();

  // Marked as sent: logged, days reset, score up, off today's list.
  await expect(page.getByText("Check-in saved. Last check-in is now: today.")).toBeVisible();
  await expect(page.getByText("40 of 100")).toBeVisible();
  await expect(page.getByText("Asked about handoffs")).toBeVisible();
  await page.getByRole("link", { name: "Back to all accounts" }).click();
  await expect(priorities.getByRole("link", { name: "1. Sample Insurance Desk" })).toBeVisible();
  await expect(priorities.getByText("Sample Admissions Co")).toHaveCount(0);

  // Raise an issue, get the note, track it to the end.
  await page.goto("/accounts/sample-realty");
  await page.getByRole("link", { name: "Raise an issue for engineering" }).click();
  await expect(page.getByLabel("Account", { exact: true })).toHaveValue("sample-realty");
  await page.getByLabel("Severity").selectOption("high");
  await page.getByLabel("What the customer saw").fill("Bookings are missing");
  await page.getByLabel("Example call IDs").fill("DEMO-1, DEMO-2");
  await page.getByRole("button", { name: "Create issue note" }).click();
  await expect(page.getByText("Write what you checked, even if it was only one call.")).toBeVisible();
  await expect(page.getByLabel("Severity")).toHaveValue("high");
  await page.getByLabel("What you already checked").fill("Two calls");
  await page.getByRole("button", { name: "Create issue note" }).click();

  const note = page.locator("pre");
  await expect(note).toContainText("Account: Sample Realty Group (Outbound sales)");
  await expect(note).toContainText("Example call IDs: DEMO-1, DEMO-2");
  await expect(note).toContainText("Status: New");
  await page.getByLabel("Status").selectOption("Confirmed with customer");
  await page.getByRole("button", { name: "Save status" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await expect(note).toContainText("Status: Confirmed with customer");
  await page.getByRole("link", { name: "Back to all issues" }).click();
  await expect(page.getByRole("heading", { name: "Confirmed with the customer (2)" })).toBeVisible();

  expect(errors).toEqual([]);
});
