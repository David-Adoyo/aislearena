import type { Locale } from "@/i18n/config";
import type { Motif } from "./categories";

type L = Record<Locale, string>;
const T = (en: string, fr: string, es: string, pt: string, ar: string, sw: string): L => ({ en, fr, es, pt, ar, sw });

/** Private occasions — the "Aisle" half. */
export type Occasion = {
  slug: string;
  name: L;
  motif: Motif;
  /** Categories to suggest first when planning this occasion. */
  suggested: string[];
  /** Typical starting budget split (percent). Guidance only — planners adjust freely. */
  budgetSplit: { key: string; label: string; pct: number }[];
  /** Months-before-event checklist seed. */
  checklist: { monthsBefore: number; task: string }[];
};

export const occasions: Occasion[] = [
  {
    slug: "wedding",
    motif: "ring",
    name: T("Weddings", "Mariages", "Bodas", "Casamentos", "حفلات الزفاف", "Harusi"),
    suggested: ["wedding-venues", "wedding-planners", "wedding-photographers", "wedding-caterers", "decorators", "djs", "makeup-artists", "cake-designers"],
    budgetSplit: [
      { key: "venue_catering", label: "Venue & catering", pct: 45 },
      { key: "photo_video", label: "Photography & film", pct: 12 },
      { key: "decor_flowers", label: "Décor & flowers", pct: 10 },
      { key: "attire_beauty", label: "Attire & beauty", pct: 9 },
      { key: "entertainment", label: "Music & entertainment", pct: 8 },
      { key: "planning", label: "Planning & coordination", pct: 6 },
      { key: "stationery_cake", label: "Cake, stationery & favours", pct: 4 },
      { key: "contingency", label: "Contingency", pct: 6 },
    ],
    checklist: [
      { monthsBefore: 12, task: "Agree the budget, rough guest count and preferred season" },
      { monthsBefore: 12, task: "Shortlist and book your venue and date" },
      { monthsBefore: 10, task: "Book planner, photographer and videographer" },
      { monthsBefore: 9, task: "Book caterer and arrange a tasting" },
      { monthsBefore: 8, task: "Send save-the-dates, especially for travelling guests" },
      { monthsBefore: 6, task: "Book décor, florist, entertainment and MC" },
      { monthsBefore: 5, task: "Order attire; book hair and make-up trials" },
      { monthsBefore: 4, task: "Order the cake, stationery and guest transport" },
      { monthsBefore: 2, task: "Send invitations and track RSVPs" },
      { monthsBefore: 1, task: "Confirm final numbers, run-of-show and supplier balances" },
      { monthsBefore: 0, task: "Share the day's timeline with every supplier and your MC" },
    ],
  },
  {
    slug: "traditional-ceremony",
    motif: "sun",
    name: T("Traditional ceremonies", "Cérémonies traditionnelles", "Ceremonias tradicionales", "Cerimónias tradicionais", "المراسم التقليدية", "Sherehe za jadi"),
    suggested: ["event-planners", "caterers", "decorators", "mcs", "tent-and-furniture-hire", "event-photographers"],
    budgetSplit: [
      { key: "catering", label: "Food & drinks", pct: 35 },
      { key: "venue_tents", label: "Venue, tents & furniture", pct: 20 },
      { key: "decor", label: "Décor & styling", pct: 12 },
      { key: "attire", label: "Attire", pct: 10 },
      { key: "photo_video", label: "Photography & film", pct: 9 },
      { key: "mc_music", label: "MC & music", pct: 7 },
      { key: "contingency", label: "Contingency", pct: 7 },
    ],
    checklist: [
      { monthsBefore: 6, task: "Agree the date and roles with both families" },
      { monthsBefore: 5, task: "Confirm the location, tents and furniture" },
      { monthsBefore: 4, task: "Book caterer, MC and photographer" },
      { monthsBefore: 3, task: "Plan attire and coordinated family colours" },
      { monthsBefore: 2, task: "Book décor and sound" },
      { monthsBefore: 1, task: "Confirm guest numbers and the programme of the day" },
    ],
  },
  {
    slug: "birthday",
    motif: "cake",
    name: T("Birthdays", "Anniversaires", "Cumpleaños", "Aniversários", "أعياد الميلاد", "Siku za kuzaliwa"),
    suggested: ["party-venues", "event-planners", "caterers", "cake-designers", "djs", "photo-booths", "decorators"],
    budgetSplit: [
      { key: "venue_catering", label: "Venue, food & drinks", pct: 50 },
      { key: "entertainment", label: "Entertainment", pct: 15 },
      { key: "decor", label: "Décor", pct: 12 },
      { key: "cake", label: "Cake & desserts", pct: 8 },
      { key: "photo", label: "Photography", pct: 8 },
      { key: "contingency", label: "Contingency", pct: 7 },
    ],
    checklist: [
      { monthsBefore: 3, task: "Pick a theme, guest count and budget" },
      { monthsBefore: 2, task: "Book the venue and caterer" },
      { monthsBefore: 2, task: "Book entertainment and photographer" },
      { monthsBefore: 1, task: "Send invitations; order the cake and décor" },
      { monthsBefore: 0, task: "Confirm numbers and timings with every supplier" },
    ],
  },
  {
    slug: "corporate",
    motif: "table",
    name: T("Corporate events", "Événements d'entreprise", "Eventos corporativos", "Eventos corporativos", "فعاليات الشركات", "Matukio ya kampuni"),
    suggested: ["corporate-event-planners", "conference-venues", "caterers", "sound-and-lighting", "event-photographers", "mcs"],
    budgetSplit: [
      { key: "venue", label: "Venue & AV", pct: 35 },
      { key: "catering", label: "Catering", pct: 25 },
      { key: "production", label: "Production & staging", pct: 12 },
      { key: "speakers", label: "Speakers & entertainment", pct: 10 },
      { key: "branding", label: "Branding & print", pct: 6 },
      { key: "photo", label: "Photo & video", pct: 5 },
      { key: "contingency", label: "Contingency", pct: 7 },
    ],
    checklist: [
      { monthsBefore: 6, task: "Set objectives, audience, format and budget sign-off" },
      { monthsBefore: 5, task: "Book the venue and request AV specifications" },
      { monthsBefore: 4, task: "Confirm speakers, agenda and production partner" },
      { monthsBefore: 3, task: "Open registration or ticketing" },
      { monthsBefore: 2, task: "Book catering, photography and branding" },
      { monthsBefore: 1, task: "Final run-of-show, staffing plan and rehearsals" },
    ],
  },
  {
    slug: "conference",
    motif: "star",
    name: T("Conferences", "Conférences", "Conferencias", "Conferências", "المؤتمرات", "Makongamano"),
    suggested: ["conference-venues", "corporate-event-planners", "sound-and-lighting", "caterers", "event-photographers", "event-security"],
    budgetSplit: [
      { key: "venue", label: "Venue & AV", pct: 38 },
      { key: "catering", label: "Catering", pct: 22 },
      { key: "production", label: "Production & streaming", pct: 14 },
      { key: "speakers", label: "Speakers & travel", pct: 10 },
      { key: "marketing", label: "Marketing & ticketing", pct: 8 },
      { key: "contingency", label: "Contingency", pct: 8 },
    ],
    checklist: [
      { monthsBefore: 9, task: "Define the programme, audience and sponsorship model" },
      { monthsBefore: 8, task: "Book the venue with breakout rooms" },
      { monthsBefore: 6, task: "Launch early-bird tickets" },
      { monthsBefore: 4, task: "Confirm speakers, production and live-stream partner" },
      { monthsBefore: 2, task: "Book catering, security and registration staff" },
      { monthsBefore: 0, task: "Brief gate staff and test check-in devices" },
    ],
  },
  {
    slug: "baby-shower",
    motif: "bloom",
    name: T("Baby showers", "Baby showers", "Baby showers", "Chás de bebé", "حفلات استقبال المولود", "Sherehe za mtoto"),
    suggested: ["party-venues", "decorators", "cake-designers", "caterers", "event-photographers"],
    budgetSplit: [
      { key: "venue_food", label: "Venue, food & drinks", pct: 50 },
      { key: "decor", label: "Décor", pct: 20 },
      { key: "cake", label: "Cake & desserts", pct: 12 },
      { key: "photo", label: "Photography", pct: 10 },
      { key: "contingency", label: "Contingency", pct: 8 },
    ],
    checklist: [
      { monthsBefore: 2, task: "Choose a date, host and guest list" },
      { monthsBefore: 1, task: "Book the venue, décor and cake" },
      { monthsBefore: 0, task: "Confirm games, timings and gift table" },
    ],
  },
  {
    slug: "graduation",
    motif: "spark",
    name: T("Graduations", "Remises de diplômes", "Graduaciones", "Formaturas", "حفلات التخرج", "Mahafali"),
    suggested: ["party-venues", "caterers", "event-photographers", "djs", "tent-and-furniture-hire"],
    budgetSplit: [
      { key: "venue_food", label: "Venue, food & drinks", pct: 55 },
      { key: "entertainment", label: "Music & entertainment", pct: 15 },
      { key: "photo", label: "Photography", pct: 12 },
      { key: "decor", label: "Décor", pct: 10 },
      { key: "contingency", label: "Contingency", pct: 8 },
    ],
    checklist: [
      { monthsBefore: 2, task: "Confirm the ceremony date and guest list" },
      { monthsBefore: 1, task: "Book venue or tents, caterer and photographer" },
      { monthsBefore: 0, task: "Confirm numbers and the programme" },
    ],
  },
  {
    slug: "private-dinner",
    motif: "wave",
    name: T("Private dinners", "Dîners privés", "Cenas privadas", "Jantares privados", "العشاءات الخاصة", "Chakula cha jioni binafsi"),
    suggested: ["private-chefs", "party-venues", "florists", "live-bands"],
    budgetSplit: [
      { key: "chef", label: "Chef & menu", pct: 55 },
      { key: "venue", label: "Venue or table hire", pct: 20 },
      { key: "flowers", label: "Flowers & table styling", pct: 12 },
      { key: "music", label: "Music", pct: 8 },
      { key: "contingency", label: "Contingency", pct: 5 },
    ],
    checklist: [
      { monthsBefore: 1, task: "Agree the menu, dietary needs and wine pairing" },
      { monthsBefore: 1, task: "Book the chef and table styling" },
      { monthsBefore: 0, task: "Confirm timings, service style and seating plan" },
    ],
  },
];

/** Public event types — the "Arena" half. Used for /events/[facet]. */
export const eventTypes: { slug: string; name: L; motif: Motif }[] = [
  { slug: "music", motif: "note", name: T("Concerts & music", "Concerts & musique", "Conciertos y música", "Concertos e música", "الحفلات الموسيقية", "Matamasha na muziki") },
  { slug: "festivals", motif: "sun", name: T("Festivals", "Festivals", "Festivales", "Festivais", "المهرجانات", "Matamasha makubwa") },
  { slug: "conferences", motif: "star", name: T("Conferences & summits", "Conférences & sommets", "Conferencias y cumbres", "Conferências e cimeiras", "المؤتمرات والقمم", "Makongamano") },
  { slug: "comedy", motif: "spark", name: T("Comedy", "Humour", "Comedia", "Comédia", "الكوميديا", "Vichekesho") },
  { slug: "faith", motif: "arch", name: T("Gospel & faith", "Gospel & foi", "Góspel y fe", "Gospel e fé", "الفعاليات الدينية", "Injili na imani") },
  { slug: "food-and-drink", motif: "table", name: T("Food & drink", "Gastronomie", "Gastronomía", "Gastronomia", "الطعام والشراب", "Vyakula na vinywaji") },
  { slug: "arts-and-culture", motif: "bloom", name: T("Arts & culture", "Arts & culture", "Arte y cultura", "Arte e cultura", "الفنون والثقافة", "Sanaa na utamaduni") },
  { slug: "sports", motif: "ring", name: T("Sports", "Sports", "Deportes", "Desporto", "الرياضة", "Michezo") },
  { slug: "networking", motif: "wave", name: T("Networking & business", "Networking & business", "Networking y negocios", "Networking e negócios", "التواصل والأعمال", "Mitandao na biashara") },
];

export function getOccasion(slug: string | undefined) {
  return occasions.find((o) => o.slug === slug);
}
export function getEventType(slug: string | undefined) {
  return eventTypes.find((t) => t.slug === slug);
}
