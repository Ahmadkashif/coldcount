import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { checkPage, lastMail, linkIn, newEmail, openMenu, password, signIn, signUp } from "./helpers";

// Each run has its own address, so the sign-up limit does not stop the tests.
test.beforeEach(async ({ context }, info) => {
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.1.${info.workerIndex}.${info.parallelIndex + info.testId.charCodeAt(0) + info.testId.charCodeAt(5)}` });
});

async function download(page: Page, name: string | RegExp) {
  const got = page.waitForEvent("download");
  await page.getByRole("link", { name }).click();
  const file = await got;
  return { name: file.suggestedFilename(), bytes: readFileSync(await file.path()) };
}
/** Loads the made-up file that the page offers. */
async function loadFile(page: Page) {
  const { bytes } = await download(page, "Download a made-up one");
  await page.getByLabel("Probe file", { exact: true }).setInputFiles({ name: "carrier.csv", mimeType: "text/csv", buffer: bytes });
  await page.getByRole("button", { name: "Read the file" }).click();
  await expect(page.getByRole("heading", { name: /217 readings/ })).toBeVisible();
  await checkPage(page);
  await page.getByRole("button", { name: "Count these readings" }).click();
}
async function addContainer(page: Page, number = "CSQU 305438 3") {
  await page.goto("/app/new");
  await page.getByLabel("Container number").fill(number);
  await page.getByLabel("Fruit").selectOption("Mandarin");
  await page.getByLabel("Grown in").fill("Peru");
  await page.getByLabel("Ship docks").fill("2026-09-21T08:00");
  await page.getByLabel("Schedule on the import permit").selectOption("T107-a");
  await page.getByRole("button", { name: "Add container" }).click();
}

test("from sign-up to report and link, then invite, reset, export and delete", async ({ page, browser }) => {
  test.setTimeout(150_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

  const email = await signUp(page);
  await expect(page.getByRole("heading", { name: "Add your first container" })).toBeVisible();
  await addContainer(page);
  await expect(page.getByRole("heading", { name: "Load a probe file for CSQU3054383" })).toBeVisible();
  await loadFile(page);
  await expect(page.locator(".answer")).toHaveText("1 day 14 hours to spare");
  await expect(page.locator(".lanes li")).toHaveText([/Broke Sep 7, counts again/, /Broke Sep 7, counts again/, /Never broke\. Ends Sep 19, in time/]);
  await checkPage(page);

  // Correct the arrival and see the answer change.
  await page.getByRole("link", { name: "Change details" }).click();
  await page.getByLabel("Ship docks").fill("2026-09-19T08:00");
  await checkPage(page);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.locator(".answer")).toHaveText("10 hours short at arrival");

  await page.getByRole("button", { name: "Make a report (PDF)" }).click();
  await expect(page.locator("#report ~ .plainlist li")).toHaveCount(1);
  await page.goto("/app/reports");
  expect((await download(page, /^Download PDF/)).bytes.subarray(0, 5).toString()).toBe("%PDF-");
  await page.getByRole("link", { name: /^Open container/ }).click();
  expect((await download(page, "Hour list (CSV)")).bytes.toString()).toContain("2026-09-07");
  await expect(page.getByLabel(/cold treatment readings/)).toHaveValue(/Probe 3 read up to/);

  // The importer opens the link without an account, until it is switched off.
  await page.getByRole("button", { name: /link/i }).first().click();
  const address = page.locator("[data-part=share] code");
  await expect(address).toHaveText(/\/s\//);
  const link = (await address.textContent())!, other = await browser.newContext(), theirs = await other.newPage();
  await theirs.goto(link);
  await expect(theirs.getByRole("heading", { name: "CSQU 305438 3" })).toBeVisible();
  await expect(theirs.locator(".answer")).toHaveText("10 hours short at arrival");
  await expect(theirs.getByRole("button", { name: /save|delete|remove/i })).toHaveCount(0);
  await checkPage(theirs);

  await page.getByLabel("What the officer decided").selectOption("rejected");
  await page.getByLabel("Officer or office").fill("Port office");
  await page.getByRole("button", { name: "Save the decision" }).click();
  await expect(page.getByText("Not accepted by Port office.")).toBeVisible();

  await openMenu(page);
  await page.getByRole("link", { name: "Files" }).click();
  await page.waitForURL("**/app/files");
  await page.getByLabel("File").setInputFiles({ name: "permit.csv", mimeType: "text/csv", buffer: Buffer.from("item,schedule\npermit,T107-a\n") });
  await page.getByRole("button", { name: "Upload" }).click();
  expect((await download(page, "permit.csv")).name).toBe("permit.csv");
  await checkPage(page);

  // Invite a colleague, who joins from the link in the message.
  const guest = newEmail("guest");
  await openMenu(page);
  await page.getByRole("link", { name: "Workspace" }).click();
  await page.getByLabel("Email of the person to invite").fill(guest);
  await page.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(page.getByText(guest)).toBeVisible();
  
  await theirs.goto(linkIn(lastMail(guest)));
  await expect(theirs.getByRole("heading", { name: "Join Valle Export" })).toBeVisible();
  await checkPage(theirs);
  await theirs.getByLabel("Your name").fill("Guest");
  await theirs.getByLabel("Password").fill(password);
  await theirs.getByRole("button", { name: "Create account and join" }).click();
  await expect(theirs.getByRole("heading", { name: /containers? need|on course/ })).toBeVisible();
  await theirs.goto("/app/settings");
  await expect(theirs.getByRole("button", { name: "Delete workspace" })).toHaveCount(0); await expect(theirs.getByText("An owner can change it.")).toBeVisible();
  await other.close();

  // Forget the password, reset it from the message, and find the work still there.
  await openMenu(page);
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/");
  await page.goto("/forgot");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send me a link" }).click();
  await expect(page.getByText("a link is on its way")).toBeVisible();
  await page.goto(linkIn(lastMail(email)));
  await page.getByLabel("New password").fill("a brand new password");
  await page.getByRole("button", { name: "Save new password" }).click();
  await page.waitForURL("**/sign-in?reset=1");
  await signIn(page, email, "a brand new password");
  await expect(page.getByRole("heading", { name: /containers? need|on course/ })).toBeVisible();

  await page.goto("/app/history");
  await expect(page.getByText(/recorded an officer's decision/).first()).toBeVisible();
  await checkPage(page);
  // The zone came from the browser when the workspace was made.
  await page.goto("/app/settings"); const zone = page.getByRole("combobox", { name: "Time zone" }); await expect(zone).toHaveValue(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone));
  await zone.selectOption("America/Los_Angeles"); await page.getByRole("button", { name: "Save time zone" }).click(); await expect(page.getByText("Saved.")).toBeVisible(); await page.reload(); await expect(zone).toHaveValue("America/Los_Angeles");
  expect((await download(page, "Download everything")).name).toMatch(/\.zip$/);
  await page.getByRole("button", { name: "Delete workspace" }).click();
  await page.getByRole("button", { name: "Yes, delete workspace" }).click();
  await page.waitForURL("**/welcome");
  expect((await page.goto(link))!.status()).toBe(404);
  // The browser reports that last 404 itself.
  expect(errors.filter((e) => !/404/.test(e))).toEqual([]);
});

test("a file that could be read two ways is asked about, and a wrong file can be removed", async ({ page }) => {
  await signUp(page);
  await addContainer(page);
  await page.getByText("Or paste the rows").click();
  await page.getByLabel("Rows, with the column titles on top").fill("When\tTop\tMiddle\tDoor\n03/04/2026 01:00\t18\t18\t18\n03/04/2026 02:00\t18\t18\t18\n");
  await page.getByRole("button", { name: "Read the file" }).click();
  await expect(page.getByRole("heading", { name: "One thing to settle first" })).toBeVisible();
  for (const name of ["Top: 18", "Middle: 18", "Door: 18"]) { const box = page.getByLabel(name); await box.check(); }
  await checkPage(page);
  await page.getByRole("button", { name: "They are °C" }).click();
  await page.getByRole("button", { name: "The day", exact: true }).click();
  await expect(page.getByRole("heading", { name: /^2 readings, .*Apr 3/ })).toBeVisible();
  await page.getByRole("button", { name: "Count these readings" }).click();
  await expect(page.locator(".answer")).toBeVisible();
  await page.getByRole("button", { name: "Remove" }).click();
  await page.getByRole("button", { name: /^Yes/ }).click();
  await expect(page.locator(".answer")).toHaveText("No readings yet");
});

test("other countries are refused, and a mistyped number is caught", async ({ page }) => {
  await signUp(page);
  await addContainer(page, "CSQU 305438 4");
  await expect(page.getByRole("alert").filter({ hasText: "last digit doesn't fit" })).toBeVisible();
  await page.getByLabel("Container number").fill("CSQU3054383");
  await page.getByLabel("Going to").selectOption("Japan");
  await page.getByRole("button", { name: "Add container" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "only know the United States rules" })).toBeVisible();
});

test("try the sample without an account", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/");
  await page.getByRole("button", { name: "Try it with sample data" }).click();
  await page.waitForURL("**/app");
  await expect(page.getByText("This is sample data")).toBeVisible();
  await expect(page.locator(".board li")).toHaveCount(7);
  const all = await page.locator(".board a").evaluateAll((a) => a.map((x) => x.getAttribute("href")!));
  for (const path of ["/app", ...all, `${all[0]}/load`, `${all[0]}/edit`, "/app/new", "/app/reports", "/app/files", "/app/history", "/app/settings"]) { await page.goto(path); await checkPage(page); }
  await page.goto("/app/reports");
  await expect(page.locator(".plainlist li")).toHaveCount(3);
  const got = page.waitForEvent("download");
  await page.getByRole("link", { name: /^Download PDF/ }).first().click();
  expect(readFileSync(await (await got).path()).subarray(0, 5).toString()).toBe("%PDF-");
});

test("the visitor turns the chart, and the warm day costs two counts but not the third", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Count a container free" }).first()).toBeInViewport({ ratio: 1 });
  const slider = page.getByLabel(/^Turn the chart/), said = page.locator(".verdict");
  await expect(said).toContainText("1 day 14 hours to spare");
  await expect(said).toContainText("36 °F held");
  await slider.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowLeft");
  await expect(said).toContainText("Fastest line now: 34 °F");
  await checkPage(page);
  await page.goto("/pricing");
  const boxes = page.getByLabel(/^Containers you load/);
  await expect(page.locator(".sum")).toContainText("$149");
  await boxes.focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
  await expect(page.locator(".sum")).toContainText("$449");
});

test("the menu takes one row", async ({ page }) => {
  for (const path of ["/", "/app"]) {
    if (path === "/app") { await page.goto("/"); await page.getByRole("button", { name: "Try it with sample data" }).click(); await page.waitForURL("**/app"); } else await page.goto(path);
    expect((await page.locator("header").first().boundingBox())!.height).toBeLessThan(80);
    await openMenu(page);
    await checkPage(page);
  }
});

test("wrong password says so", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("nobody@example.com");
  await page.getByLabel("Password").fill("not the password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password" })).toBeVisible();
});

test("a visitor can send a message", async ({ page }) => {
  await page.goto("/contact");
  await page.getByLabel(/name/i).first().fill("Visitor");
  await page.getByLabel(/email/i).first().fill("visitor@example.com");
  await page.locator("textarea").fill("Does this read our carrier's file?");
  await page.locator("form button[type=submit]").click();
  await expect(page.getByRole("status")).not.toHaveText("");
});

test("every page is accessible and fits the screen, and its links work", async ({ page, request }) => {
  test.setTimeout(120_000);
  const links = new Set<string>();
  for (const path of ["/", "/how-it-works", "/pricing", "/method", "/help", "/contact", "/privacy", "/terms", "/sign-up", "/sign-in", "/forgot", "/reset", "/no-such-page"]) {
    await page.goto(path); await checkPage(page);
    for (const h of await page.locator("a[href^='/']").evaluateAll((a) => a.map((x) => x.getAttribute("href")!))) links.add(h.split("#")[0]);
  }
  for (const l of [...links, "/sitemap.xml", "/robots.txt", "/share.png"].filter(Boolean)) expect((await request.get(l)).status(), l).toBeLessThan(400);
  await signUp(page);
  for (const path of ["/app", "/app/new", "/app/reports", "/app/files", "/app/history", "/app/settings", "/app/account"]) { await page.goto(path); await checkPage(page); }
});
