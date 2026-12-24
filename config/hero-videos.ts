/**
 * Short, muted clips for the homepage hero, played in turn under the cut-paper art.
 * Audience-first and premium: packed concerts, wedding guests celebrating, full conference
 * halls, finished table settings, plus the traditional dance and ceremony.
 * Real footage only (no animation), each file used once on the site. `credit` records the
 * source and licence; Pexels clips are free for commercial use with no attribution required.
 */
export type HeroClip = { src: string; poster: string; label: { en: string; sw: string }; credit: string };

export const heroClips: HeroClip[] = [
  { src: "/videos/hero-concert-arena.mp4", poster: "/videos/hero-concert-arena.jpg", label: { en: "Concerts", sw: "Matamasha" }, credit: "Pexels video 34059094, Pexels licence" },
  { src: "/videos/hero-wedding-reception.mp4", poster: "/videos/hero-wedding-reception.jpg", label: { en: "Wedding receptions", sw: "Sherehe za harusi" }, credit: "Pexels video 29028274, Pexels licence" },
  { src: "/videos/hero-cultural-dance.mp4", poster: "/videos/hero-cultural-dance.jpg", label: { en: "Traditional dance", sw: "Ngoma za kitamaduni" }, credit: "Pexels video 34773582, Pexels licence" },
  { src: "/videos/hero-conference-audience.mp4", poster: "/videos/hero-conference-audience.jpg", label: { en: "Conferences", sw: "Makongamano" }, credit: "Pexels video 11060088, Pexels licence" },
  { src: "/videos/hero-table-setting.mp4", poster: "/videos/hero-table-setting.jpg", label: { en: "Décor & set-up", sw: "Mapambo na maandalizi" }, credit: "Pexels video 28572592, Pexels licence" },
  { src: "/videos/hero-traditional-ceremony.mp4", poster: "/videos/hero-traditional-ceremony.jpg", label: { en: "Traditional ceremonies", sw: "Sherehe za kitamaduni" }, credit: "Pexels video 38299946, Pexels licence" },
  { src: "/videos/hero-concert-crowd.mp4", poster: "/videos/hero-concert-crowd.jpg", label: { en: "Live shows", sw: "Maonyesho ya moja kwa moja" }, credit: "Pexels video 26744649, Pexels licence" },
];
