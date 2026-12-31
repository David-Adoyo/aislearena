import { commercial, site } from "@/config/site";

/**
 * Aisle & Arena's legal documents (Kenya). Every rule stated here mirrors how the platform actually
 * behaves; the figures come from config/site.ts and platform settings (migration 0001), so if a
 * setting changes, change the matching sentence here in the same commit.
 */

export type LegalSection = { id: string; h: string; p?: string[]; ul?: string[]; table?: { head: string[]; rows: string[][] } };
export type LegalDoc = { title: string; description: string; updated: string; intro: string[]; sections: LegalSection[] };

export const LEGAL_UPDATED = "30 December 2026";
const C = commercial;

const terms: LegalDoc = {
  title: "Terms of use",
  description: "The agreement between you and Aisle & Arena for planning events, booking event professionals and buying or selling tickets in Kenya.",
  updated: LEGAL_UPDATED,
  intro: [
    `These terms are the agreement between you and ${site.legalName}, a business registered in Kenya under registration number ${site.registrationNumber}, trading as ${site.name} ("we", "us"), the operator of ${site.url.replace("https://", "")} and its apps. They apply whenever you browse the site, create an account, request or accept a quotation, buy a ticket, list a business or sell tickets.`,
    "Please read them with our Privacy notice, Cookie policy and Refund policy, which form part of these terms. By using the site you agree to them. If you do not agree, please do not use the site.",
  ],
  sections: [
    { id: "what-we-do", h: "1. What Aisle & Arena does", p: [
      "Aisle & Arena is a marketplace. We help people plan events, compare and book independent event professionals and venues (together, \"professionals\"), and buy tickets to events run by independent organisers.",
      "When you book a professional, your contract for the service is with that professional, not with us. When you buy a ticket, you buy it from the event's organiser; we sell it on the organiser's behalf as their agent and collect payment for them. Professionals and organisers are responsible for delivering what they list.",
      "We provide the platform, collect and hold payments, apply the policies shown at the time you pay, run checks before badges are shown, and help resolve problems as described in these terms.",
    ] },
    { id: "accounts", h: "2. Your account", ul: [
      "You must be at least 18 years old to create an account, request quotations, list a business or sell tickets. A person under 18 may attend an event using a ticket bought by a parent or guardian, subject to the event's own age rules.",
      "Give accurate details and keep them up to date. You are responsible for activity on your account, so keep access to your email and phone secure. We sign you in with one-time codes; we will never ask you for a code by phone or message.",
      "Staff accounts for businesses must use two-step verification. You must tell us promptly at " + site.supportEmail + " if you think someone else has accessed your account.",
      "You may close your account at any time by emailing " + site.supportEmail + ". We keep the records the law requires us to keep (see the Privacy notice).",
    ] },
    { id: "prices-fees", h: "3. Prices, fees and payment", ul: [
      "Prices are in Kenyan shillings (KES). The first price you see for a ticket includes any booking fee, and the full breakdown is shown before you pay.",
      `Planners and ticket buyers pay no fee to use the planning tools. Free events carry no fee.`,
      `Professionals pay a commission of ${C.serviceCommissionPct}% on completed bookings (${C.foundingVendorCommissionPct}% for founding professionals during their first ${C.foundingPeriodMonths} months). Organisers pay ${C.ticketFeePct}% per paid ticket (${C.foundingTicketFeePct}% for founding organisers during their first ${C.foundingPeriodMonths} months), which they may pass to the buyer, absorb, or include in the ticket price. Current prices are always on our Pricing page; we give businesses at least 30 days' notice of any increase.`,
      "Payments are processed by licensed payment providers (currently Paystack for cards and M-Pesa, and Safaricom M-Pesa directly where available). We never see or store your full card number.",
      "A payment counts as made only once the payment provider confirms it. Tickets are held for " + C.checkoutHoldMinutes + " minutes while you pay; if payment arrives after the hold has ended and the tickets were released, we refund it automatically.",
      "Where VAT or other taxes apply to our fees, they are included in the fee shown or added and shown before you pay.",
    ] },
    { id: "bookings", h: "4. Booking a professional", ul: [
      "A quotation is an offer from the professional. When you accept it and pay the first instalment, a booking is formed between you and the professional on the terms of that quotation.",
      "The quotation's items, payment schedule and cancellation policy are saved with your booking when you accept, and later changes to the professional's profile do not change them.",
      "Pay through Aisle & Arena only. Payments made outside the platform are not covered by our payment protection, refunds or dispute help, and asking clients to pay outside the platform breaks these terms.",
      "After the service date you have 72 hours to report a problem before the booking is marked complete. Professionals are paid their share after completion and a short holding period, which protects you if something goes wrong.",
      "Cancellations and refunds follow the Refund policy and the cancellation policy on your quotation.",
    ] },
    { id: "tickets", h: "5. Buying and using tickets", ul: [
      "Each ticket has its own QR code, signed by us so it cannot be forged or altered. A ticket admits one person once, unless the organiser allows re-entry. The first valid scan wins; later scans of the same code are refused.",
      "Keep your QR code private. Anyone holding a copy of it could use it before you. We are not responsible for entry refused because someone else used a copy of your code.",
      "Where the organiser allows transfers, you may send a ticket to someone through your account up to 24 hours before the event. The transfer gives the ticket a new code and the old code stops working.",
      "Reselling tickets outside the platform, or above face value, is not allowed. Organisers may cancel tickets that were resold or obtained in breach of these terms.",
      "The organiser sets the event's rules (age limits, dress codes, re-entry, prohibited items, searches at the gate) and may refuse entry where those rules are broken. Event details, line-ups and timings are the organiser's responsibility and may change; we pass on changes we are told about.",
      "Refunds for cancelled or postponed events are covered by the Refund policy.",
    ] },
    { id: "businesses", h: "6. Professionals and organisers", p: ["If you list a business or sell tickets, these additional terms apply to you."], ul: [
      "Listings and events must be accurate and lawful: your real business name, real photos you have the right to use, honest prices and clear policies. Events are reviewed before tickets go on sale; listings may be checked at any time. We may decline or remove either.",
      "You are responsible for delivering what you sell, and for the permits, licences, insurance, safety arrangements, capacity limits and venue agreements your service or event requires, including any required by county governments.",
      "Payouts are made only to verified businesses, to an M-Pesa or bank account in the business's or the owner's name. New or changed payout details take effect after a 48-hour security check. Large payouts may need a second approval.",
      `Organisers receive ticket revenue, less fees and any refunds, 3 days after the event ends. Professionals receive their share 3 days after a booking is completed. We may hold payouts while a dispute, chargeback or suspected fraud is investigated.`,
      "If you cancel a booking or an event, buyers receive full refunds, including booking fees, and the cost is deducted from what we owe you. If refunds and chargebacks exceed what we hold for you, you must repay the difference.",
      "You are responsible for your own taxes, including income tax and any VAT and eTIMS invoicing on your sales. Our fees are our income and we account for tax on them.",
      "You must handle buyers' and clients' personal data only to deliver your service or event, keep it secure and not use it for unrelated marketing without their consent.",
      "Paid promotions and placements are labelled \"Sponsored\" and do not change organic ranking.",
    ] },
    { id: "reviews", h: "7. Reviews", ul: [
      "Only clients with a completed booking, or ticket holders whose ticket was scanned at the event, can leave a review, within 30 days.",
      "Reviews must be honest, about your own experience and free of abuse, personal data and promotion. Businesses may reply publicly. We do not remove reviews because they are negative; we remove reviews that break these rules.",
      "Offering anything in exchange for a review, or reviewing your own business or a competitor, is not allowed.",
    ] },
    { id: "conduct", h: "8. Things you must not do", ul: [
      "Break the law, including the Computer Misuse and Cybercrimes Act, or infringe anyone's rights.",
      "Commit fraud, use stolen payment details, copy or forge tickets, or try to get around fees by taking payment off the platform.",
      "Post false, misleading, hateful, sexually explicit or violent content, or harass anyone.",
      "Scrape, overload, probe or interfere with the site, or access accounts or data that are not yours.",
      "Create more than one account to avoid a suspension or to manipulate reviews or ranking.",
    ] },
    { id: "content", h: "9. Content and intellectual property", ul: [
      "The site, its design, software, text and the Aisle & Arena name and logo belong to us or our licensors.",
      "You keep ownership of the photos, logos and text you upload. You give us a non-exclusive, royalty-free licence to host, display, resize and promote that content on the site, in our emails and on our social media for as long as it is listed, and you confirm you have the right to give this licence.",
      "Tell us at " + site.email + " if you believe content on the site infringes your rights and we will act promptly.",
    ] },
    { id: "suspension", h: "10. Suspension and closure", p: [
      "We may suspend or close an account, remove a listing or event, or cancel tickets where we reasonably believe these terms have been broken, where required by law, or to protect users from fraud or harm. Where we can, we will tell you why and give you a chance to respond. Money owed to buyers is refunded; money owed to a business is paid after any refunds and chargebacks are settled.",
    ] },
    { id: "liability", h: "11. Our responsibility to you", ul: [
      "We provide the platform with reasonable care and skill. We are responsible for our own services: running the site, handling payments and applying our policies.",
      "We are not responsible for the acts or omissions of professionals, organisers or venues, or for the quality, safety or legality of their services or events, except where we have failed to meet our own obligations.",
      "Our total liability to you for any claim is limited to the fees you paid us in the 12 months before the claim, or KES 10,000 if greater. We are not liable for indirect or consequential loss, or for events beyond our reasonable control.",
      "Nothing in these terms limits your rights under the Consumer Protection Act, 2012 or any other law that cannot be excluded, or our liability for death or personal injury caused by our negligence, or for fraud.",
      "Businesses agree to cover our reasonable losses caused by their breach of these terms or of the law, including refunds, chargebacks and fines resulting from their services or events.",
    ] },
    { id: "complaints", h: "12. Complaints and disputes", ul: [
      "Tell us first: email " + site.supportEmail + " with your booking or order reference. We acknowledge complaints within 2 working days and aim to resolve them within 14 days.",
      "For a booking, raise a problem within 72 hours after the service date so we can hold the professional's payment while we look into it. We review both sides and may refund all or part of a payment.",
      "If we cannot resolve a dispute, either of us may refer it to mediation in Nairobi before going to court. You may also contact the Competition Authority of Kenya about consumer matters.",
    ] },
    { id: "changes", h: "13. Changes to these terms", p: [
      "We may update these terms to reflect changes in the law or in our services. We will post the new version here with its date, and email account holders about significant changes at least 14 days before they take effect. Bookings and tickets keep the terms and policies that applied when you paid.",
    ] },
    { id: "law", h: "14. Law and contact", p: [
      "These terms are governed by the laws of Kenya, and the courts of Kenya have jurisdiction.",
      `Questions about these terms: ${site.email}. Help with an order, booking or account: ${site.supportEmail}.`,
    ] },
  ],
};

const privacy: LegalDoc = {
  title: "Privacy notice",
  description: "How Aisle & Arena collects, uses, shares and protects personal data, and your rights under Kenya's Data Protection Act, 2019.",
  updated: LEGAL_UPDATED,
  intro: [
    `${site.legalName} (business registration number ${site.registrationNumber}), trading as ${site.name}, is the data controller for the personal data described here. We follow the Data Protection Act, 2019 and its regulations. This notice explains what we collect, why, who we share it with, how long we keep it and how to use your rights.`,
    `Contact us about privacy at ${site.supportEmail}, with "Privacy" in the subject line.`,
  ],
  sections: [
    { id: "collect", h: "1. What we collect", table: { head: ["Data", "When", "Examples"], rows: [
      ["Account details", "When you sign up or sign in", "Name, email address, phone number, sign-in history, two-step verification settings (staff)"],
      ["Orders and tickets", "When you buy or receive tickets", "Ticket holder names, buyer email and phone, order history, scans at the gate"],
      ["Bookings and planning", "When you plan or book", "Event date, guest count, budget, messages, quotations, payment schedule, reviews"],
      ["Payments", "When you pay or are paid", "Payment reference, method, amount, M-Pesa number; payout account details for businesses. Card numbers go directly to the payment provider and never reach us."],
      ["Business information", "When you list a business or sell tickets", "Business name, registration and identity documents for verification, team members, photos, logos"],
      ["Device and usage", "When you use the site", "IP address, browser type, pages requested, error logs, approximate country (from the IP address)"],
      ["Marketing preferences", "When you opt in or out", "Your choices and the date of each change"],
    ] } },
    { id: "why", h: "2. Why we use it, and our legal basis", ul: [
      "To provide what you ask for: accounts, tickets, bookings, payments, payouts and support (performance of a contract).",
      "To keep the platform safe: preventing fraud, forged tickets and account takeovers, and verifying businesses before badges are shown (legitimate interests, and legal obligations).",
      "To meet legal duties: keeping financial and tax records and responding to lawful requests (legal obligation).",
      "To send service messages: receipts, tickets, booking updates and reminders you can switch off in your notification settings (contract and legitimate interests).",
      "To send offers and event newsletters, only if you opted in. You can unsubscribe with one click in any marketing email or in your account (consent).",
      "To improve the site using error logs and aggregated, non-identifying statistics (legitimate interests).",
    ] },
    { id: "share", h: "3. Who we share it with", ul: [
      "The professional you book or the organiser whose ticket you buy receives what they need to serve you: your name, contact details, booking details or ticket holder names. They must use it only for that purpose.",
      "Gate staff for an event can see ticket holder names when scanning. Scanners working offline keep that list on the device for up to 24 hours, after which it expires.",
      "Service providers who process data for us under contract: Supabase (database), Vercel (hosting), Resend (email), Paystack and Safaricom (payments), Google (only if you choose \"Continue with Google\") and an SMS provider for text messages.",
      "Authorities, courts or regulators where the law requires, and professional advisers under confidentiality.",
      "A buyer of our business, if Aisle & Arena is sold or merged, under the same protections.",
      "We do not sell personal data, and we do not share it with advertisers.",
    ] },
    { id: "transfers", h: "4. Data stored outside Kenya", p: [
      "Our database and hosting run in the European Union (Paris, France), and some providers process data in other countries. We transfer data only to providers that give appropriate safeguards for its security and protection, as section 48 of the Data Protection Act requires, and only what they need for the service.",
    ] },
    { id: "keep", h: "5. How long we keep it", ul: [
      "Account data: while your account is open, and up to 12 months after you close it, to handle any remaining questions or disputes.",
      "Orders, bookings, payments and payouts: at least 5 years, as Kenyan tax law requires, then deleted or anonymised.",
      "Identity and business documents: until verification is complete and for as long as the badge is shown, then up to 12 months.",
      "Sign-in codes expire within 10 minutes. Server logs are kept for up to 90 days.",
      "Marketing records: until you unsubscribe, then a record of the opt-out so we never email you again.",
    ] },
    { id: "rights", h: "6. Your rights", p: ["Under the Data Protection Act you have the right to:"], ul: [
      "be told how your data is used (this notice);",
      "get a copy of your personal data;",
      "correct data that is wrong or incomplete;",
      "have data deleted, unless we must keep it by law (for example financial records);",
      "object to processing based on our legitimate interests, and to direct marketing at any time;",
      "receive your data in a portable format, and withdraw consent you have given.",
    ] },
    { id: "exercise", h: "7. How to use your rights", p: [
      `Email ${site.supportEmail} from the address on your account. We may ask you to confirm your identity. We respond within 30 days, and there is no charge.`,
      "If you are unhappy with our response, you may complain to the Office of the Data Protection Commissioner (www.odpc.go.ke).",
    ] },
    { id: "security", h: "8. How we protect it", ul: [
      "Data is encrypted in transit and at rest. Access is limited to people who need it, and staff accounts need two-step verification.",
      "Each person can see only their own records; business teams see only their own organisation's data. This is enforced in the database itself.",
      "Ticket QR codes contain no personal data: only a ticket number and a digital signature.",
      "If a personal data breach puts you at risk, we notify the Data Protection Commissioner within 72 hours and tell you without undue delay.",
    ] },
    { id: "children", h: "9. Children", p: [
      "Our services are for adults. We do not knowingly collect data from children under 18, except a child's name on a ticket provided by their parent or guardian. If you believe a child has given us data, contact us and we will delete it.",
    ] },
    { id: "changes", h: "10. Changes", p: [
      "We will post updates to this notice here with the date at the top, and tell account holders about significant changes by email.",
    ] },
  ],
};

const cookies: LegalDoc = {
  title: "Cookie policy",
  description: "The cookies and on-device storage Aisle & Arena uses. We use only what the site needs to work, with no advertising or tracking cookies.",
  updated: LEGAL_UPDATED,
  intro: [
    "Cookies are small files a website stores in your browser. We also use your browser's local storage for a few features. We use only what the site needs to work and to remember your choices. We do not use advertising cookies, cross-site tracking or third-party analytics, so there is nothing to opt out of.",
  ],
  sections: [
    { id: "cookies", h: "1. Cookies we set", table: { head: ["Name", "Purpose", "How long"], rows: [
      ["aa_session", "Keeps you signed in, securely", "Until you sign out, up to 30 days"],
      ["aa_mfa", "Remembers that you completed two-step verification (staff)", "Up to 12 hours"],
      ["aa_signin_email, aa_signin_phone", "Remembers where we sent your sign-in code", "15 minutes"],
      ["aa_recovery", "Shows your recovery codes once after you set up two-step verification", "5 minutes"],
      ["aa_g_state, aa_g_verifier, aa_g_next", "Secures \"Continue with Google\" and returns you to the right page", "10 minutes"],
      ["aa_last_order", "Lets you get back to a ticket order you just placed without an account", "7 days"],
      ["aa_lang", "Remembers your language (English or Kiswahili)", "1 year"],
      ["aa_lang_ack", "Remembers that you dismissed the language suggestion", "180 days"],
      ["aa_country", "Your approximate country, from your connection, to show relevant cities", "30 days"],
    ] } },
    { id: "storage", h: "2. Information kept on your device", table: { head: ["Item", "Purpose", "How long"], rows: [
      ["aa_plan_v1", "Your planning checklist and budget, saved privately on this device", "Until you clear it"],
      ["aa.recent.v1", "Recently viewed listings and events, shown only to you", "Until you clear it"],
      ["aa_announce_v1", "Remembers that you closed the announcement ribbon", "Until you clear it"],
      ["Offline scanner list", "Gate staff only: the event's ticket list for scanning without internet", "Expires after 24 hours"],
    ] } },
    { id: "third", h: "3. Third parties", p: [
      "When you pay, Paystack's secure page may set its own cookies to process the payment and prevent fraud; its own policy applies. If you choose \"Continue with Google\", Google's policies apply on its sign-in page. Embedded maps or videos may set their providers' cookies only when you open them.",
    ] },
    { id: "control", h: "4. Your choices", p: [
      "Because these cookies are needed for the site to work, they do not need consent. You can still block or delete cookies in your browser settings; if you do, signing in and checkout will not work. Clearing your browser's site data removes the information kept on your device.",
      "If we ever add optional analytics or marketing cookies, we will ask for your consent first and update this policy.",
    ] },
  ],
};

const refunds: LegalDoc = {
  title: "Refund policy",
  description: "When ticket buyers and clients get money back on Aisle & Arena: cancelled and postponed events, service booking cancellations, disputes and how long refunds take.",
  updated: LEGAL_UPDATED,
  intro: [
    "This policy explains when you get money back for tickets and service bookings. It forms part of our Terms of use and does not affect your rights under Kenyan consumer law.",
  ],
  sections: [
    { id: "cancelled", h: "1. Event cancelled", ul: [
      "If an organiser cancels an event, every ticket holder gets a full refund, including the booking fee, automatically. You do not need to ask.",
      "Refunds go back to the payment method you used.",
    ] },
    { id: "postponed", h: "2. Event postponed or materially changed", ul: [
      "If an event is moved to a new date, your ticket stays valid for the new date.",
      "If you cannot attend the new date, you may ask for a full refund, including the booking fee, within 14 days of the announcement or before the new date, whichever comes first.",
      "The same applies if the venue moves to another town or the headline act announced at the time you bought is replaced.",
    ] },
    { id: "change-of-mind", h: "3. Changing your mind about a ticket", ul: [
      "Tickets are for a specific event and date, so they are not refundable if you change your mind, unless the organiser's own refund policy (shown at checkout, before you pay) allows it.",
      "Where the organiser allows transfers, you can send your ticket to someone else from your account up to 24 hours before the event instead.",
      "When the organiser's policy allows a refund on request, the booking fee is not refunded.",
    ] },
    { id: "late-payment", h: "4. Payments that arrive late", p: [
      "Tickets are held for " + C.checkoutHoldMinutes + " minutes while you pay. If your payment is confirmed after the hold has ended and the tickets were released to other buyers, the full amount is refunded automatically.",
    ] },
    { id: "bookings", h: "5. Service bookings", p: ["Each quotation shows its cancellation policy, which is saved with your booking when you accept. The common policies are:"],
      table: { head: ["Policy", "If you cancel"], rows: [
        ["Flexible", "Full refund up to 7 days before the event; 50% up to 1 day before; no refund after that."],
        ["Moderate", "Full refund up to 30 days before; 50% up to 14 days before; no refund after that."],
        ["Strict", "50% refund up to 60 days before; no refund after that."],
        ["Custom", "As written on the quotation."],
      ] } },
    { id: "bookings-more", h: "6. When the professional cancels or doesn't deliver", ul: [
      "If the professional cancels, you get a full refund of everything paid, including any fees.",
      "If the service was not delivered or was significantly different from the quotation, report it within 72 hours after the service date. We hold the professional's payment while we review both sides, and may refund all or part of what you paid.",
      "The percentage applies to the amounts you have paid at the time you cancel. Fees are refunded only when the professional or the event cancels.",
    ] },
    { id: "how-long", h: "7. How long refunds take", ul: [
      "We start automatic refunds straight away and other approved refunds within 2 working days.",
      "M-Pesa refunds usually arrive within 3 working days. Card refunds usually take 5 to 10 working days to appear, depending on your bank.",
      "You will get an email when a refund is started. If it has not arrived after these times, contact us with your order or booking reference.",
    ] },
    { id: "ask", h: "8. How to ask for a refund", p: [
      `Email ${site.supportEmail} with your order or booking reference and the reason. We reply within 2 working days.`,
      "Please contact us before asking your bank to reverse a card payment, as we can usually resolve it faster. If a chargeback is raised, the related tickets are cancelled while it is investigated.",
    ] },
  ],
};

export const LEGAL_DOCS: Record<string, LegalDoc> = { terms, privacy, cookies, refunds };
