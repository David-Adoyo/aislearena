import type { Motif } from "@/config/categories";
import type { FeeModel } from "@/lib/fees";

export type Package = { name: string; price: number; unit?: string; includes: string[] };

export type Vendor = {
  slug: string;
  name: string;
  category: string; // landing category slug
  city: string; // city slug
  serviceAreas: string[]; // city slugs
  tagline: string;
  about: string;
  currency: string;
  fromPrice?: number; // minor units
  priceUnit?: string;
  responseTime?: string;
  languages: string[];
  packages: Package[];
  policies: { cancellation: string; deposit: string; travel?: string };
  faqs: { q: string; a: string }[];
  motif: Motif;
  tone: Tone;
  /** Venue-only details */
  venue?: { seated: number; standing: number; setting: "indoor" | "outdoor" | "both"; catering: string };
  /** First uploaded photo (database listings only). */
  cover?: { src: string; alt: string };
  /** Paid placement on this page: always labelled. */
  sponsored?: boolean;
  /** Average of published, booking-verified reviews (database listings only). */
  rating?: { avg: number; count: number };
  /** Business documents checked by the platform (verification level business or higher). */
  verified?: boolean;
  isDemo: boolean;
};

export type Tone = "charcoal" | "terracotta" | "olive" | "gold" | "champagne" | "ink";

export type TicketType = {
  id: string;
  name: string;
  description?: string;
  price: number; // minor units, face value
  capacity: number;
  sold: number;
  maxPerOrder: number;
  salesStart?: string;
  salesEnd?: string;
};

export type PublicEvent = {
  slug: string;
  title: string;
  type: string; // eventTypes slug
  city: string;
  venueName: string;
  address: string;
  start: string; // ISO UTC
  end: string;
  currency: string;
  feeModel: FeeModel;
  /** Ticket fee % for this event (founding businesses pay less); defaults to the standard rate. */
  feePct?: number;
  organiser: string; // organiser slug
  summary: string;
  description: string[];
  programme: { time: string; item: string }[];
  ticketTypes: TicketType[];
  ageRestriction?: string;
  accessibility?: string;
  refundPolicy: string;
  status: "scheduled" | "postponed" | "cancelled";
  motif: Motif;
  tone: Tone;
  cover?: { src: string; alt: string };
  /** Paid placement on this page: always labelled. */
  sponsored?: boolean;
  isDemo: boolean;
};

export type Organiser = {
  slug: string;
  name: string;
  city: string;
  about: string;
  motif: Motif;
  tone: Tone;
  isDemo: boolean;
};
