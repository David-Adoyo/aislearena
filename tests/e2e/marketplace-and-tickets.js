const { chromium } = require("playwright");
const B = process.env.E2E_BASE_URL ?? "http://localhost:3100";
const shots = (process.env.E2E_SHOTS ?? "e2e-shots") + "/"; require("fs").mkdirSync(shots, { recursive: true });
const errors = [];
async function newUser(browser, email) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${email}: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`${email} console: ${m.text()}`); });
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
const flash = async (p) => (await p.locator('[role="status"], [role="alert"]').allTextContents()).join(" | ");
(async () => {
  const browser = await chromium.launch();
  const step = (s) => console.log("•", s);

  // 1. Customer buys tickets with the sandbox M-Pesa flow
  const cust = await newUser(browser, "customer@demo.aisleandarena.test");
  step("customer signed in: " + (await cust.locator("h1").textContent()));
  await cust.screenshot({ path: shots + "01-account.png", fullPage: true });
  await cust.goto(`${B}/checkout/sample-sunset-sessions-nairobi?sel=regular:2,vip:1`);
  await cust.check('input[name="terms"]');
  await cust.click('button:has-text("Reserve tickets")');
  await cust.waitForURL(/\/pay\//);
  step("order created: " + (await cust.locator("h1").textContent()));
  await cust.fill('input[name="phone"]', "0712345678");
  await cust.click('button:has-text("Pay")');
  await cust.waitForSelector('button:has-text("Approve (enter PIN)")');
  await cust.screenshot({ path: shots + "02-pay-pending.png", fullPage: true });
  await cust.click('button:has-text("Approve (enter PIN)")');
  await cust.waitForSelector("text=You're going!");
  step("paid; QR codes shown: " + (await cust.locator('[role="img"][aria-label^="Entry QR"]').count()));
  await cust.screenshot({ path: shots + "03-tickets.png", fullPage: true });
  await cust.goto(`${B}/account/tickets`);
  step("my tickets cards: " + (await cust.locator("article").count()));

  // 2. Customer enquiry → vendor quotation → accept → deposit
  await cust.goto(`${B}/vendors/sample-lens-and-light-studio`);
  await cust.click('a[href*="/account/enquiries/new"]');
  await cust.waitForURL(/enquiries\/new/);
  await cust.fill('textarea[name="message"]', "Hello! We need full-day wedding photography in Karen for about 150 guests.");
  await cust.fill('input[name="date"]', "2027-05-15");
  await cust.click('button:has-text("Send enquiry")');
  await cust.waitForURL(/\/account\/enquiries\/[0-9a-f-]{36}/);
  const enquiryUrl = cust.url().split("?")[0];
  const enquiryId = enquiryUrl.split("/").pop();
  step("enquiry sent " + enquiryId + " flash: " + (await flash(cust)));

  const vend = await newUser(browser, "vendor@demo.aisleandarena.test");
  await vend.goto(`${B}/business/sample-lens-and-light-studio/enquiries/${enquiryId}`);
  await vend.fill('input[aria-label="Line 1 description"]', "Full-day coverage, two photographers");
  await vend.fill('input[aria-label^="Line 1 unit price"]', "180000");
  await vend.click('button:has-text("Add line")');
  await vend.fill('input[aria-label="Line 2 description"]', "Printed album");
  await vend.fill('input[aria-label^="Line 2 unit price"]', "25000");
  await vend.click('button:has-text("Send quotation")');
  await vend.waitForURL(/ok=/);
  step("vendor quote: " + (await flash(vend)));
  await vend.screenshot({ path: shots + "04-vendor-enquiry.png", fullPage: true });

  await cust.goto(enquiryUrl);
  await cust.check('input[name="agree"]');
  await cust.click('button:has-text("Accept & book")');
  await cust.waitForURL(/\/account\/bookings\//);
  const bookingUrl = cust.url().split("?")[0];
  step("booking: " + (await flash(cust)));
  await cust.locator('input[name="phone"]').first().fill("0712345678");
  await cust.locator('button:has-text("Pay")').first().click();
  await cust.waitForSelector('button:has-text("Approve (enter PIN)")');
  await cust.click('button:has-text("Approve (enter PIN)")');
  await cust.waitForSelector("text=Payment received");
  await cust.goto(bookingUrl);
  step("booking status: " + (await cust.locator("aside dd").first().textContent()) + " / " + (await cust.locator("aside dd").nth(1).textContent()));
  await cust.screenshot({ path: shots + "05-booking.png", fullPage: true });

  // 3. Vendor delivers, customer confirms → completed; vendor earnings
  await vend.goto(bookingUrl.replace("/account/bookings", "/business/sample-lens-and-light-studio/bookings"));
  await vend.click('button:has-text("Mark as delivered")');
  await vend.waitForURL(/ok=/);
  await cust.goto(bookingUrl);
  await cust.click('button:has-text("Confirm completion")');
  await cust.waitForURL(/ok=/);
  step("completion: " + (await flash(cust)));
  await vend.goto(`${B}/business/sample-lens-and-light-studio/earnings`);
  step("vendor balance: " + (await vend.locator("text=Balance owed to you").locator("..").textContent()));
  await vend.click('button:has-text("Request payout")');
  await vend.waitForURL(/(ok|error)=/);
  step("payout request: " + (await flash(vend)));
  await vend.screenshot({ path: shots + "06-earnings.png", fullPage: true });

  // 4. Organiser: scanner via API, attendance
  const org = await newUser(browser, "organiser@demo.aisleandarena.test");
  await org.goto(`${B}/scan`);
  const evLink = org.locator('a[href^="/scan/"]', { hasText: "Sunset Sessions" });
  await evLink.click();
  await org.waitForURL(/\/scan\/[0-9a-f-]{36}/);
  await org.fill('input[aria-label="Find ticket holder"]', "Sample customer");
  await org.click('button:has-text("Find")');
  await org.waitForTimeout(800);
  const admitButtons = await org.locator('button:has-text("Admit")').count();
  step("lookup results with Admit: " + admitButtons);
  if (admitButtons) { await org.locator('button:has-text("Admit")').first().click(); await org.waitForTimeout(800); }
  step("scanner result: " + (await org.locator('div.min-h-36[aria-live="assertive"]').textContent()));
  await org.screenshot({ path: shots + "07-scanner.png", fullPage: true });
  await org.goto(`${B}/organiser/sample-nairobi-sound-society`);
  await org.locator("a", { hasText: "Sunset Sessions" }).first().click();
  await org.waitForURL(/events\//);
  await org.goto(org.url().split("?")[0] + "?tab=attendance");
  step("attendance: " + (await org.locator("text=Checked in").locator("..").first().textContent()));
  await org.screenshot({ path: shots + "08-attendance.png", fullPage: true });

  // 5. Finance approves payout; admin pages render
  const fin = await newUser(browser, "finance@demo.aisleandarena.test");
  for (const p of ["/admin", "/admin/payouts", "/admin/ledger", "/admin/refunds", "/admin/fees", "/admin/reconciliation", "/admin/audit"]) {
    const r = await fin.goto(B + p);
    step(`${p} → ${r.status()} ${await fin.locator("h1").textContent()}`);
  }
  const approve = fin.locator('button:has-text("Approve")');
  if (await approve.count()) { fin.once("dialog", (d) => d.accept()); await approve.first().click(); await fin.waitForURL(/(ok|error)=/); step("payout approval: " + (await flash(fin))); }
  await fin.goto(B + "/admin/ledger");
  step("ledger notice: " + (await fin.locator("p.rounded-xl").first().textContent()));
  await fin.screenshot({ path: shots + "09-ledger.png", fullPage: true });

  const adm = await newUser(browser, "admin@demo.aisleandarena.test");
  for (const p of ["/admin/verification", "/admin/events", "/admin/disputes", "/admin/reports", "/admin/notifications"]) {
    const r = await adm.goto(B + p);
    step(`${p} → ${r.status()} ${await adm.locator("h1").textContent()}`);
  }
  await adm.goto(B + "/admin/events");
  await adm.screenshot({ path: shots + "10-event-review.png", fullPage: true });

  console.log("\nPAGE ERRORS:", errors.length ? errors : "none");
  await browser.close();
})().catch((e) => { console.error("FAILED:", e); console.log("PAGE ERRORS:", errors); process.exit(1); });
