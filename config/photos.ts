/**
 * Photography registry. Every file here is a generated photorealistic editorial image
 * (Figma AI), not a photo of any real business or event. Use it for category and occasion
 * artwork and for sample listings only; never as a real listing's own photo.
 */
export type Photo = { src: string; alt: string };

export const photos = {
  heroWedding: { src: "/photos/hero-wedding.jpg", alt: "Guests raising a toast at a candlelit garden wedding reception" },
  planner: { src: "/photos/planner.jpg", alt: "An event planner arranging flowers on a long reception table" },
  conference: { src: "/photos/conference.jpg", alt: "A speaker on stage in front of a conference audience" },
  festival: { src: "/photos/festival.jpg", alt: "A woman with her hand raised, smiling in a festival crowd at sunset" },
  photographer: { src: "/photos/photographer.jpg", alt: "A wedding photographer photographing a couple under a flower arch" },
  chef: { src: "/photos/chef.jpg", alt: "A chef garnishing a plated starter in a catering kitchen" },
  florist: { src: "/photos/florist.jpg", alt: "A florist on a stepladder finishing a wedding flower arch" },
  dj: { src: "/photos/dj.jpg", alt: "A DJ mixing at a rooftop party at dusk" },
  birthday: { src: "/photos/birthday.jpg", alt: "A grandmother about to blow out the candles on her birthday cake with family" },
  venueHall: { src: "/photos/venue-hall.jpg", alt: "A ballroom with chandeliers set with round tables for a reception" },
} satisfies Record<string, Photo>;

export const occasionPhotos: Record<string, Photo> = {
  wedding: photos.heroWedding,
  birthday: photos.birthday,
  corporate: photos.conference,
  conference: photos.conference,
  "private-dinner": photos.planner,
};

export const categoryPhotos: Record<string, Photo> = {
  "wedding-planners": photos.planner,
  "event-planners": photos.planner,
  "corporate-event-planners": photos.conference,
  "wedding-venues": photos.venueHall,
  "conference-venues": photos.venueHall,
  "party-venues": photos.venueHall,
  "wedding-photographers": photos.photographer,
  "event-photographers": photos.photographer,
  caterers: photos.chef,
  "wedding-caterers": photos.chef,
  "private-chefs": photos.chef,
  decorators: photos.florist,
  florists: photos.florist,
  djs: photos.dj,
};

const eventTypePool: Record<string, Photo[]> = {
  music: [photos.dj, photos.festival],
  festivals: [photos.festival, photos.dj],
  conferences: [photos.conference],
  networking: [photos.conference],
};

/** Photo for a sample event of this type, alternating within the pool so a grid doesn't repeat one image. */
export function eventTypePhoto(type: string, seed: string): Photo | undefined {
  const pool = eventTypePool[type];
  if (!pool) return undefined;
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return pool[h % pool.length];
}
