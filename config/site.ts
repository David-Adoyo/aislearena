/**
 * Site-wide configuration. Unconfirmed values are tracked in /docs/placeholders.md.
 * Domain: aislearena.co.ke (email sending through Resend once its DNS records verify).
 */
export const site = {
  name: "Aisle & Arena",
  /** Use where an ampersand is not allowed (handles, email, identifiers). */
  handle: "aisleandarena",
  tagline: "From the aisle to the arena.",
  supportingLine: "Plan it. Book it. Ticket it.",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://aislearena.co.ke").replace(/\/$/, ""),
  /** General enquiries, partnerships and the "from" address on site email. */
  email: "info@aislearena.co.ke",
  /** Help with bookings, tickets, payments and accounts. */
  supportEmail: "support@aislearena.co.ke",
  social: {
    instagram: "https://www.instagram.com/aisleandarena",
    x: "https://x.com/aisleandarena",
    linkedin: "https://www.linkedin.com/company/aisleandarena",
    tiktok: "https://www.tiktok.com/@aisleandarena",
  },
  /** Registered business behind the trading name (Business Names Act, Kenya). */
  legalName: "Aisle Arena Events",
  registrationNumber: "BN-RRSKEVK3",
  themeColor: "#0E1A3B",
} as const;

/**
 * Commercial settings. Commission, ticket fee and founding rate confirmed by the owner on 31 Dec 2026.
 * Every value here maps to a placeholder token and is editable without code changes
 * once the admin configuration module exists (Stage 10).
 */
export const commercial = {
  /** {{SERVICE_COMMISSION_PCT}} */
  serviceCommissionPct: 12,
  /** {{TICKET_FEE_PCT}} — applied per paid ticket; free events carry no fee. */
  ticketFeePct: 6,
  /** {{CHECKOUT_HOLD_MINUTES}} */
  checkoutHoldMinutes: 10,
  /** {{MIN_LISTINGS_FOR_INDEX}} — thin-page rule for category × location pages. */
  minListingsForIndex: 5,
  /** {{MIN_REVIEWS_TO_SHOW_RATING}} */
  minReviewsToShowRating: 3,
  /** {{PAST_EVENT_NOINDEX_DAYS}} */
  pastEventNoindexDays: 90,
  /** {{FOUNDING_VENDOR_COMMISSION}} / {{FOUNDING_PERIOD_MONTHS}} */
  foundingVendorCommissionPct: 8,
  /** Founding businesses also pay this per paid ticket (fee_rules ticket_fee/promotion/founding). */
  foundingTicketFeePct: 4,
  foundingPeriodMonths: 6,
} as const;
