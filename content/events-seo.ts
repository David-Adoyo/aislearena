import { commercial } from "@/config/site";

/**
 * Search copy for the events listing (/events): short title, intro and FAQs (also FAQPage data).
 * Aimed at "events in Kenya", "events in Nairobi this weekend" and "buy tickets M-Pesa".
 */
export const eventsSeo = {
  en: {
    title: "Events in Kenya — Buy Tickets with M-Pesa",
    description: "Concerts, festivals, conferences, comedy and church events in Nairobi, Mombasa, Kisumu and across Kenya. Pay by M-Pesa or card and get QR tickets instantly.",
    h1: "Events in Kenya",
    lead: "Concerts, festivals, conferences, comedy nights and more across Kenya. Pay by M-Pesa or card and your QR tickets arrive by email straight away.",
    intro: [
      "Every event here is listed by a verified organiser, with the venue, date, line-up and ticket prices on one page. The total you pay, including any booking fee, is shown before you check out.",
      "Tickets are QR codes, sent by email and kept in your account. Each one works once at the gate, and if you can't go you can transfer a ticket to a friend.",
    ],
    faqTitle: "Buying tickets: questions people ask",
    faqs: [
      ["How do I buy tickets for an event?", "Open the event, choose your ticket type and quantity, and pay by M-Pesa or card. You don't need an account to buy; your QR tickets arrive by email straight away."],
      ["How do I pay with M-Pesa?", "Enter your M-Pesa number at checkout and approve the prompt that appears on your phone with your PIN. Your tickets are issued as soon as the payment goes through."],
      ["Where are my tickets after I buy?", "In your email and in your account under Tickets. Show the QR code on your phone at the gate; there's no need to print it."],
      ["Can I give my ticket to someone else?", "Yes, from your account, until shortly before the event. The new holder gets a fresh QR code and the old one stops working."],
      ["Are there booking fees?", `Some organisers add a booking fee of up to ${commercial.ticketFeePct}% per ticket; others include it in the price. Either way the full total is shown before you pay.`],
      ["What if an event is cancelled?", "You'll be told by email, and the organiser's refund policy, shown on the event page before you buy, applies."],
    ],
  },
  sw: {
    title: "Matukio Kenya — Nunua Tiketi kwa M-Pesa",
    description: "Pata matamasha, tamasha, makongamano, vichekesho na matukio ya kanisa Nairobi, Mombasa, Kisumu na kote Kenya. Lipa kwa M-Pesa au kadi upate tiketi za QR papo hapo.",
    h1: "Matukio Kenya",
    lead: "Matamasha, tamasha, makongamano, vichekesho na mengine kote Kenya. Lipa kwa M-Pesa au kadi na tiketi zako za QR zinafika kwa barua pepe papo hapo.",
    intro: [
      "Kila tukio hapa limeorodheshwa na mwandaaji aliyethibitishwa, likiwa na ukumbi, tarehe, wasanii na bei za tiketi kwenye ukurasa mmoja. Jumla utakayolipa, pamoja na ada yoyote, inaonyeshwa kabla ya kulipa.",
      "Tiketi ni misimbo ya QR, inatumwa kwa barua pepe na kuhifadhiwa kwenye akaunti yako. Kila moja hufanya kazi mara moja langoni, na usipoweza kwenda unaweza kumpa rafiki.",
    ],
    faqTitle: "Kununua tiketi: maswali yanayoulizwa",
    faqs: [
      ["Nanunuaje tiketi za tukio?", "Fungua tukio, chagua aina na idadi ya tiketi, na ulipe kwa M-Pesa au kadi. Huhitaji akaunti kununua; tiketi zako za QR zinafika kwa barua pepe papo hapo."],
      ["Nalipaje kwa M-Pesa?", "Weka nambari yako ya M-Pesa wakati wa malipo na uidhinishe ombi linalotokea kwenye simu kwa PIN yako. Tiketi zinatolewa malipo yakikamilika."],
      ["Tiketi zangu ziko wapi baada ya kununua?", "Kwenye barua pepe yako na kwenye akaunti yako chini ya Tiketi. Onyesha msimbo wa QR kwenye simu langoni; huhitaji kuchapisha."],
      ["Naweza kumpa mtu mwingine tiketi yangu?", "Ndiyo, kutoka kwenye akaunti yako, hadi muda mfupi kabla ya tukio. Mmiliki mpya anapata msimbo mpya wa QR na wa zamani unaacha kufanya kazi."],
      ["Kuna ada za huduma?", `Baadhi ya waandaaji huongeza ada ya hadi ${commercial.ticketFeePct}% kwa kila tiketi; wengine huijumuisha kwenye bei. Kwa vyovyote jumla kamili inaonyeshwa kabla ya kulipa.`],
      ["Itakuwaje tukio likighairiwa?", "Utaarifiwa kwa barua pepe, na sera ya marejesho ya mwandaaji, inayoonyeshwa kwenye ukurasa wa tukio kabla ya kununua, itatumika."],
    ],
  },
};
