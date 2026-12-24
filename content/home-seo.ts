import { commercial } from "@/config/site";

/**
 * Homepage search copy: the line that opens the H1, popular-search links and visible FAQs
 * (also published as FAQPage data). Written for "event tickets Kenya", "buy tickets M-Pesa",
 * "sell tickets online Kenya" and "book event venues / professionals" searches. Claims match
 * config/site.ts and built features only.
 */
export const homeSeo = {
  en: {
    title: "Event Tickets & Event Booking in Kenya | Aisle & Arena",
    description: "Buy event tickets with M-Pesa, sell tickets to your own events, and book venues, photographers, caterers and planners across Kenya, all in one account.",
    h1Lead: "Event tickets, venues and event professionals in Kenya",
    popularTitle: "Popular on Aisle & Arena",
    popular: [
      ["Events in Kenya", "/events"],
      ["Events in Nairobi", "/events/nairobi"],
      ["Events in Mombasa", "/events/mombasa"],
      ["Sell tickets online", "/sell-tickets"],
      ["Wedding venues", "/wedding-venues"],
      ["Conference venues", "/conference-venues"],
      ["Party venues", "/party-venues"],
      ["Wedding planners", "/wedding-planners"],
      ["Event planners", "/event-planners"],
      ["Wedding photographers", "/wedding-photographers"],
      ["Caterers", "/caterers"],
      ["Sound and lighting", "/sound-and-lighting"],
      ["Tent and furniture hire", "/tent-and-furniture-hire"],
      ["Event venues in Nairobi", "/locations/nairobi"],
    ],
    faqTitle: "Questions people ask",
    faqs: [
      ["How do I buy event tickets in Kenya?", "Find the event on Aisle & Arena, choose your tickets and pay by M-Pesa or card. Your QR tickets arrive by email straight away and stay in your account; show them at the gate."],
      ["Can I pay for tickets with M-Pesa?", "Yes. Enter your M-Pesa number at checkout and approve the prompt on your phone with your PIN. The total, including any booking fee, is shown before you pay."],
      ["How do I sell tickets for my event?", `Create a free organiser account, add your event and ticket types and publish. Buyers pay by M-Pesa or card and you scan their QR tickets at the gate. Free events are free; paid tickets carry a ${commercial.ticketFeePct}% fee.`],
      ["How do I book a venue, photographer or caterer?", "Open a professional's page and request a quote with your date, guest count and budget. They reply with an itemised quote; accept it and pay the deposit through the site to confirm the booking."],
      ["Is my deposit protected?", "Deposits paid through Aisle & Arena are held until the service is delivered, and each booking shows its cancellation and refund terms before you pay."],
      ["Is it free to list my business?", `Yes. Listing and receiving enquiries are free. Commission applies only to bookings you win through the site: ${commercial.foundingVendorCommissionPct}% for founding professionals for their first ${commercial.foundingPeriodMonths} months, then ${commercial.serviceCommissionPct}%.`],
    ],
  },
  sw: {
    title: "Tiketi za Matukio na Kuhifadhi Huduma Kenya | Aisle & Arena",
    description: "Nunua tiketi za matukio kwa M-Pesa, uza tiketi za matukio yako, na uhifadhi kumbi, wapiga picha, wapishi na wapangaji kote Kenya, kwa akaunti moja.",
    h1Lead: "Tiketi za matukio, kumbi na wataalamu wa sherehe Kenya",
    popularTitle: "Maarufu kwenye Aisle & Arena",
    popular: [
      ["Matukio Kenya", "/events"],
      ["Matukio Nairobi", "/events/nairobi"],
      ["Matukio Mombasa", "/events/mombasa"],
      ["Uza tiketi mtandaoni", "/sell-tickets"],
      ["Kumbi za harusi", "/wedding-venues"],
      ["Kumbi za makongamano", "/conference-venues"],
      ["Kumbi za sherehe", "/party-venues"],
      ["Wapangaji wa harusi", "/wedding-planners"],
      ["Wapangaji wa matukio", "/event-planners"],
      ["Wapiga picha wa harusi", "/wedding-photographers"],
      ["Wapishi", "/caterers"],
      ["Sauti na taa", "/sound-and-lighting"],
      ["Mahema na samani", "/tent-and-furniture-hire"],
      ["Kumbi za matukio Nairobi", "/locations/nairobi"],
    ],
    faqTitle: "Maswali yanayoulizwa",
    faqs: [
      ["Nanunuaje tiketi za matukio Kenya?", "Tafuta tukio kwenye Aisle & Arena, chagua tiketi zako na ulipe kwa M-Pesa au kadi. Tiketi zako za QR zinafika kwa barua pepe papo hapo na kubaki kwenye akaunti yako; zionyeshe langoni."],
      ["Naweza kulipia tiketi kwa M-Pesa?", "Ndiyo. Weka nambari yako ya M-Pesa wakati wa malipo na uidhinishe ombi kwenye simu kwa PIN yako. Jumla, pamoja na ada yoyote ya huduma, inaonyeshwa kabla ya kulipa."],
      ["Nauzaje tiketi za tukio langu?", `Fungua akaunti ya mwandaaji bure, weka tukio na aina za tiketi kisha uchapishe. Wanunuzi hulipa kwa M-Pesa au kadi na unachanganua tiketi zao za QR langoni. Matukio ya bure ni bure; tiketi zilizolipiwa zina ada ya ${commercial.ticketFeePct}%.`],
      ["Nahifadhije ukumbi, mpiga picha au mpishi?", "Fungua ukurasa wa mtaalamu na uombe nukuu ukitaja tarehe, idadi ya wageni na bajeti. Atajibu kwa nukuu yenye kila kipengele; ikubali na ulipe amana kupitia tovuti ili kuthibitisha."],
      ["Je, amana yangu inalindwa?", "Amana zinazolipwa kupitia Aisle & Arena hushikiliwa hadi huduma itolewe, na kila uhifadhi unaonyesha masharti ya kughairi na kurejeshewa pesa kabla ya kulipa."],
      ["Je, ni bure kuorodhesha biashara yangu?", `Ndiyo. Kuorodhesha na kupokea maombi ni bure. Kamisheni inatozwa tu kwa kazi unazopata kupitia tovuti: ${commercial.foundingVendorCommissionPct}% kwa wataalamu waanzilishi kwa miezi ${commercial.foundingPeriodMonths} ya kwanza, kisha ${commercial.serviceCommissionPct}%.`],
    ],
  },
};
