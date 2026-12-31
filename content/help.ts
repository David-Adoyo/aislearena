import { commercial as C, site } from "@/config/site";

/** Help centre answers. Each one describes how the site actually works today. */
export type HelpTopic = { id: string; title: string; items: { q: string; a: string }[] };

export const HELP: HelpTopic[] = [
  { id: "account", title: "Your account", items: [
    { q: "How do I sign in?", a: "Enter your email on the sign-in page and we'll email you a 6-digit code. There is no password to remember. Codes expire after 10 minutes and work once." },
    { q: "I didn't get my sign-in code.", a: `Check your spam or promotions folder and make sure the email address is spelt correctly. Codes come from ${site.email}. You can ask for a new code after a minute. If it still doesn't arrive, email ${site.supportEmail}.` },
    { q: "Do I need an account to buy tickets?", a: "No. You can check out as a guest with your name and email; your tickets are emailed to you. If you later sign in with the same email, the tickets appear in your account automatically." },
    { q: "How do I change my notifications?", a: "Go to My account, then Notifications. You can switch reminders and offers on or off for email and text. Receipts, tickets and sign-in codes are always sent." },
    { q: "How do I close my account or get a copy of my data?", a: `Email ${site.supportEmail} from your account's email address. We reply within 30 days. Financial records are kept for 5 years as Kenyan tax law requires; everything else is deleted.` },
  ] },
  { id: "tickets", title: "Tickets", items: [
    { q: "How do I buy tickets?", a: "Open an event, choose your tickets and press Checkout. Enter the name for the tickets and your email, accept the terms, and press Reserve tickets. Your tickets are held for " + C.checkoutHoldMinutes + " minutes while you pay by M-Pesa or card." },
    { q: "Are ticket prices shown with fees?", a: "Yes. The first price you see includes the booking fee, and the full breakdown is shown before you pay. Free events have no fees." },
    { q: "Where are my tickets?", a: "In the email we send after payment, and under My account, then Tickets, if you signed in with the same email. Each ticket has its own QR code." },
    { q: "How do I get in at the gate?", a: "Show your QR code on your phone, at full brightness. A screenshot works if you have no signal. Each code admits one person once, so don't share it: whoever scans first gets in." },
    { q: "Why does my QR code have a logo or colours?", a: "Organisers can brand their tickets with the event's colours and logo. Every code is still checked by its digital signature at the gate, so a branded code is exactly as secure as a plain one." },
    { q: "Can I transfer a ticket to someone else?", a: "If the organiser allows it, yes: open the ticket in your account and enter your friend's email, up to 24 hours before the event. They accept it in their account, it gets a new QR code, and your old code stops working." },
    { q: "Can I buy tickets for other people?", a: "Yes. At checkout you can put a different name on each ticket. Send each person their ticket by transfer, or show the codes yourself at the gate." },
    { q: "Is reselling tickets allowed?", a: "Only through the official transfer in your account, and never above face value. Tickets resold elsewhere may be cancelled by the organiser." },
  ] },
  { id: "payments", title: "Payments and refunds", items: [
    { q: "How can I pay?", a: "By M-Pesa or by card (Visa or Mastercard), on a secure payment page. We never see or store your full card number." },
    { q: "My payment went through but I have no tickets.", a: `Wait a minute and refresh the payment page; it checks with the payment provider again. If the ${C.checkoutHoldMinutes}-minute hold ran out before your payment arrived, the money is refunded automatically. Otherwise email ${site.supportEmail} with your order reference (it starts with TK-).` },
    { q: "What happens if an event is cancelled?", a: "Every ticket holder gets a full refund, including the booking fee, automatically, to the payment method they used. You don't need to ask." },
    { q: "What if an event is postponed?", a: "Your ticket is valid for the new date. If you can't make it, you can ask for a full refund within 14 days of the announcement or before the new date, whichever comes first." },
    { q: "Can I get a refund if I can't go?", a: "Only if the organiser's refund policy, shown at checkout, allows it. You can usually transfer the ticket to someone else instead." },
    { q: "How long do refunds take?", a: "M-Pesa refunds usually arrive within 3 working days; card refunds take 5 to 10 working days depending on your bank. We email you when a refund starts. See the Refund policy for details." },
  ] },
  { id: "planning", title: "Planning and booking professionals", items: [
    { q: "How do I request a quote?", a: "Open a professional's profile and press Request a quote. Describe your event, date, guest count and budget. They reply with an itemised quotation you can compare side by side with others." },
    { q: "How do deposits and payments work?", a: "When you accept a quotation you pay the first instalment, usually a deposit, through the site. The rest follows the payment schedule on your booking, and we remind you before each payment is due." },
    { q: "What if I need to cancel a booking?", a: "Open the booking in your account. The cancellation policy you accepted (flexible, moderate, strict or custom) sets how much is refunded, and the booking page shows the amount before you confirm." },
    { q: "Something went wrong with my service. What do I do?", a: "Report a problem from the booking page within 72 hours after the service date. We hold the professional's payment while we review both sides, and may refund all or part of what you paid." },
    { q: "Why should I pay through Aisle & Arena?", a: "Payments through the site are protected: professionals are paid only after the service, policies are saved when you accept, and we help if something goes wrong. Payments made outside the site are not covered." },
    { q: "Is the planning tool free?", a: "Yes. The checklist, budget split, guest list and schedule are free for everyone. Without an account your plan is saved privately on your device." },
  ] },
  { id: "business", title: "For professionals and venues", items: [
    { q: "How do I list my business?", a: "Go to List your business and create your account. A five-step setup guides you through your profile, your first listing with packages and prices, photos, payout details and verification. Set the listing to Live when you're ready for enquiries." },
    { q: "What does it cost?", a: `Listing is free. You pay ${C.serviceCommissionPct}% commission on completed bookings, or ${C.foundingVendorCommissionPct}% for your first ${C.foundingPeriodMonths} months as a founding professional. There is no monthly fee unless you choose a Pro plan.` },
    { q: "When do I get paid?", a: "Once your business is verified, your share of each payment is paid to your M-Pesa or bank account 3 days after the booking is completed, provided no problem has been reported." },
    { q: "How do I get a Verified badge?", a: "Submit your documents in the last step of your business setup. We check them by hand, usually within 2 working days, and never show them publicly. Verified businesses rank higher and can receive payouts." },
    { q: "How do reviews work?", a: "Only clients with a completed booking can review you, within 30 days. You can reply publicly to every review. We never remove a review just because it's negative." },
  ] },
  { id: "organisers", title: "For event organisers", items: [
    { q: "How do I start selling tickets?", a: "Go to Sell tickets, create your organiser account, add your event and ticket types, then submit it for review. Our team checks events before tickets go on sale, usually within one working day." },
    { q: "How much does it cost?", a: `Setting up is free. The fee is ${C.ticketFeePct}% per paid ticket (${C.foundingTicketFeePct}% for your first ${C.foundingPeriodMonths} months if you join during our launch), which you can pass to buyers, absorb, or include in your price. Free events cost nothing.` },
    { q: "When do I get my ticket money?", a: "Ticket revenue, less fees and any refunds, is paid to your M-Pesa or bank account 3 days after the event ends." },
    { q: "How does scanning at the gate work?", a: "Add your gate staff under Gates & staff. They open the scanner on any Android phone with Chrome. It checks every code's signature and admits each ticket once, even if two gates scan the same code at the same moment. Download the offline list before doors open in case the signal drops." },
    { q: "Can I brand my tickets?", a: "Yes, free: under Ticket design choose your colours, a message and a logo. Your logo, or a short text, also goes in the centre of every ticket's QR code." },
  ] },
  { id: "safety", title: "Safety and privacy", items: [
    { q: "How do I spot a scam?", a: "We will never ask for your sign-in code, PIN or card details by phone, text or social media. Only pay on aislearena.co.ke or on the payment page it opens. Be wary of anyone selling tickets outside the site or asking you to pay a professional directly." },
    { q: "What's in my QR code?", a: "Only a ticket number and a digital signature. There is no name, email or phone number in it." },
    { q: "How do I report a listing, event or user?", a: `Email ${site.supportEmail} with a link and what happened. We review every report and act within 2 working days, faster for safety concerns.` },
  ] },
  { id: "languages", title: "Languages", items: [
    { q: "Which languages is Aisle & Arena available in?", a: "English and Kiswahili. Switch between them from the globe icon in the header. Help pages and legal documents are in English." },
  ] },
];
