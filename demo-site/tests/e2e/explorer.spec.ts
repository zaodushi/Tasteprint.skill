import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("opening replay explains the workflow and hands off to the Case path", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Standing desk recommendation", level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: /audit/i })).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText(/No live account access|User1|Participant 01/);

  await page.getByRole("button", { name: "Show Request scene" }).click();
  await expect(page.getByText(/I want to assemble my own height-adjustable standing desk/)).toBeVisible();

  await page.getByRole("button", { name: "Show Interpret request scene" }).click();
  await expect(page.getByText("Understanding your request")).toBeVisible();

  await page.getByRole("button", { name: "Show Read profile scene" }).click();
  await expect(page.getByText("tasteprint/user-profile.md")).toBeVisible();
  await expect(page.getByText(/cautious priors grounded in .* approved evidence excerpts/)).toBeVisible();

  await page.getByRole("button", { name: "Show Plan task scene" }).click();
  await expect(page.getByText("references/task-hypotheses.md")).toBeVisible();

  await page.getByRole("button", { name: "Show Load Amazon guide scene" }).click();
  await expect(page.getByText("references/platforms/amazon.md")).toBeVisible();

  await page.getByRole("button", { name: "Show Open Amazon scene" }).click();
  await expect(page.getByText("Opening Amazon")).toBeVisible();

  await page.getByRole("button", { name: "Show Search Amazon scene" }).click();
  await expect(page.getByRole("heading", { name: "Candidate screening" })).toBeVisible();
  await expect(page.locator(".research-result")).toHaveCount(2);

  await page.getByRole("button", { name: "Show Screen candidates scene" }).click();
  await expect(page.locator(".research-result")).toHaveCount(5);
  await expect(page.locator(".research-result .product-visual img")).toHaveCount(5);
  expect(await page.locator(".research-result .product-visual img").evaluateAll((images) =>
    images.every((image) => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0),
  )).toBe(true);

  await page.getByRole("button", { name: "Show Verify products scene" }).click();
  await expect(page.getByText("Key facts verified")).toBeVisible();

  await page.getByRole("button", { name: "Show Compose answer scene" }).click();
  await expect(page.getByText("Composing the recommendation")).toBeVisible();

  await page.getByRole("button", { name: "Show Recommendation scene" }).click();
  await expect(page.getByRole("table", { name: "Recorded five-product recommendation" })).toBeVisible();
  await expect(page.getByText("Five Amazon links verified in the recorded case")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /^Open .* on Amazon$/ })).toHaveCount(5);
  await expect(page.locator(".answer-row:not(.answer-head)")).toHaveCount(5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.getByRole("button", { name: "Explore why these fit" }).click();
  await expect(page).toHaveURL(/view=case/);
  await expect(page.getByRole("heading", { name: "Signals", level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Replay the agent demonstration" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { name: "Standing desk recommendation", level: 1 })).toBeVisible();
});

test("reviewer can traverse the complete recorded case", async ({ page }) => {
  await page.goto("/?view=case");
  await expect(page.getByRole("heading", { name: "Signals", level: 1 })).toBeVisible();

  await page.getByRole("button", { name: "Tasteprint stage" }).click();
  await expect(page).toHaveURL(/stage=tasteprint/);
  await expect(page.getByRole("heading", { name: "Tasteprint", level: 1 })).toBeVisible();

  await page.getByRole("button", { name: "Task stage" }).click();
  await expect(page.getByRole("heading", { name: "Task", level: 1 })).toBeVisible();
  await expect(page.getByText(/I want to assemble my own height-adjustable standing desk/)).toBeVisible();

  await page.getByRole("button", { name: "Results stage" }).click();
  await expect(page.getByRole("heading", { name: "Recorded Top 5" })).toBeVisible();
  await expect(page.locator(".candidate-row")).toHaveCount(5);

  await page.getByRole("button", { name: /Sandbox/ }).click();
  await expect(page.getByRole("heading", { name: "Constraint sandbox" })).toBeVisible();
  await expect(page.getByText(/reranks only the same five recorded candidates/i)).toBeVisible();

  const recording = page.getByRole("link", { name: "Watch demo recording in a new tab" });
  await expect(recording).toHaveAttribute("href", /media\/tasteprint-evidence-demo\.mp4$/);
  await expect(page.getByRole("button", { name: /audit/i })).toHaveCount(0);
});

test("shareable state survives reload and external links are isolated", async ({ page }) => {
  await page.goto("/?stage=results&mode=sandbox&width=170&pc=5&candidate=candidate-topsky");
  await expect(page.getByRole("heading", { name: "Constraint sandbox" })).toBeVisible();
  await page.reload();
  await expect(page).toHaveURL(/width=170/);
  await expect(page).toHaveURL(/pc=5/);

  await page.getByRole("button", { name: "Study replay" }).click();
  await page.locator(".candidate-select").filter({ hasText: "TOPSKY" }).click();
  const amazonLink = page.getByRole("link", { name: /Open historical Amazon link/i });
  await expect(amazonLink).toHaveAttribute("target", "_blank");
  await expect(amazonLink).toHaveAttribute("rel", "noopener noreferrer");
  await expect(amazonLink).toHaveAttribute("referrerpolicy", "no-referrer");
});

test("critical pages have no serious or critical axe violations", async ({ page }) => {
  for (const url of ["/", "/?view=case", "/?stage=results"]) {
    await page.goto(url);
    await page.waitForTimeout(300);
    const results = await new AxeBuilder({ page }).analyze();
    const severe = results.violations.filter(({ impact }) => impact === "critical" || impact === "serious");
    expect(severe, severe.map(({ id, help }) => `${id}: ${help}`).join("\n")).toEqual([]);
  }
});

test("compact inspector behaves as a dismissible modal", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "desktop", "Desktop inspector is a persistent complementary panel.");
  await page.goto("/?view=case");
  const trigger = page.locator(".evidence-select").first();
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Signal details" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("heading", { name: "Signal" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("reduced-motion preference reveals the complete replay without transition time", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("table", { name: "Recorded five-product recommendation" })).toBeVisible();
  const transitionDuration = await page.locator(".final-session-answer").evaluate((element) =>
    getComputedStyle(element).transitionDuration,
  );
  expect(Number.parseFloat(transitionDuration)).toBeLessThanOrEqual(0.001);
});
