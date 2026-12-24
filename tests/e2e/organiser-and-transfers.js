const { chromium } = require("playwright");
const B = process.env.E2E_BASE_URL ?? "http://localhost:3100";

// The event page shows either the catalogue ticket panel (+/- steppers) or, before the catalogue
// refreshes, the plain database page (number inputs). Support both.
async function pickTickets(page, name, n) {
  const input = page.locator(`input[aria-label="Quantity of ${name}"]`);
  if (await input.count()) { await input.fill(String(n)); await page.click('button:has-text("Continue")'); return; }
  for (let i = 0; i < n; i++) await page.click(`button[aria-label="Increase: ${name}"]`);
  await page.locator('aside button[type="button"]:not([aria-label])').last().click();
}
const shots = (process.env.E2E_SHOTS ?? "e2e-shots") + "/"; require("fs").mkdirSync(shots, { recursive: true });
const errors = [];
async function newUser(browser, email, vp = { width: 1280, height: 900 }) {
  const ctx = await browser.newContext({ viewport: vp });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${email}: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`${email} console: ${m.text()} @ ${page.url()}`); });
  page.on("dialog", (d) => d.accept());
  await page.goto(`${B}/sign-in?next=/account`);
  await page.fill('input[name="email"]', email);
  await page.click('button:has-text("Email me a code")');
  await page.waitForURL(/step=code/);
  const code = (await page.locator("strong.tabular-nums").textContent()).trim();
  await page.fill('input[name="code"]', code);
  await page.click('button:has-text("Sign in")');
  await page.waitForURL(/\/account/);
  return page;
}
const flash = async (p) => (await p.locator('[role="status"], [role="alert"]:not(#__next-route-announcer__)').allTextContents()).join(" | ");
(async () => {
  const browser = await chromium.launch();
  const step = (s) => console.log("•", s);

  // Organiser creates an event
  const org = await newUser(browser, "organiser@demo.aisleandarena.test");
  await org.goto(`${B}/organiser/sample-nairobi-sound-society/events/new`);
  await org.fill('input[name="title"]', "Rooftop Jazz Evening");
  await org.fill('input[name="capacity"]', "120");
  await org.fill('input[name="starts_at"]', "2027-04-10T19:00");
  await org.fill('input[name="ends_at"]', "2027-04-10T23:00");
  await org.fill('input[name="venue"]', "Skyline Terrace");
  await org.fill('input[name="summary"]', "An intimate evening of live jazz above the city lights.");
  await org.click('button:has-text("Create draft")');
  await org.waitForURL(/events\/[0-9a-f-]{36}/);
  const evUrl = org.url().split("?")[0];
  step("event draft: " + (await flash(org)));
  await org.goto(evUrl + "?tab=tickets");
  await org.fill('input[name="name"]', "General admission");
  await org.fill('input[name="price"]', "1500");
  await org.fill('input[name="capacity"]', "100");
  await org.click('button:has-text("Add ticket type")');
  await org.waitForURL(/ok=/);
  await org.goto(evUrl + "?tab=tickets");
  await org.fill('input[name="name"]', "Free student pass");
  await org.fill('input[name="price"]', "0");
  await org.fill('input[name="capacity"]', "20");
  await org.click('button:has-text("Add ticket type")');
  await org.waitForURL(/ok=/);
  await org.goto(evUrl + "?tab=overview");
  await org.click('button:has-text("Submit for review")');
  await org.waitForURL(/ok=|error=/);
  step("submit: " + (await flash(org)));
  await org.goto(evUrl + "?tab=tickets");
  await org.screenshot({ path: shots + "11-event-builder.png", fullPage: true });

  // Ops approves
  const ops = await newUser(browser, "ops@demo.aisleandarena.test");
  await ops.goto(`${B}/admin/events`);
  const card = ops.locator("form", { has: ops.locator('button:has-text("Approve & publish")') }).filter({ has: ops.locator(`input[name="id"][value="${evUrl.split("/").pop()}"]`) }).locator('button:has-text("Approve & publish")');
  await card.click();
  await ops.waitForURL(/ok=|error=/);
  step("review: " + (await flash(ops)));

  // Public DB event page → checkout (paid card sandbox) → free order
  const cust = await newUser(browser, "customer@demo.aisleandarena.test");
  const slugRes = await cust.goto(`${B}/events`);
  const r = await cust.goto(`${B}/event/rooftop-jazz-evening-2027-04-10`);
  step("public event page: " + r.status() + " " + (await cust.locator("h1").textContent()));
  await cust.screenshot({ path: shots + "12-db-event.png", fullPage: true });
  await pickTickets(cust, "General admission", 2);
  await cust.waitForURL(/\/checkout\//);
  await cust.check('input[name="terms"]');
  await cust.click('button:has-text("Reserve tickets")');
  await cust.waitForURL(/\/pay\//);
  await cust.selectOption('select[name="method"]', "card");
  await cust.click('button:has-text("Pay")');
  await cust.waitForURL(/\/pay\/sandbox\//);
  await cust.screenshot({ path: shots + "13-sandbox-card.png", fullPage: true });
  await cust.click('button:has-text("Approve payment")');
  await cust.waitForSelector("text=You're going!");
  step("card sandbox paid; summary: " + (await cust.locator("aside dl").textContent()));
  await cust.goto(`${B}/event/rooftop-jazz-evening-2027-04-10`);
  await pickTickets(cust, "Free student pass", 1);
  await cust.waitForURL(/\/checkout\//);
  await cust.check('input[name="terms"]');
  await cust.click('button:has-text("Reserve tickets")');
  await cust.waitForSelector("text=You're going!");
  step("free order fulfilled: " + (await flash(cust)));

  // Transfer a ticket to the vendor account
  await cust.goto(`${B}/account/tickets`);
  const tf = cust.locator("article", { hasText: "Rooftop Jazz Evening" }).first().locator('input[name="email"]');
  await tf.fill("vendor@demo.aisleandarena.test");
  await cust.locator("article", { hasText: "Rooftop Jazz Evening" }).first().locator('button:has-text("Transfer")').click();
  await cust.waitForURL(/ok=|error=/);
  step("transfer offered: " + (await flash(cust)));
  const vend = await newUser(browser, "vendor@demo.aisleandarena.test");
  await vend.goto(`${B}/account/tickets`);
  await vend.click('button:has-text("Accept ticket")');
  await vend.waitForURL(/ok=|error=/);
  step("transfer accepted: " + (await flash(vend)) + " cards=" + (await vend.locator("article").count()));

  // Finance approves the pending payout (maker-checker)
  const fin = await newUser(browser, "finance@demo.aisleandarena.test");
  await fin.goto(`${B}/admin/payouts`);
  const ap = fin.locator('button:has-text("Approve")');
  step("approvable payouts: " + (await ap.count()));
  if (await ap.count()) { await ap.first().click(); await fin.waitForURL(/ok=|error=/); step("payout approval: " + (await flash(fin))); }
  await fin.screenshot({ path: shots + "14-payouts.png", fullPage: true });
  await vend.goto(`${B}/business/sample-lens-and-light-studio/earnings`);
  step("vendor payouts table: " + (await vend.locator("table").nth(0).textContent()).slice(0, 200));

  // Phone layout spot-check
  const phone = await newUser(browser, "customer@demo.aisleandarena.test", { width: 390, height: 844 });
  await phone.goto(`${B}/account/tickets`);
  await phone.screenshot({ path: shots + "15-phone-tickets.png", fullPage: true });

  console.log("\nPAGE ERRORS:", errors.length ? errors : "none");
  await browser.close();
})().catch((e) => { console.error("FAILED:", e.message.split("\n").slice(0, 6).join("\n")); console.log("PAGE ERRORS:", errors); process.exit(1); });
