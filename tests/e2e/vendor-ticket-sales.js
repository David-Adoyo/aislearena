// A service provider turns on ticket sales in its business account, prices a ticket with
// the costing calculator, creates an event and sees what buyers pay and what it receives.
const { chromium } = require("playwright");
const B = process.env.E2E_BASE_URL ?? "http://localhost:3100";
const shots = (process.env.E2E_SHOTS ?? "e2e-shots") + "/"; require("fs").mkdirSync(shots, { recursive: true });
const errors = [];
const step = (s) => console.log("✓", s);
const flash = async (p) => (await p.locator('[role="status"], [role="alert"]').allTextContents()).join(" | ");

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await p.goto(`${B}/sign-in?next=/account`);
  await p.fill('input[name="email"]', "vendor@demo.aisleandarena.test");
  await p.click('button:has-text("Email me a code")');
  await p.waitForURL(/step=code/);
  await p.fill('input[name="code"]', (await p.locator("strong.tabular-nums").textContent()).trim());
  await p.click('button:has-text("Sign in")');
  await p.waitForURL(/\/account/);

  const base = `${B}/business/sample-lens-and-light-studio`;
  await p.goto(`${base}/tickets`);
  if (await p.locator('button:has-text("Turn on ticket sales")').count()) {
    await p.fill('input[type="number"] >> nth=0', "2000");
    const perTicket = await p.locator("dl").first().innerText();
    step("calculator at KSh 2,000: " + perTicket.replace(/\s+/g, " "));
    await p.screenshot({ path: shots + "t1-tickets-off.png", fullPage: true });
    await p.click('button:has-text("Turn on ticket sales")');
    await p.waitForURL(/ok=|error=/);
    step("enable: " + (await flash(p)));
  }
  await p.screenshot({ path: shots + "t2-tickets-on.png", fullPage: true });

  await p.goto(`${B}/organiser/sample-lens-and-light-studio/events/new`);
  await p.selectOption('select[name="fee_model"]', "organiser_absorbs");
  step("new-event calculator (absorb): " + (await p.locator("dl").first().innerText()).replace(/\s+/g, " "));
  await p.fill('input[name="title"]', "Wedding Photography Masterclass");
  await p.selectOption('select[name="type"]', { index: 0 });
  await p.fill('input[name="capacity"]', "40");
  await p.fill('input[name="starts_at"]', "2027-05-08T10:00");
  await p.fill('input[name="ends_at"]', "2027-05-08T16:00");
  await p.fill('input[name="venue"]', "Lens & Light Studio");
  await p.fill('input[name="summary"]', "A one-day hands-on workshop for aspiring wedding photographers.");
  await p.click('button:has-text("Create draft")');
  await p.waitForURL(/events\/[0-9a-f-]{36}/);
  const ev = p.url().split("?")[0];
  step("event draft: " + (await flash(p)));
  await p.goto(ev + "?tab=tickets");
  await p.fill('input[name="name"]', "Workshop seat");
  await p.fill('input[name="price"]', "5000");
  await p.fill('input[name="capacity"]', "40");
  step("ticket-type calculator: " + (await p.locator("dl").last().innerText()).replace(/\s+/g, " "));
  await p.click('button:has-text("Add ticket type")');
  await p.waitForURL(/ok=/);
  await p.goto(ev + "?tab=tickets");
  step("ticket row: " + (await p.locator("tbody tr").first().innerText()).replace(/\s+/g, " "));
  await p.screenshot({ path: shots + "t3-ticket-types.png", fullPage: true });
  await p.goto(`${base}/tickets`);
  step("sales table: " + (await p.locator("tbody tr").first().innerText()).replace(/\s+/g, " "));
  await p.screenshot({ path: shots + "t4-tickets-report.png", fullPage: true });
  await browser.close();
  if (errors.length) { console.error("Browser errors:\n" + errors.join("\n")); process.exit(1); }
  console.log("vendor ticket sales: OK");
})().catch((e) => { console.error(e); process.exit(1); });
