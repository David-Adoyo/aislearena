/**
 * Short, muted clips for the homepage hero, played in turn under the cut-paper art.
 * Real footage only (no animation), each file used once on the site. `credit` records the
 * source and licence; Pexels clips are free for commercial use with no attribution required.
 */
export type HeroClip = { src: string; poster: string; label: { en: string; sw: string }; credit: string };

export const heroClips: HeroClip[] = [
  { src: "/videos/hero-traditional-ceremony.mp4", poster: "/videos/hero-traditional-ceremony.jpg", label: { en: "Traditional ceremony", sw: "Sherehe ya kitamaduni" }, credit: "Pexels video 38299946, Pexels licence" },
  { src: "/videos/hero-wedding.mp4", poster: "/videos/hero-wedding.jpg", label: { en: "Wedding", sw: "Harusi" }, credit: "Pexels video 8775889, Pexels licence" },
  { src: "/videos/hero-conference.mp4", poster: "/videos/hero-conference.jpg", label: { en: "Conference", sw: "Kongamano" }, credit: "Pexels video 8716442, Pexels licence" },
  { src: "/videos/hero-cultural-dance.mp4", poster: "/videos/hero-cultural-dance.jpg", label: { en: "Cultural dance", sw: "Ngoma za kitamaduni" }, credit: "Pexels video 34773582, Pexels licence" },
  { src: "/videos/hero-party-night.mp4", poster: "/videos/hero-party-night.jpg", label: { en: "Party night", sw: "Usiku wa sherehe" }, credit: "Pexels video 8039293, Pexels licence" },
  { src: "/videos/hero-birthday.mp4", poster: "/videos/hero-birthday.jpg", label: { en: "Birthday", sw: "Siku ya kuzaliwa" }, credit: "Pexels video 8684355, Pexels licence" },
];
