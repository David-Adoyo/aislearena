import type { Locale } from "@/i18n/config";

/**
 * Global market registry. Countries carry currency, formatting locale and the
 * local ways people expect to pay; cities carry timezone and editorial context.
 *
 * Payment methods listed here describe what checkout is *designed* to support in a
 * market. They are not claims that a provider is live — see /docs/integrations.md.
 */

export type RegionId = "africa" | "europe" | "middle-east" | "asia-pacific" | "americas";

export const regions: { id: RegionId; name: string }[] = [
  { id: "africa", name: "Africa" },
  { id: "europe", name: "Europe" },
  { id: "middle-east", name: "Middle East" },
  { id: "asia-pacific", name: "Asia-Pacific" },
  { id: "americas", name: "Americas" },
];

export type Country = {
  code: string; // ISO 3166-1 alpha-2
  name: string;
  region: RegionId;
  currency: string; // ISO 4217
  formatLocale: string; // BCP 47, used for Intl number/date formatting
  siteLocale: Locale; // best default site language
  dialCode: string;
  payments: string[];
};

export const countries: Country[] = [
  // Africa
  { code: "KE", name: "Kenya", region: "africa", currency: "KES", formatLocale: "en-KE", siteLocale: "en", dialCode: "+254", payments: ["M-Pesa", "Cards", "Bank transfer"] },
  { code: "TZ", name: "Tanzania", region: "africa", currency: "TZS", formatLocale: "sw-TZ", siteLocale: "sw", dialCode: "+255", payments: ["M-Pesa", "Airtel Money", "Cards"] },
  { code: "UG", name: "Uganda", region: "africa", currency: "UGX", formatLocale: "en-UG", siteLocale: "en", dialCode: "+256", payments: ["MTN MoMo", "Airtel Money", "Cards"] },
  { code: "RW", name: "Rwanda", region: "africa", currency: "RWF", formatLocale: "en-RW", siteLocale: "en", dialCode: "+250", payments: ["MTN MoMo", "Airtel Money", "Cards"] },
  { code: "ET", name: "Ethiopia", region: "africa", currency: "ETB", formatLocale: "en-ET", siteLocale: "en", dialCode: "+251", payments: ["telebirr", "Cards"] },
  { code: "NG", name: "Nigeria", region: "africa", currency: "NGN", formatLocale: "en-NG", siteLocale: "en", dialCode: "+234", payments: ["Cards", "Bank transfer", "USSD"] },
  { code: "GH", name: "Ghana", region: "africa", currency: "GHS", formatLocale: "en-GH", siteLocale: "en", dialCode: "+233", payments: ["MTN MoMo", "Telecel Cash", "Cards"] },
  { code: "SN", name: "Senegal", region: "africa", currency: "XOF", formatLocale: "fr-SN", siteLocale: "fr", dialCode: "+221", payments: ["Wave", "Orange Money", "Cards"] },
  { code: "ZA", name: "South Africa", region: "africa", currency: "ZAR", formatLocale: "en-ZA", siteLocale: "en", dialCode: "+27", payments: ["Cards", "Instant EFT", "SnapScan"] },
  { code: "EG", name: "Egypt", region: "africa", currency: "EGP", formatLocale: "ar-EG", siteLocale: "ar", dialCode: "+20", payments: ["Cards", "Fawry", "InstaPay"] },
  { code: "MA", name: "Morocco", region: "africa", currency: "MAD", formatLocale: "fr-MA", siteLocale: "fr", dialCode: "+212", payments: ["Cards", "Bank transfer"] },
  // Europe
  { code: "GB", name: "United Kingdom", region: "europe", currency: "GBP", formatLocale: "en-GB", siteLocale: "en", dialCode: "+44", payments: ["Cards", "Apple Pay", "Google Pay"] },
  { code: "IE", name: "Ireland", region: "europe", currency: "EUR", formatLocale: "en-IE", siteLocale: "en", dialCode: "+353", payments: ["Cards", "Apple Pay", "Google Pay"] },
  { code: "FR", name: "France", region: "europe", currency: "EUR", formatLocale: "fr-FR", siteLocale: "fr", dialCode: "+33", payments: ["Cards", "Apple Pay", "Google Pay"] },
  { code: "ES", name: "Spain", region: "europe", currency: "EUR", formatLocale: "es-ES", siteLocale: "es", dialCode: "+34", payments: ["Cards", "Bizum", "Apple Pay"] },
  { code: "PT", name: "Portugal", region: "europe", currency: "EUR", formatLocale: "pt-PT", siteLocale: "pt", dialCode: "+351", payments: ["Cards", "MB WAY", "Multibanco"] },
  { code: "IT", name: "Italy", region: "europe", currency: "EUR", formatLocale: "it-IT", siteLocale: "en", dialCode: "+39", payments: ["Cards", "Apple Pay", "Google Pay"] },
  { code: "DE", name: "Germany", region: "europe", currency: "EUR", formatLocale: "de-DE", siteLocale: "en", dialCode: "+49", payments: ["Cards", "SEPA", "Apple Pay"] },
  { code: "NL", name: "Netherlands", region: "europe", currency: "EUR", formatLocale: "nl-NL", siteLocale: "en", dialCode: "+31", payments: ["iDEAL", "Cards", "Apple Pay"] },
  { code: "GR", name: "Greece", region: "europe", currency: "EUR", formatLocale: "el-GR", siteLocale: "en", dialCode: "+30", payments: ["Cards", "Apple Pay", "Google Pay"] },
  // Middle East
  { code: "AE", name: "United Arab Emirates", region: "middle-east", currency: "AED", formatLocale: "en-AE", siteLocale: "en", dialCode: "+971", payments: ["Cards", "Apple Pay", "Tabby"] },
  { code: "QA", name: "Qatar", region: "middle-east", currency: "QAR", formatLocale: "en-QA", siteLocale: "ar", dialCode: "+974", payments: ["Cards", "Apple Pay"] },
  { code: "SA", name: "Saudi Arabia", region: "middle-east", currency: "SAR", formatLocale: "ar-SA", siteLocale: "ar", dialCode: "+966", payments: ["mada", "Cards", "Apple Pay"] },
  // Asia-Pacific
  { code: "IN", name: "India", region: "asia-pacific", currency: "INR", formatLocale: "en-IN", siteLocale: "en", dialCode: "+91", payments: ["UPI", "Cards", "Net banking"] },
  { code: "SG", name: "Singapore", region: "asia-pacific", currency: "SGD", formatLocale: "en-SG", siteLocale: "en", dialCode: "+65", payments: ["PayNow", "Cards", "Apple Pay"] },
  { code: "TH", name: "Thailand", region: "asia-pacific", currency: "THB", formatLocale: "th-TH", siteLocale: "en", dialCode: "+66", payments: ["PromptPay", "Cards"] },
  { code: "ID", name: "Indonesia", region: "asia-pacific", currency: "IDR", formatLocale: "id-ID", siteLocale: "en", dialCode: "+62", payments: ["QRIS", "Cards", "Bank transfer"] },
  { code: "JP", name: "Japan", region: "asia-pacific", currency: "JPY", formatLocale: "ja-JP", siteLocale: "en", dialCode: "+81", payments: ["Cards", "Konbini", "PayPay"] },
  { code: "AU", name: "Australia", region: "asia-pacific", currency: "AUD", formatLocale: "en-AU", siteLocale: "en", dialCode: "+61", payments: ["Cards", "Apple Pay", "PayID"] },
  // Americas
  { code: "US", name: "United States", region: "americas", currency: "USD", formatLocale: "en-US", siteLocale: "en", dialCode: "+1", payments: ["Cards", "Apple Pay", "Google Pay"] },
  { code: "CA", name: "Canada", region: "americas", currency: "CAD", formatLocale: "en-CA", siteLocale: "en", dialCode: "+1", payments: ["Cards", "Interac", "Apple Pay"] },
  { code: "MX", name: "Mexico", region: "americas", currency: "MXN", formatLocale: "es-MX", siteLocale: "es", dialCode: "+52", payments: ["Cards", "OXXO", "SPEI"] },
  { code: "BR", name: "Brazil", region: "americas", currency: "BRL", formatLocale: "pt-BR", siteLocale: "pt", dialCode: "+55", payments: ["Pix", "Cards", "Boleto"] },
  { code: "AR", name: "Argentina", region: "americas", currency: "ARS", formatLocale: "es-AR", siteLocale: "es", dialCode: "+54", payments: ["Cards", "Mercado Pago"] },
  { code: "CO", name: "Colombia", region: "americas", currency: "COP", formatLocale: "es-CO", siteLocale: "es", dialCode: "+57", payments: ["PSE", "Nequi", "Cards"] },
  { code: "JM", name: "Jamaica", region: "americas", currency: "JMD", formatLocale: "en-JM", siteLocale: "en", dialCode: "+1", payments: ["Cards", "Bank transfer"] },
];

export type City = {
  slug: string;
  name: string;
  country: string; // ISO alpha-2
  timezone: string; // IANA
  lat: number;
  lng: number;
  /** One or two sentences of unique editorial context. Never statistics we cannot source. */
  blurb: string;
  /** Occasions this city is known for hosting — used for internal linking and copy. */
  known: string[];
};

export const cities: City[] = [
  // Africa
  { slug: "nairobi", name: "Nairobi", country: "KE", timezone: "Africa/Nairobi", lat: -1.2921, lng: 36.8219, blurb: "Garden weddings in Karen, ruracios that fill a compound, rooftop launches in Westlands and gospel concerts that run late — Nairobi celebrates at every scale.", known: ["weddings", "ruracio", "corporate", "concerts"] },
  { slug: "mombasa", name: "Mombasa", country: "KE", timezone: "Africa/Nairobi", lat: -4.0435, lng: 39.6682, blurb: "Ocean-front ceremonies, Swahili-coast cuisine and Old Town backdrops make Mombasa a favourite for destination weddings and festive escapes.", known: ["destination-weddings", "beach", "festivals"] },
  { slug: "kisumu", name: "Kisumu", country: "KE", timezone: "Africa/Nairobi", lat: -0.0917, lng: 34.768, blurb: "Lakeside sunsets on Victoria give Kisumu celebrations a setting few cities can match, from intimate dinners to full-day weddings.", known: ["weddings", "private-dinners"] },
  { slug: "dar-es-salaam", name: "Dar es Salaam", country: "TZ", timezone: "Africa/Dar_es_Salaam", lat: -6.7924, lng: 39.2083, blurb: "Harbour-side receptions, taarab and bongo flava nights, and corporate gatherings in a fast-growing coastal capital.", known: ["weddings", "concerts", "corporate"] },
  { slug: "zanzibar", name: "Zanzibar", country: "TZ", timezone: "Africa/Dar_es_Salaam", lat: -6.1659, lng: 39.2026, blurb: "White-sand vows, Stone Town rooftops and dhow-cruise receptions — Zanzibar is one of Africa's great destination-wedding islands.", known: ["destination-weddings", "beach", "honeymoons"] },
  { slug: "kampala", name: "Kampala", country: "UG", timezone: "Africa/Kampala", lat: 0.3476, lng: 32.5825, blurb: "Kukyala and kwanjula introductions, hillside gardens and a nightlife that keeps the city's event calendar full all year.", known: ["introductions", "weddings", "concerts"] },
  { slug: "kigali", name: "Kigali", country: "RW", timezone: "Africa/Kigali", lat: -1.9441, lng: 30.0619, blurb: "Clean, green and conference-ready, Kigali pairs international summits with elegant gusaba ceremonies and garden receptions.", known: ["conferences", "weddings", "corporate"] },
  { slug: "addis-ababa", name: "Addis Ababa", country: "ET", timezone: "Africa/Addis_Ababa", lat: 9.0108, lng: 38.7613, blurb: "Diplomatic galas, Ethio-jazz evenings and multi-day wedding festivities shape celebrations in Africa's diplomatic capital.", known: ["weddings", "galas", "conferences"] },
  { slug: "lagos", name: "Lagos", country: "NG", timezone: "Africa/Lagos", lat: 6.5244, lng: 3.3792, blurb: "Owambe parties, aso ebi in every colour and Detty December concerts — Lagos does celebration with unmatched energy.", known: ["weddings", "owambe", "concerts", "festivals"] },
  { slug: "abuja", name: "Abuja", country: "NG", timezone: "Africa/Lagos", lat: 9.0765, lng: 7.3986, blurb: "Grand ballroom weddings, policy conferences and polished corporate dinners define events in Nigeria's capital.", known: ["weddings", "conferences", "corporate"] },
  { slug: "accra", name: "Accra", country: "GH", timezone: "Africa/Accra", lat: 5.6037, lng: -0.187, blurb: "Kente-rich traditional engagements, beachfront parties and a December festival season that draws the diaspora home.", known: ["engagements", "festivals", "concerts"] },
  { slug: "dakar", name: "Dakar", country: "SN", timezone: "Africa/Dakar", lat: 14.7167, lng: -17.4677, blurb: "Mbalax nights, Atlantic-edge terraces and a strong arts calendar make Dakar a cultural events hub for West Africa.", known: ["concerts", "festivals", "weddings"] },
  { slug: "johannesburg", name: "Johannesburg", country: "ZA", timezone: "Africa/Johannesburg", lat: -26.2041, lng: 28.0473, blurb: "Lobola celebrations, amapiano festivals and Sandton conference season keep Johannesburg's venues busy year-round.", known: ["weddings", "festivals", "conferences"] },
  { slug: "cape-town", name: "Cape Town", country: "ZA", timezone: "Africa/Johannesburg", lat: -33.9249, lng: 18.4241, blurb: "Winelands weddings, Table Mountain views and summer festivals make Cape Town a world-class celebration destination.", known: ["destination-weddings", "festivals", "corporate"] },
  { slug: "cairo", name: "Cairo", country: "EG", timezone: "Africa/Cairo", lat: 30.0444, lng: 31.2357, blurb: "Nile-side zaffa processions, palace ballrooms and pyramid-view galas give Cairo celebrations a sense of history.", known: ["weddings", "galas", "concerts"] },
  { slug: "marrakech", name: "Marrakech", country: "MA", timezone: "Africa/Casablanca", lat: 31.6295, lng: -7.9811, blurb: "Riads, desert-edge palaces and lantern-lit courtyards make Marrakech a dream for destination weddings and incentive trips.", known: ["destination-weddings", "corporate-retreats"] },
  // Europe
  { slug: "london", name: "London", country: "GB", timezone: "Europe/London", lat: 51.5072, lng: -0.1276, blurb: "From registry-office elopements to multi-day South Asian and African weddings, London hosts the world's celebrations — plus a gig and conference calendar that never stops.", known: ["weddings", "concerts", "conferences", "corporate"] },
  { slug: "manchester", name: "Manchester", country: "GB", timezone: "Europe/London", lat: 53.4808, lng: -2.2426, blurb: "Mill-conversion venues, a legendary live-music scene and a growing conference district give Manchester real range.", known: ["weddings", "concerts", "conferences"] },
  { slug: "dublin", name: "Dublin", country: "IE", timezone: "Europe/Dublin", lat: 53.3498, lng: -6.2603, blurb: "Georgian townhouses, castle estates within an hour and a tech-conference calendar make Dublin a natural events city.", known: ["weddings", "conferences"] },
  { slug: "paris", name: "Paris", country: "FR", timezone: "Europe/Paris", lat: 48.8566, lng: 2.3522, blurb: "Château weddings on the city's edge, haute-couture launches and intimate dinners with a view of the Seine.", known: ["destination-weddings", "launches", "private-dinners"] },
  { slug: "lisbon", name: "Lisbon", country: "PT", timezone: "Europe/Lisbon", lat: 38.7223, lng: -9.1393, blurb: "Miradouro sunsets, palace quintas and an easy-going climate have made Lisbon a favourite for destination weddings and tech summits.", known: ["destination-weddings", "conferences"] },
  { slug: "madrid", name: "Madrid", country: "ES", timezone: "Europe/Madrid", lat: 40.4168, lng: -3.7038, blurb: "Late-night receptions, palace courtyards and a packed concert calendar — Madrid celebrates late and celebrates well.", known: ["weddings", "concerts"] },
  { slug: "barcelona", name: "Barcelona", country: "ES", timezone: "Europe/Madrid", lat: 41.3874, lng: 2.1686, blurb: "Modernista venues, Mediterranean beach clubs and global congresses make Barcelona one of Europe's busiest event cities.", known: ["destination-weddings", "conferences", "festivals"] },
  { slug: "rome", name: "Rome", country: "IT", timezone: "Europe/Rome", lat: 41.9028, lng: 12.4964, blurb: "Villa gardens, ancient backdrops and long Italian lunches make Rome a timeless choice for weddings and milestone birthdays.", known: ["destination-weddings", "birthdays"] },
  { slug: "berlin", name: "Berlin", country: "DE", timezone: "Europe/Berlin", lat: 52.52, lng: 13.405, blurb: "Industrial lofts, techno institutions and a deep conference scene make Berlin a city for bold launches and long nights.", known: ["concerts", "conferences", "launches"] },
  { slug: "amsterdam", name: "Amsterdam", country: "NL", timezone: "Europe/Amsterdam", lat: 52.3676, lng: 4.9041, blurb: "Canal-house dinners, boat receptions and dance-festival season give Amsterdam celebrations a distinctive rhythm.", known: ["festivals", "weddings", "corporate"] },
  { slug: "santorini", name: "Santorini", country: "GR", timezone: "Europe/Athens", lat: 36.3932, lng: 25.4615, blurb: "Caldera-edge vows at golden hour — Santorini is one of the most requested destination-wedding settings in the world.", known: ["destination-weddings", "honeymoons"] },
  // Middle East
  { slug: "dubai", name: "Dubai", country: "AE", timezone: "Asia/Dubai", lat: 25.2048, lng: 55.2708, blurb: "Desert camps, skyline ballrooms and a winter season of concerts and expos — Dubai is built for spectacular events.", known: ["weddings", "concerts", "conferences", "corporate"] },
  { slug: "abu-dhabi", name: "Abu Dhabi", country: "AE", timezone: "Asia/Dubai", lat: 24.4539, lng: 54.3773, blurb: "Island resorts, cultural-district venues and major sporting weekends make Abu Dhabi a polished events capital.", known: ["weddings", "sports", "corporate"] },
  { slug: "doha", name: "Doha", country: "QA", timezone: "Asia/Qatar", lat: 25.2854, lng: 51.531, blurb: "Waterfront ballrooms, world-class sports venues and a busy summit calendar define the Doha events scene.", known: ["weddings", "sports", "conferences"] },
  { slug: "riyadh", name: "Riyadh", country: "SA", timezone: "Asia/Riyadh", lat: 24.7136, lng: 46.6753, blurb: "Riyadh Season festivals, grand ballroom weddings and a fast-growing conference circuit are reshaping the capital's calendar.", known: ["festivals", "weddings", "conferences"] },
  // Asia-Pacific
  { slug: "mumbai", name: "Mumbai", country: "IN", timezone: "Asia/Kolkata", lat: 19.076, lng: 72.8777, blurb: "Sangeet nights, sea-facing ballrooms and Bollywood-scale production make Mumbai weddings legendary.", known: ["weddings", "sangeet", "concerts"] },
  { slug: "delhi", name: "Delhi", country: "IN", timezone: "Asia/Kolkata", lat: 28.6139, lng: 77.209, blurb: "Farmhouse weddings, winter wedding season and major trade fairs keep Delhi's event professionals in constant demand.", known: ["weddings", "conferences", "exhibitions"] },
  { slug: "singapore", name: "Singapore", country: "SG", timezone: "Asia/Singapore", lat: 1.3521, lng: 103.8198, blurb: "Garden-city venues, rooftop bars and Asia's busiest conference calendar make Singapore effortless for planners.", known: ["conferences", "weddings", "corporate"] },
  { slug: "bangkok", name: "Bangkok", country: "TH", timezone: "Asia/Bangkok", lat: 13.7563, lng: 100.5018, blurb: "Riverside hotels, temple-view terraces and street-food-inspired catering give Bangkok events unforgettable flavour.", known: ["weddings", "festivals", "corporate"] },
  { slug: "bali", name: "Bali", country: "ID", timezone: "Asia/Makassar", lat: -8.3405, lng: 115.092, blurb: "Cliff-top chapels, rice-terrace villas and beach-club parties make Bali a favourite for destination weddings and retreats.", known: ["destination-weddings", "retreats"] },
  { slug: "tokyo", name: "Tokyo", country: "JP", timezone: "Asia/Tokyo", lat: 35.6762, lng: 139.6503, blurb: "Precision-run hotel weddings, shrine ceremonies and arena tours — Tokyo sets the standard for flawless event delivery.", known: ["weddings", "concerts", "conferences"] },
  { slug: "sydney", name: "Sydney", country: "AU", timezone: "Australia/Sydney", lat: -33.8688, lng: 151.2093, blurb: "Harbour-view receptions, beach ceremonies and a summer festival calendar make Sydney a celebration city.", known: ["weddings", "festivals", "corporate"] },
  { slug: "melbourne", name: "Melbourne", country: "AU", timezone: "Australia/Melbourne", lat: -37.8136, lng: 144.9631, blurb: "Laneway venues, Yarra Valley vineyards and a famously packed arts and sports calendar.", known: ["weddings", "festivals", "sports"] },
  // Americas
  { slug: "new-york", name: "New York", country: "US", timezone: "America/New_York", lat: 40.7128, lng: -74.006, blurb: "Loft weddings, rooftop galas, Broadway nights and Midtown conferences — New York has a venue for every ambition.", known: ["weddings", "galas", "concerts", "conferences"] },
  { slug: "los-angeles", name: "Los Angeles", country: "US", timezone: "America/Los_Angeles", lat: 34.0522, lng: -118.2437, blurb: "Malibu ceremonies, Hollywood premieres and desert-festival season make LA a city of showstopping events.", known: ["weddings", "premieres", "festivals"] },
  { slug: "miami", name: "Miami", country: "US", timezone: "America/New_York", lat: 25.7617, lng: -80.1918, blurb: "Quinceañeras, Art Basel week and beachfront weddings give Miami a vibrant, multicultural events scene.", known: ["weddings", "quinceaneras", "festivals"] },
  { slug: "toronto", name: "Toronto", country: "CA", timezone: "America/Toronto", lat: 43.6532, lng: -79.3832, blurb: "One of the world's most multicultural cities, Toronto hosts weddings from every tradition alongside a major festival calendar.", known: ["weddings", "festivals", "conferences"] },
  { slug: "mexico-city", name: "Mexico City", country: "MX", timezone: "America/Mexico_City", lat: 19.4326, lng: -99.1332, blurb: "Hacienda weddings, mariachi serenades and a thriving design and music scene make CDMX irresistible.", known: ["weddings", "quinceaneras", "concerts"] },
  { slug: "cancun", name: "Cancún", country: "MX", timezone: "America/Cancun", lat: 21.1619, lng: -86.8515, blurb: "Turquoise water, cenote ceremonies and all-inclusive resorts make Cancún a destination-wedding classic.", known: ["destination-weddings", "beach"] },
  { slug: "sao-paulo", name: "São Paulo", country: "BR", timezone: "America/Sao_Paulo", lat: -23.5558, lng: -46.6396, blurb: "Grand casamentos, Latin America's biggest trade fairs and a nightlife that never sleeps.", known: ["weddings", "conferences", "concerts"] },
  { slug: "rio-de-janeiro", name: "Rio de Janeiro", country: "BR", timezone: "America/Sao_Paulo", lat: -22.9068, lng: -43.1729, blurb: "Carnaval energy, beach ceremonies under Sugarloaf and samba-fuelled receptions.", known: ["festivals", "destination-weddings"] },
  { slug: "buenos-aires", name: "Buenos Aires", country: "AR", timezone: "America/Argentina/Buenos_Aires", lat: -34.6037, lng: -58.3816, blurb: "Belle-époque palacios, tango-led first dances and late, long asados define celebrations in Buenos Aires.", known: ["weddings", "concerts"] },
  { slug: "bogota", name: "Bogotá", country: "CO", timezone: "America/Bogota", lat: 4.711, lng: -74.0721, blurb: "Andean haciendas, salsa-filled receptions and a growing festival circuit make Bogotá a rising events city.", known: ["weddings", "festivals"] },
  { slug: "kingston", name: "Kingston", country: "JM", timezone: "America/Jamaica", lat: 17.9712, lng: -76.7936, blurb: "Reggae and dancehall heritage, Blue Mountain views and sound-system culture give Kingston events an unmistakable pulse.", known: ["concerts", "festivals", "weddings"] },
];

const countryByCode = new Map(countries.map((c) => [c.code, c]));
const cityBySlug = new Map(cities.map((c) => [c.slug, c]));

export function getCountry(code: string | undefined | null): Country | undefined {
  return code ? countryByCode.get(code.toUpperCase()) : undefined;
}
export function getCity(slug: string | undefined | null): City | undefined {
  return slug ? cityBySlug.get(slug) : undefined;
}
export function cityCountry(city: City): Country {
  const country = countryByCode.get(city.country);
  if (!country) throw new Error(`Unknown country ${city.country} for ${city.slug}`);
  return country;
}
export function citiesInRegion(region: RegionId): City[] {
  return cities.filter((c) => countryByCode.get(c.country)?.region === region);
}
export function citiesInCountry(code: string): City[] {
  return cities.filter((c) => c.country === code);
}

/** Fallback market when geolocation is unavailable. */
export const defaultCountry = "KE";
