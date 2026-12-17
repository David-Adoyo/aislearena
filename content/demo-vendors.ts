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
    slug: "sample-lens-and-light-studio", name: "Lens & Light Studio (Sample)", category: "wedding-photographers", city: "nairobi", serviceAreas: ["nairobi", "mombasa", "kisumu", "zanzibar"],
    tagline: "Documentary wedding photography with an editorial eye.", currency: "KES", fromPrice: 12000000, priceUnit: "per package", responseTime: "Usually within a day",
    about: "A two-person team photographing weddings, ruracios and destination celebrations across East Africa. Every package includes an online gallery and print rights.",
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
    slug: "sample-owambe-sound", name: "Owambe Sound Collective (Sample)", category: "djs", city: "lagos", serviceAreas: ["lagos", "abuja", "accra"],
    tagline: "Afrobeats, highlife and amapiano — the dance floor never empties.", currency: "NGN", fromPrice: 75000000, priceUnit: "per event", responseTime: "Usually within 2 hours",
    about: "DJ and MC pairing for weddings, owambes and corporate parties, with our own sound system for up to 600 guests.",
    languages: ["English", "Yoruba", "Pidgin"], motif: "note", tone: "gold",
    packages: [
      { name: "Party set", price: 75000000, unit: "5 hours", includes: ["DJ + MC", "Sound for 300 guests", "Dance-floor lighting"] },
      { name: "Full production", price: 160000000, unit: "8 hours", includes: ["DJ + MC + hype man", "Sound for 600", "Stage lighting", "Live saxophonist for 1 hour"] },
    ],
    policies: policies.flexible, faqs: [{ q: "Do you play live instruments?", a: "We can add a saxophonist or talking drummer to any package." }], isDemo: true,
  },
  {
    slug: "sample-thames-florals", name: "Thames Florals (Sample)", category: "florists", city: "london", serviceAreas: ["london", "manchester"],
    tagline: "Seasonal British flowers, arranged with restraint.", currency: "GBP", fromPrice: 120000, priceUnit: "from", responseTime: "Usually within a day",
    about: "A studio florist working with seasonal, locally grown stems for weddings, dinners and brand events. Sustainable mechanics — no floral foam.",
    languages: ["English", "French"], motif: "bloom", tone: "champagne",
    packages: [
      { name: "Intimate wedding", price: 120000, includes: ["Bridal bouquet", "4 buttonholes", "6 table arrangements"] },
      { name: "Ceremony & reception", price: 450000, includes: ["Arch installation", "Aisle meadows", "Reception centrepieces for 120", "Flip from ceremony to reception"] },
    ],
    policies: policies.moderate, faqs: [{ q: "Can you work at venues outside London?", a: "Yes, across England, with a travel charge quoted per venue." }], isDemo: true,
  },
  {
    slug: "sample-dune-and-dusk-events", name: "Dune & Dusk Events (Sample)", category: "wedding-planners", city: "dubai", serviceAreas: ["dubai", "abu-dhabi", "doha"],
    tagline: "Desert ceremonies and skyline receptions, planned to the minute.", currency: "AED", fromPrice: 4500000, priceUnit: "from", responseTime: "Usually within 3 hours",
    about: "Full-service wedding planning for multicultural couples — Indian, Arab, African and Western ceremonies, often in the same weekend.",
    languages: ["English", "Arabic", "Hindi"], motif: "sun", tone: "gold",
    packages: [
      { name: "Coordination", price: 1500000, includes: ["From 8 weeks before", "Supplier management", "On-the-day team of 3"] },
      { name: "Full planning", price: 4500000, includes: ["From 12 months before", "Design and styling", "Budget management", "Guest travel support"] },
    ],
    policies: policies.strict, faqs: [{ q: "Do you plan multi-day weddings?", a: "Yes — mehndi, sangeet, nikah and reception weekends are a speciality." }], isDemo: true,
  },
  {
    slug: "sample-mumbai-mehfil-productions", name: "Mehfil Productions (Sample)", category: "sound-and-lighting", city: "mumbai", serviceAreas: ["mumbai", "delhi"],
    tagline: "Stage, sound and light for sangeets and concerts.", currency: "INR", fromPrice: 35000000, priceUnit: "per day", responseTime: "Usually within 4 hours",
    about: "Full technical production — LED walls, line-array sound, intelligent lighting and a crew that runs the show.",
    languages: ["English", "Hindi", "Marathi"], motif: "spark", tone: "charcoal",
    packages: [
      { name: "Sangeet stage", price: 35000000, unit: "per day", includes: ["20×12 ft stage", "Sound for 400", "Moving-head lighting", "Two technicians"] },
      { name: "Concert rig", price: 120000000, unit: "per day", includes: ["LED wall", "Line array for 2,000", "Lighting designer", "Crew of eight"] },
    ],
    policies: policies.moderate, faqs: [{ q: "Do you provide power?", a: "Silent generators are available as an add-on." }], isDemo: true,
  },
  {
    slug: "sample-quinta-do-rio", name: "Quinta do Rio (Sample)", category: "wedding-venues", city: "lisbon", serviceAreas: ["lisbon"],
    tagline: "An 18th-century quinta with river views and a cloistered garden.", currency: "EUR", fromPrice: 900000, priceUnit: "per day", responseTime: "Usually within a day",
    about: "Exclusive-use estate for weddings of 40 to 220 guests, with an in-house catering partner and accommodation for 30.",
    languages: ["Portuguese", "English", "Spanish"], motif: "arch", tone: "terracotta",
    venue: { seated: 220, standing: 300, setting: "both", catering: "In-house catering partner only" },
    packages: [
      { name: "Weekday exclusive", price: 900000, unit: "per day", includes: ["Exclusive use 10:00–02:00", "Ceremony in the cloister", "Bridal suite"] },
      { name: "Weekend exclusive", price: 1600000, unit: "per day", includes: ["Exclusive use", "Accommodation for 30", "Welcome-dinner terrace"] },
    ],
    policies: policies.strict, faqs: [{ q: "Is there accommodation?", a: "Yes, 15 rooms sleeping 30 guests, bookable with weekend packages." }], isDemo: true,
  },
  {
    slug: "sample-cape-vine-films", name: "Cape Vine Films (Sample)", category: "videographers", city: "cape-town", serviceAreas: ["cape-town", "johannesburg"],
    tagline: "Cinematic wedding films from the Winelands to the coast.", currency: "ZAR", fromPrice: 2800000, priceUnit: "per package", responseTime: "Usually within a day",
    about: "Two-camera wedding films with licensed drone coverage and same-day highlight edits.",
    languages: ["English", "Afrikaans", "isiXhosa"], motif: "lens", tone: "olive",
    packages: [
      { name: "Highlight film", price: 2800000, includes: ["8 hours", "4–6 minute film", "Drone coverage"] },
      { name: "Feature film", price: 4800000, includes: ["12 hours", "20-minute film + highlight", "Same-day edit"] },
    ],
    policies: policies.moderate, faqs: [{ q: "Is your drone pilot licensed?", a: "Yes — our pilot holds a remote pilot licence; venue permissions are confirmed per booking." }], isDemo: true,
  },
  {
    slug: "sample-brooklyn-loft-collective", name: "Brooklyn Loft Collective (Sample)", category: "party-venues", city: "new-york", serviceAreas: ["new-york"],
    tagline: "A raw-brick loft with skyline views for 40 to 180.", currency: "USD", fromPrice: 650000, priceUnit: "per evening", responseTime: "Usually within 2 hours",
    about: "Exposed brick, timber beams and a roof deck facing Manhattan. Bring your own licensed caterer; in-house bar team available.",
    languages: ["English", "Spanish"], motif: "arch", tone: "ink",
    venue: { seated: 120, standing: 180, setting: "both", catering: "External licensed caterers welcome" },
    packages: [
      { name: "Weeknight", price: 650000, unit: "per evening", includes: ["6-hour hire", "Furniture for 120", "House sound system"] },
      { name: "Saturday", price: 1400000, unit: "per evening", includes: ["8-hour hire", "Roof deck access", "Bar team for 4 hours"] },
    ],
    policies: policies.moderate, faqs: [{ q: "Is the venue step-free?", a: "Yes, via a freight elevator to the main floor; the roof deck has stair access only." }], isDemo: true,
  },
  {
    slug: "sample-accra-kente-styling", name: "Kente & Co. Styling (Sample)", category: "decorators", city: "accra", serviceAreas: ["accra", "lagos"],
    tagline: "Traditional engagement set-ups with a modern hand.", currency: "GHS", fromPrice: 1500000, priceUnit: "from", responseTime: "Usually within 6 hours",
    about: "Styling for knocking ceremonies, engagements and receptions — kente draping, gold accents and full stage design.",
    languages: ["English", "Twi", "Ga"], motif: "bloom", tone: "gold",
    packages: [
      { name: "Engagement stage", price: 1500000, includes: ["Stage backdrop", "Family seating dressing", "Floral accents"] },
      { name: "Full venue styling", price: 4200000, includes: ["Stage + 30 tables", "Ceiling draping", "Lighting", "Teardown"] },
    ],
    policies: policies.flexible, faqs: [{ q: "Do you supply chairs and tables?", a: "We coordinate with rental partners and include them on one quotation." }], isDemo: true,
  },
  {
    slug: "sample-sao-paulo-sabores", name: "Sabores Buffet (Sample)", category: "caterers", city: "sao-paulo", serviceAreas: ["sao-paulo", "rio-de-janeiro"],
    tagline: "Brazilian churrasco and contemporary menus for big celebrations.", currency: "BRL", fromPrice: 18000, priceUnit: "per person", responseTime: "Usually within 4 hours",
    about: "Full-service catering with churrasco stations, finger-food receptions and plated dinners for 80 to 1,000 guests.",
    languages: ["Portuguese", "English"], motif: "table", tone: "terracotta",
    packages: [
      { name: "Coquetel", price: 18000, unit: "per person", includes: ["12 canapés", "Drinks service 4 hours", "Waiting staff"] },
      { name: "Churrasco completo", price: 32000, unit: "per person", includes: ["Live churrasco", "Salad bar", "Dessert station", "Open bar"] },
    ],
    policies: policies.moderate, faqs: [{ q: "Can you serve vegetarian guests?", a: "Yes — we build a full vegetarian line alongside the churrasco." }], isDemo: true,
  },
  {
    slug: "sample-kigali-hills-conference", name: "Kigali Hills Conference Centre (Sample)", category: "conference-venues", city: "kigali", serviceAreas: ["kigali"],
    tagline: "A 600-seat auditorium with six breakout rooms.", currency: "RWF", fromPrice: 450000000, priceUnit: "per day", responseTime: "Usually within a day",
    about: "Purpose-built for summits and conferences with simultaneous-interpretation booths, high-capacity Wi-Fi and in-house AV.",
    languages: ["English", "French", "Kinyarwanda"], motif: "star", tone: "olive",
    venue: { seated: 600, standing: 900, setting: "indoor", catering: "In-house catering" },
    packages: [
      { name: "Day delegate", price: 4500000, unit: "per delegate", includes: ["Plenary + breakout", "Two coffee breaks", "Lunch", "AV and Wi-Fi"] },
    ],
    policies: policies.strict, faqs: [{ q: "Do you provide interpretation?", a: "Booths are built in; interpreters can be sourced through our partners." }], isDemo: true,
  },
  {
    slug: "sample-zanzibar-tide-weddings", name: "Tide Weddings Zanzibar (Sample)", category: "wedding-planners", city: "zanzibar", serviceAreas: ["zanzibar", "dar-es-salaam"],
    tagline: "Barefoot beach weddings, handled from arrival to farewell.", currency: "USD", fromPrice: 450000, priceUnit: "from", responseTime: "Usually within a day",
    about: "Destination planning for couples travelling to Zanzibar — legal paperwork, guest logistics, beach ceremonies and dhow receptions.",
    languages: ["English", "Kiswahili", "Italian"], motif: "wave", tone: "champagne",
    packages: [
      { name: "Elopement", price: 450000, includes: ["Beach ceremony for two", "Officiant", "Photographer for 2 hours", "Sunset dhow cruise"] },
      { name: "Destination wedding", price: 1800000, includes: ["Full planning", "Guest transfers", "Welcome dinner", "Ceremony and reception"] },
    ],
    policies: policies.moderate, faqs: [{ q: "Can you help with marriage paperwork?", a: "Yes — we guide you through the documents required and timelines for legal ceremonies." }], isDemo: true,
  },
  {
    slug: "sample-mexico-mariachi-real", name: "Mariachi Real (Sample)", category: "live-bands", city: "mexico-city", serviceAreas: ["mexico-city", "cancun"],
    tagline: "Traditional mariachi for serenatas, bodas and quinceañeras.", currency: "MXN", fromPrice: 900000, priceUnit: "per hour", responseTime: "Usually within 3 hours",
    about: "A nine-piece mariachi in full charro dress — serenades, ceremony music and party sets.",
    languages: ["Spanish", "English"], motif: "note", tone: "terracotta",
    packages: [
      { name: "Serenata", price: 900000, unit: "1 hour", includes: ["9 musicians", "Request list", "Travel within CDMX"] },
      { name: "Fiesta", price: 2400000, unit: "3 hours", includes: ["9 musicians", "Ceremony + party", "Sound system"] },
    ],
    policies: policies.flexible, faqs: [{ q: "Do you perform outside Mexico City?", a: "Yes, with travel and accommodation quoted per event." }], isDemo: true,
  },
  {
    slug: "sample-singapore-glow-makeup", name: "Glow Studio (Sample)", category: "makeup-artists", city: "singapore", serviceAreas: ["singapore"],
    tagline: "Bridal make-up for every skin tone, trial included.", currency: "SGD", fromPrice: 65000, priceUnit: "per bride", responseTime: "Usually within 4 hours",
    about: "A team of four artists experienced with Chinese, Malay, Indian and Western bridal looks, including multiple look changes on the day.",
    languages: ["English", "Mandarin", "Malay"], motif: "spark", tone: "champagne",
    packages: [
      { name: "Bridal", price: 65000, includes: ["Trial session", "Make-up and hair", "Touch-ups for 2 hours"] },
      { name: "Bridal party", price: 14000, unit: "per person", includes: ["Make-up", "Simple hair styling"] },
    ],
    policies: policies.moderate, faqs: [{ q: "Can you do multiple looks?", a: "Yes — tea ceremony, ceremony and reception looks are common." }], isDemo: true,
  },
];
