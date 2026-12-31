import { commercial } from "@/config/site";

/**
 * Copy for the "List your business" landing page, which is also where the professional ads land.
 * English and Swahili (the launch market); other languages fall back to English.
 * Every claim must match config/site.ts and the pricing page — no invented numbers or testimonials.
 */
const pct = commercial.foundingVendorCommissionPct;
const months = commercial.foundingPeriodMonths;

export const vendorPitch = {
  en: {
    eyebrow: "For event professionals in Kenya",
    titleA: "Your next booking",
    titleB: "is planning right now.",
    lead: "Couples, families and companies across Kenya are planning weddings, ruracio, birthdays and launches. List your business where they're looking, and answer them with a proper quote.",
    cta: "List my business",
    ctaNote: "Takes about two minutes. Free to list.",
    facts: [
      ["To join", "Free"],
      ["Founding commission", `${pct}% for ${months} months`],
      ["Payouts", "M-Pesa or bank"],
    ],
    tradesTitle: "Built for",
    trades: ["Photographers", "Videographers", "Caterers", "DJs", "Live bands", "MCs", "Florists", "Décor", "Venues", "Planners", "Cake designers", "Make-up artists", "Tents & furniture", "Sound & lighting", "Security", "Transport"],
    howTitle: "How you get booked",
    steps: [
      ["List", "Set up a storefront with your packages, prices from, photos, service areas and policies. Clients see exactly what they're getting."],
      ["Quote", "Enquiries arrive with the date, guest count, budget and town. Reply with an itemised quote they can compare line by line."],
      ["Get paid", "The client pays a deposit through the site by M-Pesa or card. You see every payment and payout on your statement."],
    ],
    costTitle: "What it costs",
    costLead: "Nothing to join and no monthly minimum. You pay commission only on bookings you win through the site.",
    costRows: [
      ["Joining and your storefront", "Free"],
      ["Enquiries and quotes", "Unlimited"],
      [`Commission for founding professionals, first ${months} months`, `${pct}%`],
      ["Standard commission after that", `${commercial.serviceCommissionPct}%`],
    ],
    getTitle: "What you get",
    gets: [
      "A storefront page that shows up when people search for your service and town",
      "Enquiries with the details you need to quote, not \"how much?\" in your DMs",
      "Itemised, versioned quotes that turn into a booking in one click",
      "Deposits and balances tracked for you, with due dates on your statement",
      "A listing checked by our team, so clients know you're a real business",
    ],
    faqTitle: "Questions professionals ask",
    faqs: [
      ["Do I pay anything to join?", "No. Listing and receiving enquiries are free. Commission applies only when a client books and pays you through Aisle & Arena."],
      ["Who counts as a founding professional?", `Businesses that join during our launch. You pay ${pct}% commission instead of ${commercial.serviceCommissionPct}% for your first ${months} months.`],
      ["How do I get paid?", "Clients pay deposits and balances through the site. Payouts go to your M-Pesa or bank account, and every one appears on your statement."],
      ["What happens after I apply?", "We review every application by hand and reply within two working days. Once approved, you set up your storefront and start receiving enquiries."],
    ],
    applyTitle: "List your business",
    applyLead: "Two minutes now. We reply within two working days.",
    stickyCta: "List my business — free",
  },
  sw: {
    eyebrow: "Kwa wataalamu wa sherehe Kenya",
    titleA: "Kazi yako ijayo",
    titleB: "inapangwa sasa hivi.",
    lead: "Maharusi, familia na makampuni kote Kenya wanapanga harusi, ruracio, siku za kuzaliwa na uzinduzi. Orodhesha biashara yako mahali wanapotafuta, na uwajibu kwa nukuu kamili.",
    cta: "Orodhesha biashara yangu",
    ctaNote: "Inachukua dakika mbili hivi. Bure kuorodhesha.",
    facts: [
      ["Kujiunga", "Bure"],
      ["Kamisheni ya waanzilishi", `${pct}% kwa miezi ${months}`],
      ["Malipo", "M-Pesa au benki"],
    ],
    tradesTitle: "Imejengwa kwa",
    trades: ["Wapiga picha", "Wapiga video", "Wapishi", "Ma-DJ", "Bendi", "Ma-MC", "Wauza maua", "Mapambo", "Kumbi", "Wapangaji", "Wapambaji keki", "Wasanii wa urembo", "Mahema na samani", "Sauti na taa", "Ulinzi", "Usafiri"],
    howTitle: "Jinsi unavyopata kazi",
    steps: [
      ["Orodhesha", "Tengeneza ukurasa wako wenye vifurushi, bei za kuanzia, picha, maeneo unayohudumia na masharti yako. Wateja wanaona kila kitu wazi."],
      ["Toa nukuu", "Maombi yanakuja na tarehe, idadi ya wageni, bajeti na mji. Jibu kwa nukuu yenye kila kipengele ambayo wanaweza kulinganisha."],
      ["Lipwa", "Mteja analipa amana kupitia tovuti kwa M-Pesa au kadi. Unaona kila malipo kwenye taarifa yako."],
    ],
    costTitle: "Gharama",
    costLead: "Hakuna ada ya kujiunga wala kiwango cha chini cha kila mwezi. Unalipa kamisheni tu kwa kazi unazopata kupitia tovuti.",
    costRows: [
      ["Kujiunga na ukurasa wako", "Bure"],
      ["Maombi na nukuu", "Bila kikomo"],
      [`Kamisheni ya waanzilishi, miezi ${months} ya kwanza`, `${pct}%`],
      ["Kamisheni ya kawaida baada ya hapo", `${commercial.serviceCommissionPct}%`],
    ],
    getTitle: "Unachopata",
    gets: [
      "Ukurasa unaoonekana watu wanapotafuta huduma yako na mji wako",
      "Maombi yenye maelezo unayohitaji kutoa nukuu, si \"bei gani?\" kwenye DM",
      "Nukuu zenye kila kipengele zinazogeuka kuwa kazi kwa kubofya mara moja",
      "Amana na salio zinafuatiliwa kwa ajili yako, na tarehe za kulipa kwenye taarifa yako",
      "Ukurasa uliokaguliwa na timu yetu, ili wateja wajue wewe ni biashara halisi",
    ],
    faqTitle: "Maswali ya wataalamu",
    faqs: [
      ["Je, nalipa chochote kujiunga?", "Hapana. Kuorodhesha na kupokea maombi ni bure. Kamisheni inatozwa tu mteja anapokuweka na kukulipa kupitia Aisle & Arena."],
      ["Mwanzilishi ni nani?", `Biashara zinazoidhinishwa wakati wa uzinduzi wetu. Unalipa kamisheni ya ${pct}% badala ya ${commercial.serviceCommissionPct}% kwa miezi ${months} ya kwanza.`],
      ["Nitalipwa vipi?", "Wateja wanalipa amana na salio kupitia tovuti. Malipo yanaenda kwenye M-Pesa au akaunti yako ya benki, na kila moja linaonekana kwenye taarifa yako."],
      ["Nini kinafuata baada ya kuomba?", "Tunakagua kila ombi wenyewe na kujibu ndani ya siku mbili za kazi. Ukiidhinishwa, unatengeneza ukurasa wako na kuanza kupokea maombi."],
    ],
    applyTitle: "Orodhesha biashara yako",
    applyLead: "Dakika mbili sasa. Tunajibu ndani ya siku mbili za kazi.",
    stickyCta: "Orodhesha biashara — bure",
  },
} as const;

export type VendorPitch = (typeof vendorPitch)["en"];
