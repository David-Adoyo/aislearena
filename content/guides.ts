import type { Motif } from "@/config/categories";
import type { Tone } from "./types";

export type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "ul" | "ol"; items: string[] }
  | { type: "tip"; text: string };

export type Guide = {
  slug: string;
  title: string;
  description: string;
  kicker: string;
  published: string;
  updated: string;
  readMinutes: number;
  motif: Motif;
  tone: Tone;
  related: string[]; // category slugs
  body: Block[];
};

/**
 * Editorial guides. Evergreen, practical and globally applicable. We avoid market
 * statistics we cannot source; cost guidance is framed as structure, not numbers.
 */
export const guides: Guide[] = [
  {
    slug: "how-to-sell-event-tickets-online-in-kenya",
    title: "How to sell event tickets online in Kenya (with M-Pesa)",
    description: "Step by step: set up ticket types, take M-Pesa and card payments, send QR tickets, scan at the gate and get paid for your event in Kenya.",
    kicker: "Ticketing",
    published: "2026-12-24",
    updated: "2026-12-24",
    readMinutes: 7,
    motif: "note",
    tone: "terracotta",
    related: ["sound-and-lighting", "event-security", "conference-venues"],
    body: [
      { type: "p", text: "Selling tickets online in Kenya comes down to three things: a clear event page, a checkout your audience can finish on a phone with M-Pesa, and a reliable way to check people in at the gate. This guide walks through each step, from the first draft of your event to the money landing in your account." },
      { type: "h2", text: "1. Decide your ticket types before you publish" },
      { type: "p", text: "Write down every ticket type you'll sell and how many of each. Changing prices after people have bought causes complaints, so settle the structure first." },
      { type: "ul", items: [
        "Early bird: a fixed number at a lower price, with a date when it closes.",
        "Regular: the main price, on sale until the day.",
        "VIP or table: a different experience, such as seating, a separate entrance or a bar, not just a different wristband.",
        "Group: bundles that let friends buy together.",
        "Complimentary: tickets for guests, partners and press that don't count as sales.",
      ] },
      { type: "tip", text: "Set a maximum per order (for example 10) so one buyer can't take a whole tier, and a sales window for each type so early bird closes on its own." },
      { type: "h2", text: "2. Show the full price up front" },
      { type: "p", text: "Decide whether the booking fee is added on top of the ticket price or included in it, and make sure the total appears before the buyer pays. Fees that appear at the last step are the most common reason people abandon checkout." },
      { type: "h2", text: "3. Take M-Pesa and cards" },
      { type: "p", text: "Most Kenyan buyers pay by M-Pesa. The smoothest checkout sends an STK push: the buyer enters their number, a prompt appears on their phone, and they approve it with their PIN without leaving the page. Offer card payments as well for buyers abroad and corporate cards." },
      { type: "ul", items: [
        "Don't ask buyers to create an account before paying; ask for a name, email and phone number only.",
        "Hold tickets for a few minutes while the payment completes, so two people can't buy the last seat.",
        "Send tickets by email the moment payment is confirmed, and keep them in the buyer's account.",
      ] },
      { type: "h2", text: "4. Use QR tickets, one code per person" },
      { type: "p", text: "Each ticket should carry its own QR code, ideally with the attendee's name. A code that can only be scanned once stops screenshots being shared, and naming tickets makes transfers and lost-phone cases easy to sort out at the gate." },
      { type: "h2", text: "5. Promote the event page, not a poster" },
      { type: "ol", items: [
        "Share the event link on WhatsApp, Instagram, TikTok and X, so people can buy in two taps.",
        "Announce a date when tickets go on sale to build interest before sales open.",
        "Give partners and influencers their own promo codes with usage limits, so you can see who sold what.",
        "Release the line-up or programme in stages to give people a reason to share again.",
      ] },
      { type: "h2", text: "6. Plan the gate" },
      { type: "ul", items: [
        "Scan at several gates with phones instead of checking names on paper lists.",
        "Use a scanner that keeps working offline; venue networks often fail when the crowd arrives.",
        "Brief gate staff on what each result means, such as already scanned, wrong event or refunded, and who to call.",
        "Keep a manual lookup by name or order number for buyers with flat phones.",
      ] },
      { type: "h2", text: "7. Getting paid" },
      { type: "p", text: "Ticketing platforms usually release ticket money after the event, once the risk of refunds and chargebacks has passed. Check when payouts happen, which accounts they go to (M-Pesa or bank), and what verification you need before your first payout, so there are no surprises the week after the show." },
      { type: "h2", text: "Selling tickets on Aisle & Arena" },
      { type: "p", text: "On Aisle & Arena you can create ticket types with their own prices, quantities and sales windows, take M-Pesa and card payments, issue named QR tickets, scan at several gates even offline, and follow sales day by day. Setting up is free, free events are free, and paid tickets carry one percentage fee. See the sell-tickets page for the details." },
    ],
  },
  {
    slug: "how-to-choose-a-wedding-venue-in-nairobi",
    title: "How to choose a wedding venue in Nairobi",
    description: "What to check before booking a wedding venue in Nairobi: capacity, catering rules, curfews, rain plans, parking, deposits and site-visit questions.",
    kicker: "Weddings",
    published: "2026-12-24",
    updated: "2026-12-24",
    readMinutes: 7,
    motif: "ring",
    tone: "gold",
    related: ["wedding-venues", "wedding-planners", "tent-and-furniture-hire", "wedding-caterers"],
    body: [
      { type: "p", text: "Your venue decides your date, your guest count and much of your budget, so it's worth choosing carefully. Nairobi has gardens, hotel ballrooms, church halls, country estates on the edge of the city and rooftop spaces in town. Here's how to narrow them down and what to ask before you pay a deposit." },
      { type: "h2", text: "Start with three numbers" },
      { type: "ol", items: [
        "Guest count as a range: the lowest and highest number you might realistically invite.",
        "Total budget, and the share you'll give the venue and catering together.",
        "Two or three possible dates. Popular Saturdays in the dry seasons book up first.",
      ] },
      { type: "p", text: "With those, rule out venues that are too small, too large or clearly outside the budget before you visit anywhere." },
      { type: "h2", text: "Garden or indoor?" },
      { type: "p", text: "Garden venues are popular in Nairobi, but the long and short rains can arrive on any afternoon. If you choose a garden, ask whether the venue provides a tent or whether you'll need to hire one, and include tent and furniture hire in your budget." },
      { type: "h2", text: "Questions to ask on a site visit" },
      { type: "ul", items: [
        "How many guests can you seat for dinner, and how many standing? With a dance floor?",
        "Can we bring our own caterer, or must we use yours? Is there a fee for outside caterers?",
        "Can we bring our own drinks, and is there a corkage fee?",
        "What time must music stop, and when must everyone leave?",
        "Is the venue ours alone that day, or are there other events on site?",
        "When can our décor and sound teams get in to set up, and when must they be out?",
        "What's the plan if it rains?",
        "How much parking is there, and is there security for guests' cars?",
        "Is there a backup generator?",
        "What's included in the price: tables, chairs, linen, a dressing room?",
      ] },
      { type: "tip", text: "Visit at the same time of day as your wedding. Light, traffic and noise from neighbouring venues all change between morning and evening." },
      { type: "h2", text: "Think about the whole day's travel" },
      { type: "p", text: "Nairobi traffic is part of the plan. If your church service and reception are in different places, check the drive at the time you'll travel, and consider guest transport for older relatives and guests from out of town." },
      { type: "h2", text: "Ruracio, ceremony and reception in one place?" },
      { type: "p", text: "Some couples hold a traditional ceremony and the reception at the same venue on different days, or on the same day with a change of setting. Ask whether the venue can host both and whether it offers a package for more than one event." },
      { type: "h2", text: "Read the contract before the deposit" },
      { type: "ul", items: [
        "How much is the deposit, and when are the balances due?",
        "What happens to the deposit if you change the date or cancel?",
        "What happens if the venue has to cancel?",
        "Are there extra charges for overtime, cleaning or damage?",
      ] },
      { type: "p", text: "Get every answer in writing. On Aisle & Arena, venues send itemised quotes, their cancellation and refund terms are shown before you pay, and deposits paid through the site are held until the event takes place." },
    ],
  },
  {
    slug: "wedding-planning-timeline",
    title: "The 12-month wedding planning timeline",
    description: "A month-by-month wedding planning checklist for Kenyan couples — from setting a budget to the final run-of-show.",
    kicker: "Weddings",
    published: "2026-12-01",
    updated: "2026-12-17",
    readMinutes: 9,
    motif: "ring",
    tone: "terracotta",
    related: ["wedding-venues", "wedding-planners", "wedding-photographers", "wedding-caterers"],
    body: [
      { type: "p", text: "Most weddings are planned in about a year. Some take two, plenty take six months, and a few are pulled together in weeks. The order of decisions matters more than the time you have: lock in the things that constrain everything else first, and the rest follows." },
      { type: "tip", text: "Short on time? Keep the order, compress the gaps. The first three steps — budget, guest count, venue — still come first." },
      { type: "h2", text: "12 months out: the three decisions that shape everything" },
      { type: "ol", items: [
        "Agree a total budget and who is contributing. Write it down, including a contingency of around 5–10%.",
        "Estimate your guest count as a range. It decides venue size, catering cost and often the whole style of the day.",
        "Choose a season and two or three candidate dates. Peak-season Saturdays book first everywhere in the world.",
      ] },
      { type: "h2", text: "10–12 months: venue and the core team" },
      { type: "p", text: "Book your venue before anything else — its date, capacity, catering rules and curfew affect every other booking. Then secure the suppliers who can only be in one place at a time: your planner, photographer and videographer." },
      { type: "ul", items: [
        "Ask venues about exclusive use, set-up access times and the wet-weather plan.",
        "Read photographer galleries from complete weddings, not just highlight reels.",
        "Compare quotations line by line. On Aisle & Arena, quotations are itemised so you can compare like for like.",
      ] },
      { type: "h2", text: "8–9 months: catering, save-the-dates and travel" },
      { type: "p", text: "Shortlist caterers who can handle your guest count and dietary needs, then book a tasting. If guests are travelling — across a country or across continents — send save-the-dates now and share accommodation options." },
      { type: "h2", text: "5–6 months: the look and the sound" },
      { type: "ul", items: [
        "Décor and florals: share a moodboard and agree seasonal substitutions.",
        "Music: band, DJ or both — and an MC who can run the programme in every language your guests speak.",
        "Attire: order outfits early enough for fittings; book hair and make-up trials.",
      ] },
      { type: "h2", text: "3–4 months: details that guests remember" },
      { type: "p", text: "Order the cake, stationery and favours. Book guest transport if your ceremony and reception are in different places. Confirm any legal paperwork required for your ceremony in the country where you're marrying — requirements differ widely." },
      { type: "h2", text: "1–2 months: invitations and confirmations" },
      { type: "ul", items: [
        "Send invitations six to eight weeks ahead and set an RSVP deadline.",
        "Draft the run-of-show: every time, every supplier, every person responsible.",
        "Check your payment schedule — which balances are due before the day?",
      ] },
      { type: "h2", text: "The final weeks" },
      { type: "p", text: "Confirm final numbers with your caterer and venue, share the run-of-show with every supplier and your MC, and assign one trusted person (not you) as the on-the-day contact. Then step back: the planning is done so the day can be yours." },
    ],
  },
  {
    slug: "corporate-event-checklist",
    title: "Corporate event checklist: from brief to debrief",
    description: "A practical checklist for conferences, offsites and launches — objectives, budget approval, venues, AV, ticketing and measurement.",
    kicker: "Corporate",
    published: "2026-12-03",
    updated: "2026-12-17",
    readMinutes: 7,
    motif: "star",
    tone: "olive",
    related: ["corporate-event-planners", "conference-venues", "sound-and-lighting", "caterers"],
    body: [
      { type: "p", text: "Corporate events fail for predictable reasons: unclear objectives, late approvals and technical surprises on the day. This checklist puts the decisions in the order that prevents those problems." },
      { type: "h2", text: "1. Write a one-page brief" },
      { type: "ul", items: [
        "Objective: what should be different after the event? Leads, alignment, launch coverage, team morale?",
        "Audience: who, how many, travelling from where, and with what accessibility needs?",
        "Format: in person, hybrid or virtual; one day or several; plenary or workshops.",
        "Budget owner and approval route — including who signs supplier contracts.",
      ] },
      { type: "h2", text: "2. Venue and technical specification" },
      { type: "p", text: "Request the venue's technical rider early: power, rigging points, Wi-Fi capacity, projection and interpretation booths. For hybrid events, test the stream from the actual room, not a meeting room down the corridor." },
      { type: "h2", text: "3. Registration and ticketing" },
      { type: "ul", items: [
        "Decide what you need to know about attendees — and only collect that.",
        "Use ticket types for different audiences (delegate, speaker, sponsor, press) so you can report on each.",
        "Plan check-in: how many gates, how many staff, and what happens if the network drops.",
      ] },
      { type: "tip", text: "Badge printing queues are the most common first impression problem. Scanning QR tickets at several gates, with names on screen, is faster than alphabetical tables." },
      { type: "h2", text: "4. Run-of-show and rehearsal" },
      { type: "p", text: "Write a minute-by-minute running order with named owners for every cue. Rehearse speaker transitions and walk-on music with the AV team. Brief security and ushers on the floor plan and emergency exits." },
      { type: "h2", text: "5. Measure and debrief" },
      { type: "p", text: "Compare outcomes to the objective in your brief: attendance against registrations, session ratings, leads captured, and cost per attendee. Hold a debrief with key suppliers within a week, while details are fresh." },
    ],
  },
  {
    slug: "how-to-choose-an-event-photographer",
    title: "How to choose an event photographer",
    description: "What to look for in a wedding or event photographer's portfolio, which questions to ask, and how to compare quotations fairly.",
    kicker: "Photography",
    published: "2026-12-05",
    updated: "2026-12-17",
    readMinutes: 6,
    motif: "lens",
    tone: "charcoal",
    related: ["wedding-photographers", "event-photographers", "videographers"],
    body: [
      { type: "p", text: "Photographs are what remains after the flowers fade and the music stops. Choosing a photographer is less about finding the most impressive single image and more about finding someone who is consistently good in the conditions of your event." },
      { type: "h2", text: "Read full galleries, not highlights" },
      { type: "p", text: "A portfolio shows a photographer's best twenty images from hundreds of events. Ask for two or three complete galleries from events like yours — the same light, venue type and guest count. Look at the ordinary moments: speeches, family groups, the dance floor at night." },
      { type: "h2", text: "Check the conditions you'll actually have" },
      { type: "ul", items: [
        "Low light: evening receptions, churches, marquees.",
        "Skin tones: images should flatter every guest, not just some.",
        "Movement: processions, dancing, children.",
        "Scale: can one person cover your guest count, or do you need a second shooter?",
      ] },
      { type: "h2", text: "Questions to ask" },
      { type: "ol", items: [
        "Will you personally photograph our event?",
        "How many edited images will we receive, and when?",
        "What equipment do you carry as backup?",
        "How do you deliver and store files, and for how long?",
        "What usage rights do we have to print and share?",
      ] },
      { type: "h2", text: "Compare quotations on the same basis" },
      { type: "p", text: "Two quotes with the same headline price can be very different: hours covered, number of photographers, albums, travel and turnaround all vary. Put them side by side line by line before you decide." },
      { type: "tip", text: "Agree the shot list for family groups in advance and nominate a relative to help gather people. It saves twenty minutes on the day." },
    ],
  },
  {
    slug: "sell-out-your-first-event",
    title: "Selling out your first ticketed event",
    description: "A ticketing playbook for first-time organisers: pricing tiers, all-in prices, launch timing, promo codes and a smooth gate night.",
    kicker: "Ticketing",
    published: "2026-12-08",
    updated: "2026-12-17",
    readMinutes: 8,
    motif: "note",
    tone: "gold",
    related: ["sound-and-lighting", "event-security", "event-photographers"],
    body: [
      { type: "p", text: "Selling tickets is a sequence, not a switch. The organisers who sell out tend to plan the whole arc — announcement, early bird, main release, final push — before the first ticket goes on sale." },
      { type: "h2", text: "Price in tiers" },
      { type: "ul", items: [
        "Early bird: a limited quantity at a lower price rewards your most loyal audience and gives you early cash-flow signals.",
        "Regular: your main price, available until close to the event.",
        "VIP or premium: a genuinely different experience — better view, faster entry, dedicated bar — not just a different wristband.",
        "Groups: bundles of four or six help friends commit together.",
      ] },
      { type: "h2", text: "Show the all-in price from the start" },
      { type: "p", text: "Buyers abandon checkouts when fees appear at the last step. Show the price including booking fees the first time a price appears, and keep the full breakdown visible before payment. Trust is a conversion tool." },
      { type: "h2", text: "Make checkout fast on a phone" },
      { type: "p", text: "Most tickets are bought on mobile. Offer the payment methods your audience actually uses — mobile money, local bank apps, cards and wallets — and ask only for the details you need." },
      { type: "h2", text: "Plan the launch calendar" },
      { type: "ol", items: [
        "Announce with a date for the ticket release, so interest builds before sales open.",
        "Open early-bird sales to your mailing list first.",
        "Release the line-up or programme in stages to create reasons to share.",
        "Use promo codes for partners and community groups, with usage limits.",
      ] },
      { type: "h2", text: "Gate night" },
      { type: "ul", items: [
        "Scan QR tickets at several gates rather than checking names on paper lists.",
        "Brief gate staff on what each rejection means — already scanned, wrong event, refunded — and who to call.",
        "Have a plan for weak connectivity and a manual lookup for buyers with dead phones.",
      ] },
      { type: "tip", text: "Watch live attendance by gate during the first hour and move staff to wherever the queue is longest." },
    ],
  },
];

export function getGuide(slug: string) {
  return guides.find((g) => g.slug === slug);
}
