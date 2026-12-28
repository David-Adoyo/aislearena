# Marketing automation plan: email, WhatsApp and social media

Written 24 Dec 2026. Kenya-first. Each step says who does it: **You** (accounts, approvals,
money, content decisions) or **Build** (work in the site's code).

## What already exists

- **Email sending:** Resend on the verified domain `aislearena.co.ke`; branded email layout; sign-in,
  ticket, booking and reminder emails are automated.
- **Consent:** Account → Notifications has a "news and offers by email" switch, off by default, and
  every change is recorded with a date (Kenya Data Protection Act).
- **Email automations (built 28 Dec 2026):** the consent list, one-click unsubscribe and all seven
  automated flows below. They switch on once migration `0027_email_automations.sql` runs on Supabase;
  until then the footer newsletter box keeps emailing sign-ups to `hello@aislearena.co.ke`.
- **Ads:** the professionals ad (video and stills) with tracking links per platform
  (`marketing/ads/README.md`).
- **Metricool** (social scheduling) is connected to this workspace, but **no social accounts are linked
  to it yet**.

## Step 0: Foundations (week 1)

1. **You:** register with the Office of the Data Protection Commissioner (ODPC) as a data controller
   and processor. Marketing to Kenyans needs a lawful basis; for promotional messages that means
   opt-in consent, and an easy opt-out in every message.
2. **You:** create the business accounts in Aisle & Arena's name: Instagram, TikTok, Facebook Page,
   LinkedIn Page, X and YouTube, plus a Meta Business portfolio (needed for WhatsApp and Meta ads).
   Use hello@aislearena.co.ke, turn on two-step verification for each, and keep the logins in a password manager.
3. **Build:** store marketing consent properly: a `marketing_contacts` list (email and/or phone,
   source, consent date, channel, unsubscribed date), fed by the footer newsletter, sign-up and
   checkout ("Send me event news" tick box, unticked by default) and the account switch.
4. **Build:** one-click unsubscribe links (email) and STOP handling (WhatsApp), both updating the
   list and the consent record.
5. **Build:** measurement: keep UTM tags on every link; add privacy-friendly analytics, and Meta
   Pixel and TikTok Pixel with server-side conversions for "ticket purchased" and "business
   applied", loaded only after cookie consent.

## Step 1: Email (weeks 1–3)

**Status:** part A and the consent list (Step 0, items 3 and 4 for email) are built; see
"How the email automations work" at the end. Part B (campaigns) is not built yet.

Two kinds, both through Resend:

**A. Automated (triggered by what people do). Build, then they run by themselves:**

| Flow | Trigger | Goal |
|---|---|---|
| Welcome series (3 emails over 7 days) | Newsletter or account sign-up with consent | Explain plan / book / tickets; first event picks |
| Abandoned checkout | Order created, not paid within 1 hour | Recover ticket sales (one reminder only) |
| After the event | Day after the event | Ask for a review; show the recap gallery |
| Organiser onboarding | Organiser account created | Steps to first event on sale; branded tickets |
| Business onboarding | Vendor application approved | Finish profile, add photos, first quote |
| Lead nudges | A quote request unanswered for 24 h | Faster vendor replies |
| Win-back | No activity for 90 days (consented only) | Upcoming events near them |

The existing reminder job (daily at 06:00 Nairobi time) is the place to run these; each is sent
once and logged, the same way reminders already work.

**B. Campaigns (newsletters and announcements):**

1. **Build:** sync the consented list to a Resend Audience (or send from the site's admin), so
   campaigns never reach anyone who hasn't opted in.
2. **You:** a monthly "What's on in Kenya" newsletter plus one-off launches (big on-sales, founding
   vendor offer). Ideally Tuesday–Thursday mornings.
3. **Build (optional):** an admin "Campaigns" page that drafts the newsletter automatically from
   upcoming real events and new guides, for you to edit and send.

## Step 2: WhatsApp (weeks 2–6; Meta approval takes time)

Kenya's highest-reach channel. Use the official **WhatsApp Business Platform** (Cloud API), not
the WhatsApp Business app, because only the platform can be automated.

1. **You:** in the Meta Business portfolio, complete **business verification** (company documents).
2. **You:** get a **dedicated phone number** that isn't already on WhatsApp, and register it with
   the display name "Aisle & Arena" (Meta approves the name).
3. **You (decide):** connect directly through Meta's Cloud API (no middleman fee), or through a
   provider such as Africa's Talking or Twilio if you want their dashboard and local support.
   I recommend Meta direct, since the site already has its own messaging code.
4. **Build:** submit message **templates** for Meta approval:
   - *Utility* (cheaper, transactional): ticket confirmation with a link to the QR code, event
     reminder, booking confirmed, payment due, quote received.
   - *Marketing* (opt-in only): new events in your city, early-bird alerts, founding vendor offer.
5. **Build:** a "Get updates on WhatsApp" opt-in at checkout and in account settings; STOP replies
   unsubscribe automatically; the reminder job sends WhatsApp where the person chose it.
6. **Build:** a simple **WhatsApp assistant**: reply with a menu (find events, my tickets, list my
   business, talk to support), handing off to a person at support@aislearena.co.ke.
7. **You:** a free **WhatsApp Channel** for public announcements (no opt-in data needed), linked from
   the site and socials.
8. **You:** later, **Click-to-WhatsApp ads** on Facebook/Instagram aimed at organisers and vendors.

Costs: Meta charges per delivered template message by category (marketing costs more than
utility); replies inside a 24-hour customer-started chat are free. Check Meta's current Kenya
rate card before budgeting.

## Step 3: Social media (weeks 1–4, then ongoing)

1. **You:** link Instagram, Facebook, TikTok, LinkedIn, X and YouTube to **Metricool**
   (app.metricool.com → Brand → Connections). After that I can draft and schedule posts for you
   to approve, and read the analytics.
2. **Content pillars (weekly rhythm):**
   - Events this weekend (Thu/Fri): auto-drafted from real published events.
   - Planning tips (Tue): short guides and checklists; carousels and Reels.
   - Vendor spotlights (Wed): real founding vendors with their permission and photos.
   - Behind the scenes and recaps (Mon): organisers' post-event photos, with consent.
   - Offers (as needed): founding vendor 8%, early-bird tickets.
3. **Build:** an "event published" automation: when an event goes live, generate a post (title,
   date, venue, cover photo, tracked link) and a 9:16 story image, queued in Metricool as a draft
   for your approval. Nothing posts without a human check.
4. **Build:** auto-generated share images for every event and vendor page (the site already makes
   preview images; extend them to story size).
5. **You:** reply to comments and messages daily (Metricool's inbox, or Meta Business Suite).
6. **Paid:** run the professionals ad first (already made), then ticket-buyer ads per big event,
   with a small daily budget and the tracking links, judged on cost per application or sale.

## Step 4: Measure and improve (monthly)

- **Dashboard:** subscribers, open and click rates, WhatsApp opt-ins, followers, and above all
  applications from businesses and tickets sold by channel (from the UTM tags and the site's own
  analytics).
- **Cut** what doesn't convert; double what does. Keep marketing messages to about 4 a month per
  person across all channels, so people don't unsubscribe.

## Order to do it in

1. Week 1: ODPC registration, social accounts, link them to Metricool; **Build** consent list,
   unsubscribe and the welcome series.
2. Weeks 2–3: abandoned checkout, post-event and onboarding emails; first newsletter; content calendar.
3. Weeks 2–6: Meta verification, then WhatsApp templates, opt-in and ticket/reminder messages.
4. Weeks 4+: event-published social automation, ads, monthly review.

## Rules we keep

- Promotional messages only to people who opted in, with an opt-out in each one.
- Transactional messages (tickets, receipts, reminders the person turned on) aren't marketing and
  are always sent.
- No made-up reviews, follower numbers or urgency ("only 2 left" only when it's true).
- Photos of real people only with their consent; sample listings never appear in marketing.

## How the email automations work (built 28 Dec 2026)

Code: `lib/server/marketing.ts`; texts: `supabase/migrations/0027_email_automations.sql`; previews of every
email: `docs/email-preview.html`. They run in the daily job (06:00 Nairobi time).

**Consent list (`marketing_contacts`).** Joined from the footer newsletter box, the unticked "Email me about
new events and offers" box at checkout, or the "news and offers" switch in account settings. Every join and
leave is recorded in `consents` with its date and source. Leaving: the unsubscribe link in every marketing
email (opening it asks for confirmation, so mail scanners can't unsubscribe anyone), the one-click
"Unsubscribe" button Gmail and Apple Mail show (List-Unsubscribe headers), or the account switch.

| Email | Who | When | Kind |
|---|---|---|---|
| Welcome 1, 2, 3 | Consent list | On joining, day 2, day 6 | Marketing |
| Win-back | Consent list, no order, enquiry or booking for 90 days | Once, only when real events are coming up | Marketing |
| Unfinished checkout | Buyer whose order expired unpaid 1–48 h ago | Once per buyer per event; not if they bought since, the event is over or sales are paused | Service |
| After the event | Paid ticket holders | Day after the event; checked-in account holders are asked for a review | Service |
| Organiser onboarding 1, 2 | Owners and admins of an organiser with no event yet | Day 1 and day 5 | Service |
| Business onboarding 1, 2 | Owners and admins of a business with no live profile | Day 1 and day 5 | Service |
| Enquiry nudge | Owners and admins | An enquiry still open after 24 h (up to 7 days) | Service |

Marketing emails go only to the consent list. Service emails follow each person's notification settings
(email on/off, and event, payment or booking reminders). Every email is logged in `reminders_sent` before
sending, so a rerun never repeats it. Sample records and reserved test addresses never get anything.

New with it: a review form on the tickets page for events the person attended (the after-event email
links there).

