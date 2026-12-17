import type { Locale } from "@/i18n/config";

type L = Record<Locale, string>;

/**
 * Service taxonomy (masterplan D1). Groups hold buying guidance and FAQs; landing
 * categories are the SEO-facing pages (/[category] and /[category]/[city]).
 * In Stage 3 this moves to the database with admin editing; this file is the seed.
 */

export type PricingModel = "package" | "per_person" | "per_hour" | "per_day" | "per_unit" | "quote";

export type CategoryGroup = {
  id: string;
  name: L;
  description: L;
  motif: Motif;
  /** What a careful buyer checks — shown on every category page in the group. */
  lookFor: string[];
  /** Questions to ask before booking. */
  ask: string[];
  faqs: { q: string; a: string }[];
};

export type Motif = "arch" | "sun" | "wave" | "bloom" | "lens" | "note" | "table" | "tent" | "cake" | "star" | "ring" | "spark";

export type Category = {
  slug: string;
  group: string;
  name: L;
  /** One English sentence unique to this category, used in intros and meta descriptions. */
  intro: string;
  pricing: PricingModel;
  /** Attribute keys that become filters once listings exist (Stage 3). */
  attributes: string[];
};

export const groups: CategoryGroup[] = [
  {
    id: "planning",
    motif: "ring",
    name: { en: "Event planning & management", fr: "Organisation d'événements", es: "Planificación de eventos", pt: "Planeamento de eventos", ar: "تخطيط وإدارة الفعاليات", sw: "Upangaji na usimamizi wa matukio" },
    description: {
      en: "Planners and coordinators who turn a vision into a schedule, a budget and a day that runs itself.",
      fr: "Des organisateurs qui transforment une vision en calendrier, en budget et en journée parfaitement orchestrée.",
      es: "Planificadores que convierten una idea en un calendario, un presupuesto y un día que fluye solo.",
      pt: "Organizadores que transformam uma visão num cronograma, num orçamento e num dia que corre sozinho.",
      ar: "مخططون ومنسقون يحولون رؤيتك إلى جدول زمني وميزانية ويوم يسير بسلاسة.",
      sw: "Wapangaji wanaogeuza ndoto yako kuwa ratiba, bajeti na siku inayoenda shwari.",
    },
    lookFor: [
      "A portfolio of events at the scale and style you want — ask for full run-of-show documents, not only photos.",
      "Clarity on what is included: full planning, partial planning or on-the-day coordination only.",
      "How they handle supplier payments, and whether they take commission from suppliers they recommend.",
      "A named lead planner and the size of the on-the-day team.",
    ],
    ask: [
      "How many events will you be running in the same week as ours?",
      "What happens if the lead planner is unavailable on the day?",
      "Can we see a sample timeline and budget tracker from a past event?",
    ],
    faqs: [
      { q: "When should I book an event planner?", a: "For weddings and large events, many couples and organisers book a planner 9–12 months ahead, especially for peak-season dates. On-the-day coordinators can often be booked 2–3 months ahead." },
      { q: "What is the difference between a planner and a coordinator?", a: "A planner helps from the start — budget, suppliers, design and logistics. A coordinator usually joins in the final weeks to manage the schedule and suppliers on the day itself." },
      { q: "How are planners usually paid?", a: "Common models are a flat fee, a percentage of the total event budget, or an hourly rate for consultations. On Aisle & Arena you see the structure on the quotation before you accept." },
    ],
  },
  {
    id: "venues",
    motif: "arch",
    name: { en: "Venues & locations", fr: "Lieux & salles", es: "Lugares y espacios", pt: "Espaços e locais", ar: "القاعات والأماكن", sw: "Kumbi na maeneo" },
    description: {
      en: "Gardens, ballrooms, rooftops, beaches and conference halls — compared by capacity, rules and what's included.",
      fr: "Jardins, salles de bal, rooftops, plages et centres de congrès — comparés par capacité, règles et prestations incluses.",
      es: "Jardines, salones, azoteas, playas y centros de convenciones, comparados por aforo, normas y servicios incluidos.",
      pt: "Jardins, salões, rooftops, praias e centros de conferências — comparados por capacidade, regras e o que está incluído.",
      ar: "حدائق وقاعات احتفالات وأسطح وشواطئ وقاعات مؤتمرات — مقارنة حسب السعة والقواعد وما هو مشمول.",
      sw: "Bustani, kumbi, paa, fukwe na kumbi za mikutano — zikilinganishwa kwa uwezo, kanuni na kinachojumuishwa.",
    },
    lookFor: [
      "Seated and standing capacity for your layout, not just the headline maximum.",
      "Catering rules: in-house only, approved suppliers, or external caterers with a corkage or kitchen fee.",
      "Curfew, noise limits and set-up/teardown windows — these shape your entire schedule.",
      "Wet-weather plan for outdoor spaces, parking, accessibility and power capacity for sound and lighting.",
    ],
    ask: [
      "Is the space exclusive to us, or are other events running at the same time?",
      "What is the hire period, and what are the overtime charges?",
      "Which costs are not in the hire fee — security, cleaning, generators, service charge?",
    ],
    faqs: [
      { q: "How far ahead should I book a venue?", a: "Popular venues on weekend dates in peak season often book 12 months or more ahead. Weekday and off-season dates are easier and frequently cheaper." },
      { q: "What does 'exclusive use' mean?", a: "Exclusive use means no other event or public guests share the venue during your hire period. Always confirm it in writing on the quotation." },
      { q: "Can I bring my own caterer?", a: "It depends on the venue. Some allow any caterer, some keep an approved list and some require in-house catering. Venue listings show this rule before you enquire." },
    ],
  },
  {
    id: "photo-video",
    motif: "lens",
    name: { en: "Photography & videography", fr: "Photo & vidéo", es: "Fotografía y vídeo", pt: "Fotografia e vídeo", ar: "التصوير الفوتوغرافي والفيديو", sw: "Upigaji picha na video" },
    description: {
      en: "Photographers, filmmakers, drone operators and photo booths — compared by coverage, deliverables and turnaround.",
      fr: "Photographes, vidéastes, pilotes de drone et photobooths — comparés par couverture, livrables et délais.",
      es: "Fotógrafos, videógrafos, drones y fotomatones, comparados por cobertura, entregables y plazos.",
      pt: "Fotógrafos, videógrafos, drones e cabines de fotos — comparados por cobertura, entregas e prazos.",
      ar: "مصورون وصناع أفلام ومشغلو درون وأكشاك تصوير — مقارنة حسب التغطية والتسليمات ومدة التسليم.",
      sw: "Wapiga picha, watengenezaji video, droni na vibanda vya picha — vikilinganishwa kwa muda, matokeo na muda wa kukabidhi.",
    },
    lookFor: [
      "Full galleries from complete events — not only a highlight reel — so you can judge consistency.",
      "Coverage hours, number of shooters and exactly what you receive: edited images, albums, raw files, film length.",
      "Turnaround time for previews and final delivery, written on the quotation.",
      "Back-up equipment and how files are stored and delivered.",
    ],
    ask: [
      "Will you personally shoot our event, or an associate?",
      "How do you handle low light, mixed lighting and fast-moving moments?",
      "Who owns the images, and can we print and share them freely?",
    ],
    faqs: [
      { q: "How many hours of photography do I need?", a: "Many weddings use 8–10 hours to cover preparation through the first dance. Birthdays and corporate events often need 2–4 hours. Build your timeline first, then match coverage to it." },
      { q: "Do I need a second shooter?", a: "For more than about 150 guests, or when two locations happen at once (for example, both families preparing), a second shooter means you do not miss moments." },
      { q: "When will I receive my photos?", a: "Turnaround varies by vendor. Agree a preview date and a final delivery date on the quotation so expectations are fixed before you pay a deposit." },
    ],
  },
  {
    id: "catering",
    motif: "table",
    name: { en: "Catering & food", fr: "Traiteur & restauration", es: "Catering y gastronomía", pt: "Catering e comida", ar: "خدمات الطعام والضيافة", sw: "Upishi na vyakula" },
    description: {
      en: "Caterers, private chefs, live stations and beverage services — priced per person with menus and dietary options up front.",
      fr: "Traiteurs, chefs privés, stands et boissons — prix par personne, menus et options alimentaires affichés.",
      es: "Caterings, chefs privados, estaciones en vivo y bebidas, con precio por persona, menús y opciones dietéticas claras.",
      pt: "Catering, chefs privados, estações ao vivo e bebidas — preço por pessoa, menus e opções alimentares à vista.",
      ar: "متعهدو طعام وطهاة خاصون ومحطات حية ومشروبات — بأسعار للفرد وقوائم وخيارات غذائية واضحة.",
      sw: "Wapishi, wapishi binafsi, vituo vya moja kwa moja na vinywaji — bei kwa kila mtu, menyu na chaguo za lishe.",
    },
    lookFor: [
      "Per-person pricing with a clear minimum guest count, and what changes if numbers move.",
      "Dietary coverage: vegetarian, vegan, halal, kosher, gluten-free and allergy handling.",
      "Staffing ratio, equipment, crockery and set-up/clear-down included in the price.",
      "Food safety certification and a tasting before you commit.",
    ],
    ask: [
      "What is your final-numbers deadline, and how are no-shows charged?",
      "Is service charge, transport or equipment hire extra?",
      "Can we see your kitchen or food-safety certification?",
    ],
    faqs: [
      { q: "How is catering usually priced?", a: "Most caterers price per person, with a minimum guest count. Staff, equipment, transport and service charges may be included or extra — quotations on Aisle & Arena list each line." },
      { q: "When do I confirm final guest numbers?", a: "Usually 7–14 days before the event. Your quotation states the deadline and what happens if numbers change after it." },
      { q: "Should I book a tasting?", a: "Yes. A tasting confirms quality and portion size and is the best moment to refine the menu. Some caterers charge for it and deduct the fee if you book." },
    ],
  },
  {
    id: "decor",
    motif: "bloom",
    name: { en: "Décor & styling", fr: "Décoration & scénographie", es: "Decoración y estilismo", pt: "Decoração e styling", ar: "الديكور والتنسيق", sw: "Mapambo na mitindo" },
    description: {
      en: "Stylists, florists, lighting designers and traditional ceremony set-ups that give your event its look and feel.",
      fr: "Stylistes, fleuristes, éclairagistes et décors de cérémonies traditionnelles qui donnent son âme à l'événement.",
      es: "Estilistas, floristas, iluminadores y montajes de ceremonias tradicionales que dan carácter a tu evento.",
      pt: "Stylists, floristas, iluminação e montagens de cerimónias tradicionais que dão alma ao evento.",
      ar: "منسقون وبائعو زهور ومصممو إضاءة وتجهيزات المراسم التقليدية التي تمنح حدثك طابعه.",
      sw: "Wanamitindo, wauzaji maua, wabunifu wa mwanga na mipangilio ya sherehe za jadi zinazoipa hafla yako mvuto.",
    },
    lookFor: [
      "A moodboard or sketch with your quotation, so you agree on the look before paying.",
      "Itemised pricing: florals, fabrics, furniture, lighting and labour as separate lines.",
      "Set-up and teardown times that fit the venue's access window.",
      "Seasonal flower substitutions agreed in advance.",
    ],
    ask: [
      "Which items are hired and which do we keep?",
      "Who is on site to fix anything that moves or wilts during the event?",
      "Can you work within the venue's rules on open flames, fixings and confetti?",
    ],
    faqs: [
      { q: "How early should I book décor?", a: "Three to six months ahead is typical, earlier for peak dates or large custom installations." },
      { q: "Can décor be reused between ceremony and reception?", a: "Often, yes — a good stylist plans a 'flip' so arch florals or aisle pieces move to the reception. Ask for it on the quotation." },
      { q: "What drives décor cost?", a: "Scale, flower varieties, custom fabrication, lighting and labour hours. Itemised quotations make it easy to see where to adjust." },
    ],
  },
  {
    id: "entertainment",
    motif: "note",
    name: { en: "Entertainment & music", fr: "Animation & musique", es: "Entretenimiento y música", pt: "Entretenimento e música", ar: "الترفيه والموسيقى", sw: "Burudani na muziki" },
    description: {
      en: "DJs, MCs, live bands, cultural performers and production crews that set the energy of the room.",
      fr: "DJ, maîtres de cérémonie, groupes live, artistes culturels et équipes techniques qui donnent le ton.",
      es: "DJs, presentadores, bandas en vivo, artistas culturales y equipos de producción que marcan el ritmo.",
      pt: "DJs, apresentadores, bandas ao vivo, artistas culturais e equipas de produção que dão energia à sala.",
      ar: "منسقو أغانٍ ومقدمو حفلات وفرق حية وفنانون ثقافيون وطواقم إنتاج يصنعون أجواء القاعة.",
      sw: "Ma-DJ, ma-MC, bendi za moja kwa moja, wasanii wa kitamaduni na timu za uzalishaji zinazoleta nguvu ukumbini.",
    },
    lookFor: [
      "Live footage from a real event, not only studio recordings.",
      "Set lengths, breaks and what equipment they bring — and what they need from the venue.",
      "For MCs: languages, style and how they handle the programme and speeches.",
      "Overtime rates and travel costs written on the quotation.",
    ],
    ask: [
      "Can we share a must-play and do-not-play list?",
      "What is your backup plan for equipment failure or illness?",
      "How long do you need for sound check, and when do you arrive?",
    ],
    faqs: [
      { q: "DJ or live band?", a: "Bands bring a show and atmosphere; DJs cover every genre and keep the floor full for longer. Many events use a band for dinner and a DJ for the party." },
      { q: "Do I need a separate sound and lighting company?", a: "For small events most DJs bring enough. For large venues, speeches across a big room or stage performances, a dedicated production company is safer." },
      { q: "How do MCs work with planners?", a: "The MC owns the programme in the room; the planner owns timing behind the scenes. Share the run-of-show with both at least a week before." },
    ],
  },
  {
    id: "rentals",
    motif: "tent",
    name: { en: "Equipment & rentals", fr: "Location de matériel", es: "Alquiler de equipos", pt: "Aluguer de equipamento", ar: "تأجير المعدات", sw: "Ukodishaji wa vifaa" },
    description: {
      en: "Tents, furniture, staging, sound, lighting, generators and screens — booked by quantity and rental period.",
      fr: "Tentes, mobilier, scènes, son, lumière, groupes électrogènes et écrans — réservés à la quantité et à la durée.",
      es: "Carpas, mobiliario, escenarios, sonido, iluminación, generadores y pantallas, por cantidad y periodo.",
      pt: "Tendas, mobiliário, palcos, som, iluminação, geradores e ecrãs — por quantidade e período.",
      ar: "خيام وأثاث ومسارح وصوت وإضاءة ومولدات وشاشات — تُحجز بالكمية ومدة الإيجار.",
      sw: "Mahema, samani, majukwaa, sauti, taa, jenereta na skrini — zikikodishwa kwa idadi na muda.",
    },
    lookFor: [
      "Stock that is reserved for your dates — on Aisle & Arena quantity is held so it cannot be double-booked.",
      "Delivery, set-up and collection windows and who is responsible on site.",
      "Damage deposit terms and condition photos at handover.",
      "Power requirements and fuel for generators.",
    ],
    ask: [
      "Is set-up and teardown included, and what time will your crew arrive?",
      "What happens if an item arrives damaged or short?",
      "Do you carry public liability insurance for staging and tents?",
    ],
    faqs: [
      { q: "How do I know how many chairs and tables I need?", a: "Start with your guest count and layout. Round tables of 10 are a common default; add 5–10% spare chairs for flexibility." },
      { q: "Can I hire for multiple days?", a: "Yes. Rental listings show day rates and multi-day pricing, and holds cover the full period from delivery to collection." },
      { q: "Is a deposit refundable?", a: "Damage deposits are typically refunded after collection and inspection. The terms are shown on the quotation before you accept." },
    ],
  },
  {
    id: "specialty",
    motif: "cake",
    name: { en: "Cakes, florists & specialty", fr: "Gâteaux, fleurs & spécialités", es: "Tartas, flores y especialidades", pt: "Bolos, flores e especialidades", ar: "الكعك والزهور والمتخصصون", sw: "Keki, maua na maalum" },
    description: {
      en: "Cake designers, dessert tables, stationery, favours and gifts — the details guests remember.",
      fr: "Pâtissiers, tables de desserts, papeterie, cadeaux d'invités — les détails dont on se souvient.",
      es: "Tartas de diseño, mesas dulces, papelería, recuerdos y regalos: los detalles que se recuerdan.",
      pt: "Bolos de design, mesas de doces, papelaria, lembranças e presentes — os detalhes que ficam.",
      ar: "مصممو الكعك وطاولات الحلويات والقرطاسية والهدايا — التفاصيل التي يتذكرها الضيوف.",
      sw: "Wabunifu wa keki, meza za vitindamlo, kadi, zawadi — mambo madogo yanayokumbukwa.",
    },
    lookFor: [
      "Lead times — custom cakes and printed stationery often need weeks.",
      "Servings and tiers matched to guest count, with delivery and set-up included.",
      "Tasting or proof approval before production begins.",
      "Allergen information and storage requirements at the venue.",
    ],
    ask: [
      "When do you need final design approval?",
      "Who delivers and sets up, and how is it protected in heat?",
      "Can you match our colour palette exactly?",
    ],
    faqs: [
      { q: "How big should my cake be?", a: "Plan servings for your full guest list, or slightly fewer if a dessert table is also served. Your cake designer will advise tiers by servings." },
      { q: "How early should I order invitations?", a: "Send save-the-dates 6–8 months ahead for weddings and invitations 6–8 weeks ahead; order printing 2–3 months before sending." },
      { q: "Can cakes travel to outdoor venues?", a: "Yes, with planning. Ask about stabilised icings for warm climates and a shaded, cool display spot." },
    ],
  },
  {
    id: "beauty",
    motif: "spark",
    name: { en: "Beauty & preparation", fr: "Beauté & préparation", es: "Belleza y preparación", pt: "Beleza e preparação", ar: "التجميل والتحضير", sw: "Urembo na maandalizi" },
    description: {
      en: "Make-up artists, hair stylists, grooming and attire — so everyone looks and feels their best.",
      fr: "Maquilleurs, coiffeurs, soins et tenues — pour que chacun se sente au mieux.",
      es: "Maquilladores, peluqueros, cuidado personal y vestuario para que todos luzcan y se sientan bien.",
      pt: "Maquilhadores, cabeleireiros, cuidados e trajes — para todos se sentirem no seu melhor.",
      ar: "خبراء مكياج ومصففو شعر وعناية وأزياء — ليبدو الجميع ويشعروا بأفضل حال.",
      sw: "Wasanii wa vipodozi, wasusi, utunzaji na mavazi — ili kila mtu apendeze.",
    },
    lookFor: [
      "Experience with your skin tones and hair textures — ask to see it in their portfolio.",
      "A trial session before the day, priced on the quotation.",
      "Per-person pricing for the wider party and a realistic schedule for how many people they can prepare.",
      "Travel charges and early-start fees.",
    ],
    ask: [
      "How long do you need per person?",
      "Which products do you use, and can you work with allergies or sensitive skin?",
      "Will you stay for touch-ups?",
    ],
    faqs: [
      { q: "When should I book a make-up trial?", a: "Around 1–3 months before the event, ideally with your outfit colours and hair plan decided." },
      { q: "How early does preparation start on the day?", a: "Count roughly 45–60 minutes per person for full make-up and hair, then work back from your departure time with a buffer." },
      { q: "Do beauty vendors travel?", a: "Most do; travel fees depend on distance. Listings show service areas and travel policies." },
    ],
  },
  {
    id: "additional",
    motif: "star",
    name: { en: "Transport, security & staffing", fr: "Transport, sécurité & personnel", es: "Transporte, seguridad y personal", pt: "Transporte, segurança e pessoal", ar: "النقل والأمن والطاقم", sw: "Usafiri, ulinzi na wafanyakazi" },
    description: {
      en: "Guest transport, luxury cars, security teams, ushers and hosts — the people who make the day run safely.",
      fr: "Transport des invités, voitures de prestige, sécurité, hôtes et hôtesses — pour une journée sereine.",
      es: "Transporte de invitados, coches de lujo, seguridad, azafatos y anfitriones para un día seguro y fluido.",
      pt: "Transporte de convidados, carros de luxo, segurança, hospedeiros — para um dia seguro e fluido.",
      ar: "نقل الضيوف وسيارات فاخرة وفرق أمن ومضيفون — الأشخاص الذين يجعلون اليوم آمنًا ومنظمًا.",
      sw: "Usafiri wa wageni, magari ya kifahari, walinzi na wakaribishaji — watu wanaofanya siku iende salama.",
    },
    lookFor: [
      "Licences and insurance appropriate to the service and the country you are in.",
      "Staff numbers, uniforms and a named team lead on the day.",
      "Vehicle types, capacity, age and back-up vehicles.",
      "Clear hours, overtime and waiting-time charges.",
    ],
    ask: [
      "How do you brief your team on our venue and programme?",
      "Who do we call on the day if something changes?",
      "Can you share proof of licensing and insurance?",
    ],
    faqs: [
      { q: "How many ushers do I need?", a: "A common starting point is one usher per 50 guests, plus extra at entrances and during seating or registration peaks." },
      { q: "Do I need professional security?", a: "For public or ticketed events, large gatherings and events with valuables or VIPs, professional security is strongly recommended and may be required by the venue or local authority." },
      { q: "How is guest transport priced?", a: "Usually per vehicle per trip or per hour, with waiting time and distance factored in. Quotations list each vehicle." },
    ],
  },
];

const T = (en: string, fr: string, es: string, pt: string, ar: string, sw: string): L => ({ en, fr, es, pt, ar, sw });

export const categories: Category[] = [
  { slug: "wedding-planners", group: "planning", pricing: "quote", attributes: ["services", "team_size", "max_event_size"], name: T("Wedding planners", "Wedding planners", "Wedding planners", "Wedding planners", "منظمو حفلات الزفاف", "Wapangaji wa harusi"), intro: "Full planning, partial planning and on-the-day coordination from planners who have run weddings like yours." },
  { slug: "event-planners", group: "planning", pricing: "quote", attributes: ["event_types", "team_size", "max_event_size"], name: T("Event planners", "Organisateurs d'événements", "Organizadores de eventos", "Organizadores de eventos", "منظمو الفعاليات", "Wapangaji wa matukio"), intro: "Birthdays, launches, private parties and milestone celebrations, planned end to end by experienced coordinators." },
  { slug: "corporate-event-planners", group: "planning", pricing: "quote", attributes: ["event_types", "team_size", "max_event_size"], name: T("Corporate event planners", "Organisateurs d'événements d'entreprise", "Organizadores de eventos corporativos", "Organizadores de eventos corporativos", "منظمو فعاليات الشركات", "Wapangaji wa matukio ya kampuni"), intro: "Conferences, offsites, product launches and staff parties delivered with procurement-ready quotations." },
  { slug: "wedding-venues", group: "venues", pricing: "quote", attributes: ["capacity_seated", "capacity_standing", "indoor_outdoor", "catering_rules"], name: T("Wedding venues", "Lieux de mariage", "Lugares para bodas", "Espaços para casamentos", "قاعات الأعراس", "Kumbi za harusi"), intro: "Gardens, ballrooms, beaches and estates compared by capacity, catering rules and exclusivity." },
  { slug: "conference-venues", group: "venues", pricing: "quote", attributes: ["capacity_seated", "breakout_rooms", "av_included"], name: T("Conference venues", "Lieux de conférence", "Salas de conferencias", "Espaços para conferências", "قاعات المؤتمرات", "Kumbi za mikutano"), intro: "Plenary halls, breakout rooms and AV-ready spaces for conferences, seminars and summits." },
  { slug: "party-venues", group: "venues", pricing: "quote", attributes: ["capacity_standing", "indoor_outdoor", "curfew"], name: T("Party venues", "Lieux de fête", "Lugares para fiestas", "Espaços para festas", "قاعات الحفلات", "Kumbi za sherehe"), intro: "Rooftops, private dining rooms, lounges and gardens for birthdays and celebrations of every size." },
  { slug: "wedding-photographers", group: "photo-video", pricing: "package", attributes: ["coverage_hours", "deliverables", "turnaround_days", "team_size"], name: T("Wedding photographers", "Photographes de mariage", "Fotógrafos de bodas", "Fotógrafos de casamento", "مصورو حفلات الزفاف", "Wapiga picha za harusi"), intro: "Documentary, editorial and fine-art wedding photographers with full galleries you can judge before you book." },
  { slug: "event-photographers", group: "photo-video", pricing: "per_hour", attributes: ["coverage_hours", "turnaround_days"], name: T("Event photographers", "Photographes d'événements", "Fotógrafos de eventos", "Fotógrafos de eventos", "مصورو الفعاليات", "Wapiga picha za matukio"), intro: "Corporate, birthday, concert and conference photographers with fast, reliable delivery." },
  { slug: "videographers", group: "photo-video", pricing: "package", attributes: ["coverage_hours", "film_length", "drone", "turnaround_days"], name: T("Videographers", "Vidéastes", "Videógrafos", "Videógrafos", "مصورو الفيديو", "Wapiga video"), intro: "Cinematic films, same-day edits, live streaming and drone coverage for weddings and events." },
  { slug: "photo-booths", group: "photo-video", pricing: "package", attributes: ["booth_type", "prints", "hours"], name: T("Photo booths", "Photobooths", "Fotomatones", "Cabines de fotos", "أكشاك التصوير", "Vibanda vya picha"), intro: "Open-air booths, 360° video booths and instant prints that keep guests entertained." },
  { slug: "caterers", group: "catering", pricing: "per_person", attributes: ["per_person", "min_guests", "cuisines", "dietary"], name: T("Caterers", "Traiteurs", "Catering", "Catering", "متعهدو الطعام", "Wapishi wa hafla"), intro: "Buffets, plated dinners, live stations and traditional feasts, priced per person with menus up front." },
  { slug: "wedding-caterers", group: "catering", pricing: "per_person", attributes: ["per_person", "min_guests", "cuisines", "dietary"], name: T("Wedding caterers", "Traiteurs de mariage", "Catering para bodas", "Catering para casamentos", "متعهدو طعام الأعراس", "Wapishi wa harusi"), intro: "Wedding menus from intimate dinners to feasts for hundreds, with tastings and dietary options." },
  { slug: "private-chefs", group: "catering", pricing: "per_person", attributes: ["per_person", "cuisines", "max_guests"], name: T("Private chefs", "Chefs privés", "Chefs privados", "Chefs privados", "طهاة خاصون", "Wapishi binafsi"), intro: "Chef's-table dinners, tasting menus and private dining experiences at home or at your venue." },
  { slug: "decorators", group: "decor", pricing: "quote", attributes: ["styles", "setup_hours"], name: T("Decorators & stylists", "Décorateurs", "Decoradores", "Decoradores", "منسقو الديكور", "Wapambaji"), intro: "Event stylists and décor teams who design, build and dismantle the look of your celebration." },
  { slug: "florists", group: "decor", pricing: "quote", attributes: ["styles", "installations"], name: T("Florists", "Fleuristes", "Floristas", "Floristas", "منسقو الزهور", "Wauzaji maua"), intro: "Bouquets, centrepieces and large floral installations designed around your palette and season." },
  { slug: "lighting-designers", group: "decor", pricing: "quote", attributes: ["fixtures", "power"], name: T("Lighting designers", "Éclairagistes", "Diseñadores de iluminación", "Designers de iluminação", "مصممو الإضاءة", "Wabunifu wa mwanga"), intro: "Ambient, architectural and stage lighting that transforms a room after dark." },
  { slug: "djs", group: "entertainment", pricing: "package", attributes: ["set_length", "equipment", "genres"], name: T("DJs", "DJ", "DJs", "DJs", "منسقو الأغاني (DJ)", "Ma-DJ"), intro: "Wedding, club and corporate DJs who read the room and keep the dance floor full." },
  { slug: "mcs", group: "entertainment", pricing: "package", attributes: ["languages", "event_types"], name: T("MCs & hosts", "Maîtres de cérémonie", "Presentadores", "Mestres de cerimónias", "مقدمو الحفلات", "Ma-MC"), intro: "Bilingual and multilingual MCs who hold the programme together and the room's attention." },
  { slug: "live-bands", group: "entertainment", pricing: "package", attributes: ["set_length", "line_up", "genres"], name: T("Live bands", "Groupes live", "Bandas en vivo", "Bandas ao vivo", "فرق موسيقية حية", "Bendi za moja kwa moja"), intro: "Jazz trios, cultural troupes, string quartets and full party bands for ceremonies and receptions." },
  { slug: "sound-and-lighting", group: "rentals", pricing: "per_day", attributes: ["stock", "power", "crew"], name: T("Sound & lighting hire", "Location son & lumière", "Alquiler de sonido e iluminación", "Aluguer de som e luz", "تأجير الصوت والإضاءة", "Ukodishaji wa sauti na taa"), intro: "PA systems, staging, screens and lighting rigs, delivered, installed and operated by a crew." },
  { slug: "tent-and-furniture-hire", group: "rentals", pricing: "per_unit", attributes: ["stock", "delivery", "deposit"], name: T("Tent & furniture hire", "Location de tentes & mobilier", "Alquiler de carpas y mobiliario", "Aluguer de tendas e mobiliário", "تأجير الخيام والأثاث", "Ukodishaji wa mahema na samani"), intro: "Marquees, chairs, tables, dance floors and lounge furniture reserved by quantity for your dates." },
  { slug: "cake-designers", group: "specialty", pricing: "package", attributes: ["servings", "lead_time_days"], name: T("Cake designers", "Pâtissiers", "Diseñadores de tartas", "Designers de bolos", "مصممو الكعك", "Wabunifu wa keki"), intro: "Wedding and celebration cakes, dessert tables and sweet treats designed around your theme." },
  { slug: "makeup-artists", group: "beauty", pricing: "per_person", attributes: ["per_person", "trial", "travel"], name: T("Make-up artists", "Maquilleurs", "Maquilladores", "Maquilhadores", "خبراء المكياج", "Wasanii wa vipodozi"), intro: "Bridal and event make-up artists experienced with every skin tone, with trials and on-site touch-ups." },
  { slug: "event-security", group: "additional", pricing: "quote", attributes: ["staff_numbers", "licences"], name: T("Event security & ushers", "Sécurité & hôtes", "Seguridad y azafatos", "Segurança e hospedeiros", "أمن الفعاليات والمضيفون", "Ulinzi na wakaribishaji"), intro: "Licensed security teams, ushers and hosts for private celebrations and public ticketed events." },
  { slug: "guest-transport", group: "additional", pricing: "quote", attributes: ["vehicle_types", "capacity"], name: T("Guest transport & cars", "Transport & voitures", "Transporte y coches", "Transporte e carros", "نقل الضيوف والسيارات", "Usafiri wa wageni na magari"), intro: "Wedding cars, shuttle coaches and chauffeured transfers for guests, couples and VIPs." },
];

const categoryBySlug = new Map(categories.map((c) => [c.slug, c]));
const groupById = new Map(groups.map((g) => [g.id, g]));

export function getCategory(slug: string | undefined): Category | undefined {
  return slug ? categoryBySlug.get(slug) : undefined;
}
export function getGroup(id: string): CategoryGroup {
  const g = groupById.get(id);
  if (!g) throw new Error(`Unknown category group ${id}`);
  return g;
}
export function categoriesInGroup(groupId: string): Category[] {
  return categories.filter((c) => c.group === groupId);
}
