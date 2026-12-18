import type { Vendor } from "./types";

/**
 * SAMPLE DATA — every record is flagged isDemo and is rendered with a "Sample" label.
 * These are not real businesses. They exist so the marketplace can be reviewed in
 * local/preview environments, and are switched off in production (lib/demo.ts).
 * No ratings or reviews are included: we never fabricate social proof.
 */
const policies = {
  moderate: { cancellation: "Moderate: full refund up to 60 days before the event, 50% up to 30 days, none after.", deposit: "30% deposit to confirm; balance due 14 days before the event." },
  flexible: { cancellation: "Flexible: full refund up to 14 days before the event.", deposit: "25% deposit to confirm; balance due 7 days before." },
  strict: { cancellation: "Strict: 50% refund up to 90 days before the event, none after.", deposit: "50% deposit to confirm; balance due 30 days before." },
};

export const demoVendors: Vendor[] = [
  {
    slug: "sample-karen-garden-estate", name: "The Garden Estate (Sample)", category: "wedding-venues", city: "nairobi", serviceAreas: ["nairobi"],
    tagline: "A two-acre garden with a glass pavilion for rain or shine.", currency: "KES", fromPrice: 35000000, priceUnit: "per day", responseTime: "Usually within 4 hours",
    about: "A walled garden with mature trees, a lawn for ceremonies of up to 300 and a glass pavilion that turns into a candlelit reception space after dark. External caterers welcome from an approved list.",
    languages: ["English", "Kiswahili"], motif: "arch", tone: "olive",
    venue: { seated: 300, standing: 450, setting: "both", catering: "Approved external caterers; kitchen fee applies" },
    packages: [
      { name: "Garden ceremony", price: 18000000, unit: "half day", includes: ["Lawn ceremony set-up", "200 chairs", "Bridal suite", "Parking for 80 cars"] },
      { name: "Full-day celebration", price: 35000000, unit: "per day", includes: ["Ceremony lawn + pavilion reception", "Tables and chairs for 300", "Generator back-up", "Security team"] },
    ],
    policies: { ...policies.strict, travel: undefined }, faqs: [{ q: "Is there a noise curfew?", a: "Amplified music ends at 11:00 pm; acoustic sets may continue until midnight." }], isDemo: true,
  },
  {
    slug: "sample-lens-and-light-studio", name: "Lens & Light Studio (Sample)", category: "wedding-photographers", city: "nairobi", serviceAreas: ["nairobi", "mombasa", "kisumu", "naivasha"],
    tagline: "Documentary wedding photography with an editorial eye.", currency: "KES", fromPrice: 12000000, priceUnit: "per package", responseTime: "Usually within a day",
    about: "A two-person team photographing weddings, ruracios and destination celebrations across Kenya. Every package includes an online gallery and print rights.",
    languages: ["English", "Kiswahili"], motif: "lens", tone: "charcoal",
    packages: [
      { name: "Essential", price: 12000000, unit: "6 hours", includes: ["One photographer", "400+ edited images", "Online gallery", "Previews in 72 hours"] },
      { name: "Signature", price: 22000000, unit: "10 hours", includes: ["Two photographers", "700+ edited images", "Printed 30-page album", "Engagement session"] },
    ],
    policies: { ...policies.moderate, travel: "Travel outside Nairobi quoted at cost." }, faqs: [{ q: "Do you shoot traditional ceremonies?", a: "Yes — ruracio, ngurario and other ceremonies, either as a standalone booking or combined with the wedding." }], isDemo: true,
  },
  {
    slug: "sample-savanna-table-catering", name: "Savanna Table Catering (Sample)", category: "wedding-caterers", city: "nairobi", serviceAreas: ["nairobi"],
    tagline: "Swahili, Indian and continental menus for 50 to 800 guests.", currency: "KES", fromPrice: 250000, priceUnit: "per person", responseTime: "Usually within 6 hours",
    about: "Buffet, family-style and plated service with live nyama choma and chapati stations. Halal kitchen; vegetarian and vegan menus available.",
    languages: ["English", "Kiswahili"], motif: "table", tone: "terracotta",
    packages: [
      { name: "Classic buffet", price: 250000, unit: "per person", includes: ["Three mains, four sides", "Dessert table", "Waiting staff", "Crockery and linen"] },
      { name: "Premium family-style", price: 420000, unit: "per person", includes: ["Shared platters at each table", "Live grill station", "Welcome drinks", "Dedicated service captain"] },
    ],
    policies: policies.moderate, faqs: [{ q: "What is your minimum guest count?", a: "50 guests for buffet service; 30 for private chef dinners." }], isDemo: true,
  },
  {
    slug: "sample-bassline-sound", name: "Bassline Sound Collective (Sample)", category: "djs", city: "nairobi", serviceAreas: ["nairobi", "naivasha", "nakuru"],
    tagline: "Afrobeats, gengetone and amapiano — the dance floor never empties.", currency: "KES", fromPrice: 8000000, priceUnit: "per event", responseTime: "Usually within 2 hours",
    about: "DJ and MC pairing for weddings, birthdays and corporate parties, with our own sound system for up to 600 guests.",
    languages: ["English", "Kiswahili"], motif: "note", tone: "gold",
    packages: [
      { name: "Party set", price: 8000000, unit: "5 hours", includes: ["DJ + MC", "Sound for 300 guests", "Dance-floor lighting"] },
      { name: "Full production", price: 18000000, unit: "8 hours", includes: ["DJ + MC + hype man", "Sound for 600", "Stage lighting", "Live saxophonist for 1 hour"] },
    ],
    policies: policies.flexible, faqs: [{ q: "Do you play live instruments?", a: "We can add a saxophonist or percussionist to any package." }], isDemo: true,
  },
  {
    slug: "sample-petal-and-stem", name: "Petal & Stem Florals (Sample)", category: "florists", city: "nairobi", serviceAreas: ["nairobi", "naivasha"],
    tagline: "Kenyan-grown roses and seasonal stems, arranged with restraint.", currency: "KES", fromPrice: 6000000, priceUnit: "from", responseTime: "Usually within a day",
    about: "A studio florist working with flowers from farms around Naivasha and Limuru for weddings, dinners and brand events. Sustainable mechanics — no floral foam.",
    languages: ["English", "Kiswahili"], motif: "bloom", tone: "champagne",
    packages: [
      { name: "Intimate wedding", price: 6000000, includes: ["Bridal bouquet", "4 buttonholes", "6 table arrangements"] },
      { name: "Ceremony & reception", price: 22000000, includes: ["Arch installation", "Aisle arrangements", "Reception centrepieces for 120", "Flip from ceremony to reception"] },
    ],
    policies: policies.moderate, faqs: [{ q: "Can you work at venues outside Nairobi?", a: "Yes, across Kenya, with a travel charge quoted per venue." }], isDemo: true,
  },
  {
    slug: "sample-lakeshore-weddings", name: "Lakeshore Weddings & Events (Sample)", category: "wedding-planners", city: "naivasha", serviceAreas: ["naivasha", "nakuru", "nairobi"],
    tagline: "Lakeside ceremonies and garden receptions, planned to the minute.", currency: "KES", fromPrice: 25000000, priceUnit: "from", responseTime: "Usually within 3 hours",
    about: "Full-service wedding planning for couples marrying around Lake Naivasha — church, civil, traditional and garden ceremonies, often in the same weekend.",
    languages: ["English", "Kiswahili", "Kikuyu"], motif: "sun", tone: "gold",
    packages: [
      { name: "Coordination", price: 9000000, includes: ["From 8 weeks before", "Supplier management", "On-the-day team of 3"] },
      { name: "Full planning", price: 25000000, includes: ["From 12 months before", "Design and styling", "Budget management", "Guest travel support"] },
    ],
    policies: policies.strict, faqs: [{ q: "Do you plan ruracio and wedding together?", a: "Yes — many couples book us for both, a few weeks apart." }], isDemo: true,
  },
  {
    slug: "sample-coastline-stage-and-sound", name: "Coastline Stage & Sound (Sample)", category: "sound-and-lighting", city: "mombasa", serviceAreas: ["mombasa", "diani"],
    tagline: "Stage, sound and light for coast weddings and concerts.", currency: "KES", fromPrice: 15000000, priceUnit: "per day", responseTime: "Usually within 4 hours",
    about: "Full technical production — LED walls, line-array sound, intelligent lighting and a crew that runs the show.",
    languages: ["English", "Kiswahili"], motif: "spark", tone: "charcoal",
    packages: [
      { name: "Wedding stage", price: 15000000, unit: "per day", includes: ["6×4 m stage", "Sound for 400", "Moving-head lighting", "Two technicians"] },
      { name: "Concert rig", price: 60000000, unit: "per day", includes: ["LED wall", "Line array for 2,000", "Lighting designer", "Crew of eight"] },
    ],
    policies: policies.moderate, faqs: [{ q: "Do you provide power?", a: "Silent generators are available as an add-on." }], isDemo: true,
  },
  {
    slug: "sample-baobab-beach-gardens", name: "Baobab Beach Gardens (Sample)", category: "wedding-venues", city: "diani", serviceAreas: ["diani"],
    tagline: "A beachfront lawn under old baobabs, steps from the sand.", currency: "KES", fromPrice: 40000000, priceUnit: "per day", responseTime: "Usually within a day",
    about: "Exclusive-use beachfront gardens for weddings of 40 to 220 guests, with an in-house catering partner and cottages for 30.",
    languages: ["English", "Kiswahili"], motif: "wave", tone: "terracotta",
    venue: { seated: 220, standing: 300, setting: "outdoor", catering: "In-house catering partner only" },
    packages: [
      { name: "Weekday exclusive", price: 40000000, unit: "per day", includes: ["Exclusive use 10:00–00:00", "Beach ceremony site", "Bridal cottage"] },
      { name: "Weekend exclusive", price: 70000000, unit: "per day", includes: ["Exclusive use", "Cottages for 30", "Welcome-dinner terrace"] },
    ],
    policies: policies.strict, faqs: [{ q: "Is there accommodation?", a: "Yes, 15 cottages sleeping 30 guests, bookable with weekend packages." }], isDemo: true,
  },
  {
    slug: "sample-rift-valley-films", name: "Rift Valley Films (Sample)", category: "videographers", city: "nakuru", serviceAreas: ["nakuru", "naivasha", "nairobi"],
    tagline: "Cinematic wedding films from the lakes to the highlands.", currency: "KES", fromPrice: 15000000, priceUnit: "per package", responseTime: "Usually within a day",
    about: "Two-camera wedding films with licensed drone coverage and same-day highlight edits.",
    languages: ["English", "Kiswahili"], motif: "lens", tone: "olive",
    packages: [
      { name: "Highlight film", price: 15000000, includes: ["8 hours", "4–6 minute film", "Drone coverage"] },
      { name: "Feature film", price: 26000000, includes: ["12 hours", "20-minute film + highlight", "Same-day edit"] },
    ],
    policies: policies.moderate, faqs: [{ q: "Is your drone pilot licensed?", a: "Yes — our pilot holds a KCAA remote pilot licence; venue permissions are confirmed per booking." }], isDemo: true,
  },
  {
    slug: "sample-westlands-rooftop-loft", name: "Westlands Rooftop Loft (Sample)", category: "party-venues", city: "nairobi", serviceAreas: ["nairobi"],
    tagline: "A rooftop loft with city views for 40 to 180.", currency: "KES", fromPrice: 18000000, priceUnit: "per evening", responseTime: "Usually within 2 hours",
    about: "Exposed brick, timber beams and a roof deck facing the Nairobi skyline. Bring your own licensed caterer; in-house bar team available.",
    languages: ["English", "Kiswahili"], motif: "arch", tone: "ink",
    venue: { seated: 120, standing: 180, setting: "both", catering: "External licensed caterers welcome" },
    packages: [
      { name: "Weeknight", price: 18000000, unit: "per evening", includes: ["6-hour hire", "Furniture for 120", "House sound system"] },
      { name: "Saturday", price: 35000000, unit: "per evening", includes: ["8-hour hire", "Roof deck access", "Bar team for 4 hours"] },
    ],
    policies: policies.moderate, faqs: [{ q: "Is the venue step-free?", a: "Yes, by lift to the main floor; the roof deck has stair access only." }], isDemo: true,
  },
  {
    slug: "sample-lakeside-decor-studio", name: "Lakeside Décor Studio (Sample)", category: "decorators", city: "kisumu", serviceAreas: ["kisumu", "eldoret"],
    tagline: "Traditional ceremony set-ups with a modern hand.", currency: "KES", fromPrice: 7000000, priceUnit: "from", responseTime: "Usually within 6 hours",
    about: "Styling for introductions, engagements and receptions — fabric draping, gold accents and full stage design.",
    languages: ["English", "Kiswahili", "Dholuo"], motif: "bloom", tone: "gold",
    packages: [
      { name: "Ceremony stage", price: 7000000, includes: ["Stage backdrop", "Family seating dressing", "Floral accents"] },
      { name: "Full venue styling", price: 20000000, includes: ["Stage + 30 tables", "Ceiling draping", "Lighting", "Teardown"] },
    ],
    policies: policies.flexible, faqs: [{ q: "Do you supply chairs and tables?", a: "We coordinate with rental partners and include them on one quotation." }], isDemo: true,
  },
  {
    slug: "sample-pwani-flavours", name: "Pwani Flavours Catering (Sample)", category: "caterers", city: "mombasa", serviceAreas: ["mombasa", "diani"],
    tagline: "Swahili-coast biryani, pilau and seafood for big celebrations.", currency: "KES", fromPrice: 220000, priceUnit: "per person", responseTime: "Usually within 4 hours",
    about: "Full-service catering with live grill stations, finger-food receptions and plated dinners for 80 to 1,000 guests. Halal kitchen.",
    languages: ["English", "Kiswahili"], motif: "table", tone: "terracotta",
    packages: [
      { name: "Cocktail reception", price: 220000, unit: "per person", includes: ["12 canapés", "Drinks service 4 hours", "Waiting staff"] },
      { name: "Coast feast", price: 380000, unit: "per person", includes: ["Live seafood grill", "Biryani and pilau", "Dessert station", "Fresh juices"] },
    ],
    policies: policies.moderate, faqs: [{ q: "Can you serve vegetarian guests?", a: "Yes — we build a full vegetarian line alongside the main menu." }], isDemo: true,
  },
  {
    slug: "sample-upper-hill-conference", name: "Upper Hill Conference Centre (Sample)", category: "conference-venues", city: "nairobi", serviceAreas: ["nairobi"],
    tagline: "A 600-seat auditorium with six breakout rooms.", currency: "KES", fromPrice: 50000000, priceUnit: "per day", responseTime: "Usually within a day",
    about: "Purpose-built for summits and conferences with interpretation booths, high-capacity Wi-Fi and in-house AV.",
    languages: ["English", "Kiswahili", "French"], motif: "star", tone: "olive",
    venue: { seated: 600, standing: 900, setting: "indoor", catering: "In-house catering" },
    packages: [
      { name: "Day delegate", price: 450000, unit: "per delegate", includes: ["Plenary + breakout", "Two coffee breaks", "Lunch", "AV and Wi-Fi"] },
    ],
    policies: policies.strict, faqs: [{ q: "Do you provide interpretation?", a: "Booths are built in; interpreters can be sourced through our partners." }], isDemo: true,
  },
  {
    slug: "sample-mount-kenya-ranch-events", name: "Mount Kenya Ranch Events (Sample)", category: "event-planners", city: "nanyuki", serviceAreas: ["nanyuki", "nairobi"],
    tagline: "Retreats, birthdays and intimate weddings, handled from arrival to farewell.", currency: "KES", fromPrice: 12000000, priceUnit: "from", responseTime: "Usually within a day",
    about: "Event planning for groups travelling to Nanyuki and Laikipia — transport, accommodation, ranch venues and the party itself.",
    languages: ["English", "Kiswahili"], motif: "sun", tone: "champagne",
    packages: [
      { name: "Weekend retreat", price: 12000000, includes: ["Venue sourcing", "Guest transfers", "Activities programme", "On-site host"] },
      { name: "Full celebration", price: 30000000, includes: ["Full planning", "Welcome dinner", "Ceremony and party", "Supplier management"] },
    ],
    policies: policies.moderate, faqs: [{ q: "Can you arrange transport from Nairobi?", a: "Yes — road transfers or charter flights, quoted per group." }], isDemo: true,
  },
  {
    slug: "sample-benga-roots-band", name: "Benga Roots Band (Sample)", category: "live-bands", city: "eldoret", serviceAreas: ["eldoret", "kisumu", "nakuru"],
    tagline: "Benga, rhumba and gospel for weddings and parties.", currency: "KES", fromPrice: 6000000, priceUnit: "per event", responseTime: "Usually within 3 hours",
    about: "A seven-piece live band — ceremony music, dinner sets and dance-floor benga and rhumba.",
    languages: ["English", "Kiswahili", "Kalenjin"], motif: "note", tone: "terracotta",
    packages: [
      { name: "Ceremony & dinner", price: 6000000, unit: "3 hours", includes: ["7 musicians", "Request list", "Own sound system"] },
      { name: "Full party", price: 12000000, unit: "6 hours", includes: ["7 musicians", "Ceremony + party", "Stage lighting"] },
    ],
    policies: policies.flexible, faqs: [{ q: "Do you perform outside Eldoret?", a: "Yes, with travel and accommodation quoted per event." }], isDemo: true,
  },
  {
    slug: "sample-glow-bridal-studio", name: "Glow Bridal Studio (Sample)", category: "makeup-artists", city: "nairobi", serviceAreas: ["nairobi", "mombasa"],
    tagline: "Bridal make-up for every skin tone, trial included.", currency: "KES", fromPrice: 2500000, priceUnit: "per bride", responseTime: "Usually within 4 hours",
    about: "A team of four artists experienced with church, traditional and Swahili bridal looks, including look changes on the day.",
    languages: ["English", "Kiswahili"], motif: "spark", tone: "champagne",
    packages: [
      { name: "Bridal", price: 2500000, includes: ["Trial session", "Make-up and hair", "Touch-ups for 2 hours"] },
      { name: "Bridal party", price: 600000, unit: "per person", includes: ["Make-up", "Simple hair styling"] },
    ],
    policies: policies.moderate, faqs: [{ q: "Can you do multiple looks?", a: "Yes — ceremony and reception looks are common." }], isDemo: true,
  },
];
