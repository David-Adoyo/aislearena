/**
 * Muted clips for the homepage hero, played in turn under the cut-paper art.
 * Events, venues and celebrations, African-centred, wide and steady: whole people in frame (no tight
 * close-ups), slowed to about
 * two-thirds speed so the hero feels calm. Real footage only, each file used once on the site.
 * `credit` records the source and licence; Pexels clips are free for commercial use with no
 * attribution required.
 */
export type HeroClip = { src: string; poster: string; label: { en: string; sw: string }; credit: string };

export const heroClips: HeroClip[] = [
  { src: "/videos/hero-dance-festival-aerial.mp4", poster: "/videos/hero-dance-festival-aerial.jpg", label: { en: "Cultural festivals", sw: "Tamasha za kitamaduni" }, credit: "Pexels video 30869389, Pexels licence" },
  { src: "/videos/hero-wedding-aerial.mp4", poster: "/videos/hero-wedding-aerial.jpg", label: { en: "Weddings", sw: "Harusi" }, credit: "Pexels video 35904634, Pexels licence" },
  { src: "/videos/hero-concert-stage-aerial.mp4", poster: "/videos/hero-concert-stage-aerial.jpg", label: { en: "Concerts", sw: "Matamasha" }, credit: "Pexels video 3924179 (cropped to leave out the event's own branding), Pexels licence" },
  { src: "/videos/hero-birthday-garden.mp4", poster: "/videos/hero-birthday-garden.jpg", label: { en: "Birthdays", sw: "Siku za kuzaliwa" }, credit: "Pexels video 8684347, Pexels licence" },
  { src: "/videos/hero-venue-banquet-hall.mp4", poster: "/videos/hero-venue-banquet-hall.jpg", label: { en: "Event venues", sw: "Kumbi za matukio" }, credit: "Pexels video 39846486, Pexels licence" },
  { src: "/videos/hero-conference-talk.mp4", poster: "/videos/hero-conference-talk.jpg", label: { en: "Conferences", sw: "Makongamano" }, credit: "Pexels video 8716444, Pexels licence" },
  { src: "/videos/hero-maasai-dance.mp4", poster: "/videos/hero-maasai-dance.jpg", label: { en: "Traditional dance", sw: "Ngoma za kitamaduni" }, credit: "Pexels video 34776280 (Maasai dance, Kenya), Pexels licence" },
  { src: "/videos/hero-traditional-ceremony-tents.mp4", poster: "/videos/hero-traditional-ceremony-tents.jpg", label: { en: "Traditional ceremonies", sw: "Sherehe za kitamaduni" }, credit: "Pexels video 36033077, Pexels licence" },
];
