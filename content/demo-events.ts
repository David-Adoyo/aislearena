import type { Organiser, PublicEvent } from "./types";

/**
 * SAMPLE DATA — not real events. Flagged isDemo, labelled "Sample", never indexed and
 * disabled in production (lib/demo.ts). Sales figures are illustrative inventory
 * states for testing the ticket panel, not claims of real sales.
 */

export const demoOrganisers: Organiser[] = [
  { slug: "sample-nairobi-sound-society", name: "Nairobi Sound Society (Sample)", city: "nairobi", about: "Independent promoter of live music and open-air festivals across Kenya.", motif: "note", tone: "charcoal", isDemo: true },
  { slug: "sample-coast-live", name: "Coast Live (Sample)", city: "mombasa", about: "Beach festivals, comedy specials and December nights on the Kenyan coast.", motif: "sun", tone: "gold", isDemo: true },
  { slug: "sample-summit-collective", name: "Summit Collective (Sample)", city: "nairobi", about: "Conferences and founder summits for Kenya's business and tech community.", motif: "star", tone: "ink", isDemo: true },
  { slug: "sample-lakeside-arts", name: "Lakeside Arts (Sample)", city: "kisumu", about: "Arts, music and culture events on the shores of Lake Victoria.", motif: "wave", tone: "olive", isDemo: true },
];

const refund = "Tickets are refundable if the event is cancelled or postponed. Otherwise, transfers are allowed up to 24 hours before doors open.";

export const demoEvents: PublicEvent[] = [
  {
    slug: "sample-sunset-sessions-nairobi", title: "Sunset Sessions: Live in the Garden", type: "music", city: "nairobi",
    venueName: "Arboretum Lawns", address: "State House Road, Nairobi", start: "2027-02-13T14:00:00Z", end: "2027-02-13T20:00:00Z",
    currency: "KES", feeModel: "buyer_pays", organiser: "sample-nairobi-sound-society",
    summary: "An open-air evening of Afro-soul, benga and jazz under the trees.",
    description: ["Bring a blanket — Sunset Sessions returns with five acts across one long golden-hour evening, food trucks and a craft market.", "Gates open at 4:00 pm. The last act finishes at 11:00 pm."],
    programme: [{ time: "16:00", item: "Gates and market open" }, { time: "17:30", item: "Opening act" }, { time: "20:00", item: "Headline set" }, { time: "23:00", item: "Close" }],
    ticketTypes: [
      { id: "early", name: "Early bird", price: 150000, capacity: 500, sold: 500, maxPerOrder: 6 },
      { id: "regular", name: "Regular", price: 250000, capacity: 1500, sold: 1240, maxPerOrder: 8 },
      { id: "vip", name: "VIP", description: "Raised deck, dedicated bar and toilets", price: 600000, capacity: 200, sold: 188, maxPerOrder: 4 },
      { id: "group", name: "Group of 4", description: "Four regular admissions", price: 880000, capacity: 150, sold: 61, maxPerOrder: 2 },
    ],
    ageRestriction: "18+ after 9:00 pm", accessibility: "Step-free access across the lawns; accessible toilets near the main gate.",
    refundPolicy: refund, status: "scheduled", motif: "sun", tone: "terracotta", isDemo: true,
  },
  {
    slug: "sample-diani-beach-festival", title: "Diani Beach Festival", type: "festivals", city: "diani",
    venueName: "Diani Beachfront", address: "Diani Beach Road, Diani", start: "2027-12-27T15:00:00Z", end: "2027-12-28T03:00:00Z",
    currency: "KES", feeModel: "fee_inclusive", organiser: "sample-coast-live",
    summary: "Twelve hours of Afrobeats, amapiano and gengetone on the beach.",
    description: ["The end-of-year party on the Indian Ocean — three stages, food village and a closing fireworks show.", "Strictly 18+. ID is checked at the gate."],
    programme: [{ time: "16:00", item: "Gates open" }, { time: "19:00", item: "Main stage opens" }, { time: "00:00", item: "Fireworks" }],
    ticketTypes: [
      { id: "ga", name: "General admission", price: 300000, capacity: 8000, sold: 2100, maxPerOrder: 10 },
      { id: "vip", name: "VIP", price: 1000000, capacity: 800, sold: 240, maxPerOrder: 6 },
      { id: "table", name: "VVIP table (8)", description: "Table for eight with bottle service", price: 8000000, capacity: 40, sold: 12, maxPerOrder: 1 },
    ],
    ageRestriction: "18+", refundPolicy: refund, status: "scheduled", motif: "sun", tone: "gold", isDemo: true,
  },
  {
    slug: "sample-founders-summit-nairobi", title: "Nairobi Founders Summit", type: "conferences", city: "nairobi",
    venueName: "Riverside Conference Hall", address: "Riverside Drive, Nairobi", start: "2027-04-22T08:00:00Z", end: "2027-04-22T17:30:00Z",
    currency: "KES", feeModel: "buyer_pays", organiser: "sample-summit-collective",
    summary: "A one-day summit for founders and investors building companies in Kenya.",
    description: ["Keynotes, investor office hours and curated breakouts on fintech, climate and creative industries.", "Lunch and evening reception included."],
    programme: [{ time: "09:00", item: "Registration" }, { time: "10:00", item: "Opening keynote" }, { time: "13:00", item: "Lunch and office hours" }, { time: "17:00", item: "Reception" }],
    ticketTypes: [
      { id: "early", name: "Early bird", price: 1500000, capacity: 150, sold: 150, maxPerOrder: 4 },
      { id: "standard", name: "Standard", price: 2500000, capacity: 450, sold: 210, maxPerOrder: 4 },
      { id: "investor", name: "Investor pass", description: "Includes office-hours booking", price: 5000000, capacity: 60, sold: 21, maxPerOrder: 2 },
    ],
    accessibility: "Step-free venue with hearing loop and live captioning on the main stage.",
    refundPolicy: refund, status: "scheduled", motif: "star", tone: "ink", isDemo: true,
  },
  {
    slug: "sample-worship-night-eldoret", title: "Worship Night Eldoret", type: "faith", city: "eldoret",
    venueName: "Eldoret Sports Club Grounds", address: "Uganda Road, Eldoret", start: "2027-03-20T15:00:00Z", end: "2027-03-20T20:00:00Z",
    currency: "KES", feeModel: "organiser_absorbs", organiser: "sample-nairobi-sound-society",
    summary: "An evening of worship with choirs and artists from across Kenya.",
    description: ["Free registration for the general floor; reserved seating supports the outreach programme."],
    programme: [{ time: "17:00", item: "Doors open" }, { time: "18:00", item: "Worship begins" }],
    ticketTypes: [
      { id: "free", name: "Free registration", price: 0, capacity: 3000, sold: 1200, maxPerOrder: 6 },
      { id: "reserved", name: "Reserved seat", price: 100000, capacity: 500, sold: 150, maxPerOrder: 6 },
    ],
    refundPolicy: refund, status: "scheduled", motif: "arch", tone: "champagne", isDemo: true,
  },
  {
    slug: "sample-stand-up-saturday-nairobi", title: "Stand-Up Saturday Nairobi", type: "comedy", city: "nairobi",
    venueName: "The Lantern Room", address: "Kilimani, Nairobi", start: "2027-02-06T14:30:00Z", end: "2027-02-06T16:30:00Z",
    currency: "KES", feeModel: "buyer_pays", organiser: "sample-coast-live",
    summary: "Four comics, one mic, no phones on the table.",
    description: ["A tight two hours of new material from four of the city's sharpest comics. Food and drinks served at your table."],
    programme: [{ time: "19:30", item: "Doors" }, { time: "20:00", item: "Show" }],
    ticketTypes: [{ id: "std", name: "Standard", price: 150000, capacity: 180, sold: 90, maxPerOrder: 6 }],
    ageRestriction: "16+", refundPolicy: refund, status: "scheduled", motif: "spark", tone: "charcoal", isDemo: true,
  },
  {
    slug: "sample-kisumu-lake-arts", title: "Lake Arts Sunday", type: "arts-and-culture", city: "kisumu",
    venueName: "Dunga Beach Grounds", address: "Dunga, Kisumu", start: "2027-02-14T17:00:00Z", end: "2027-02-14T23:00:00Z",
    currency: "KES", feeModel: "buyer_pays", organiser: "sample-lakeside-arts",
    summary: "Live benga, street food and dance workshops by the lake.",
    description: ["An afternoon of live benga with dance workshops for beginners and families."],
    programme: [{ time: "14:00", item: "Workshops" }, { time: "16:00", item: "Live band" }],
    ticketTypes: [{ id: "ga", name: "Entry", price: 50000, capacity: 2000, sold: 450, maxPerOrder: 10 }],
    refundPolicy: refund, status: "scheduled", motif: "bloom", tone: "terracotta", isDemo: true,
  },
  {
    slug: "sample-nairobi-climate-summit", title: "Nairobi Tech & Climate Summit", type: "conferences", city: "nairobi",
    venueName: "Upper Hill Conference Centre", address: "Upper Hill, Nairobi", start: "2027-05-11T06:30:00Z", end: "2027-05-12T15:00:00Z",
    currency: "KES", feeModel: "buyer_pays", organiser: "sample-summit-collective",
    summary: "Two days on climate finance, clean energy and digital public infrastructure.",
    description: ["Policy makers, founders and investors from across Kenya. Sessions in English with Kiswahili breakouts."],
    programme: [{ time: "08:30", item: "Registration" }, { time: "09:30", item: "Plenary" }, { time: "14:00", item: "Breakouts" }],
    ticketTypes: [
      { id: "delegate", name: "Delegate (2 days)", price: 2000000, capacity: 500, sold: 130, maxPerOrder: 5 },
      { id: "student", name: "Student", description: "Valid student ID required at the gate", price: 300000, capacity: 100, sold: 64, maxPerOrder: 1 },
    ],
    accessibility: "Fully step-free; interpretation via headsets.", refundPolicy: refund, status: "scheduled", motif: "star", tone: "olive", isDemo: true,
  },
  {
    slug: "sample-benga-night-kisumu", title: "Benga Night by the Lake", type: "music", city: "kisumu",
    venueName: "Kisumu Waterfront Courtyard", address: "Oginga Odinga Street, Kisumu", start: "2027-12-30T19:00:00Z", end: "2027-12-31T01:00:00Z",
    currency: "KES", feeModel: "buyer_pays", organiser: "sample-coast-live",
    summary: "Benga legends and new-school Afrobeats in an open courtyard.",
    description: ["A December homecoming night — live band, DJ sets and lakeside street food — tilapia, ugali and more."],
    programme: [{ time: "19:00", item: "Doors" }, { time: "21:00", item: "Live band" }],
    ticketTypes: [{ id: "ga", name: "General", price: 100000, capacity: 1200, sold: 300, maxPerOrder: 8 }, { id: "vip", name: "VIP", price: 300000, capacity: 150, sold: 30, maxPerOrder: 4 }],
    refundPolicy: refund, status: "scheduled", motif: "note", tone: "gold", isDemo: true,
  },
  {
    slug: "sample-mombasa-swahili-food-fest", title: "Swahili Coast Food Festival", type: "food-and-drink", city: "mombasa",
    venueName: "Fort Jesus Grounds", address: "Old Town, Mombasa", start: "2027-08-21T07:00:00Z", end: "2027-08-21T17:00:00Z",
    currency: "KES", feeModel: "buyer_pays", organiser: "sample-nairobi-sound-society",
    summary: "Biryani, mahamri and grilled seafood from the coast's best kitchens.",
    description: ["A family-friendly day of Swahili coast food, taarab music and Old Town walking tours."],
    programme: [{ time: "10:00", item: "Gates" }, { time: "14:00", item: "Taarab performance" }],
    ticketTypes: [{ id: "adult", name: "Adult", price: 100000, capacity: 2000, sold: 300, maxPerOrder: 8 }, { id: "child", name: "Child (under 12)", price: 0, capacity: 500, sold: 80, maxPerOrder: 6 }],
    refundPolicy: refund, status: "scheduled", motif: "wave", tone: "terracotta", isDemo: true,
  },
];
