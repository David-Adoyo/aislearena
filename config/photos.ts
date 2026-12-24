/**
 * Photography registry. Files are generated photorealistic editorial images (Figma AI) or
 * licensed stock photographs (credited beside their slot) — never a photo of a listed
 * business, and never shown as if it were one.
 *
 * One photo, one place: each file is assigned to exactly one slot, and a slot is
 * either a page section ("home.hero") or one thing the site shows (an occasion, a
 * category, a sample listing, an event, a guide, a town, an organiser). The same
 * thing shows its own photo wherever it appears (its card and its own page), but no
 * file is ever shared between two slots — tests/photos.test.ts enforces it.
 *
 * A slot without a photo yet renders a plain brand panel (components/plate.tsx),
 * never illustration. Real listings only ever show photos their owners upload.
 */
export type Photo = { src: string; alt: string };

const p = (file: string, alt: string): Photo => ({ src: `/photos/${file}.jpg`, alt });

export const slotPhotos: Record<string, Photo> = {
  // Homepage sections
  "home.hero": p("hero-wedding", "Guests raising a toast at a candlelit garden wedding reception"),
  "home.sell": p("conference", "A speaker on stage in front of a conference audience"),
  "home.plan": p("planner", "An event planner arranging flowers on a long reception table"),
  "home.hire": p("photographer", "A wedding photographer photographing a couple under a flower arch"),
  "home.venues": p("venue-hall", "A ballroom with chandeliers set with round tables for a reception"),
  "home.pocket": p("festival", "A woman with her hand raised, smiling in a festival crowd at sunset"),

  // Occasions
  "occasion.wedding": p("occ-wedding", "A bride and groom laughing together in a garden at golden hour"),
  "occasion.birthday": p("birthday", "A grandmother about to blow out the candles on her birthday cake with family"),

  // Sample businesses (vendor.<slug>)
  "vendor.sample-karen-garden-estate": p("v-garden-estate", "A couple walking across a garden lawn with a glass pavilion behind them"),
  "vendor.sample-lens-and-light-studio": p("v-lens-light", "A photographer smiling at the screen of her camera at a wedding"),
  "vendor.sample-savanna-table-catering": p("chef", "A chef garnishing a plated starter in a catering kitchen"),
  "vendor.sample-bassline-sound": p("dj", "A DJ mixing at a rooftop party at dusk"),
  "vendor.sample-petal-and-stem": p("florist", "A florist on a stepladder finishing a wedding flower arch"),
  "vendor.sample-lakeshore-weddings": p("v-lakeshore-weddings", "A wedding planner with a clipboard directing a lakeside set-up"),
  "vendor.sample-coastline-stage-and-sound": p("v-coastline-sound", "A sound technician at a mixing desk beside a lit stage"),
  "vendor.sample-baobab-beach-gardens": p("v-baobab-beach", "A beach ceremony set-up under a baobab tree facing the ocean"),
  "vendor.sample-rift-valley-films": p("v-rift-films", "A videographer filming a wedding with a camera on a gimbal"),
  "vendor.sample-westlands-rooftop-loft": p("v-westlands-rooftop", "Friends toasting at a rooftop party with the city skyline behind"),
  "vendor.sample-lakeside-decor-studio": p("v-lakeside-decor", "A decorator draping gold and ivory fabric over a stage backdrop"),
  "vendor.sample-pwani-flavours": p("v-pwani-flavours", "A cook serving pilau rice from a large pot at an outdoor buffet"),
  "vendor.sample-upper-hill-conference": p("v-upper-hill", "Delegates taking their seats in a conference auditorium"),
  "vendor.sample-mount-kenya-ranch-events": p("v-mount-kenya-ranch", "Friends around a campfire at a ranch with Mount Kenya behind"),
  "vendor.sample-benga-roots-band": p("v-benga-roots", "A guitarist singing on stage with a live band at a wedding party"),
  "vendor.sample-glow-bridal-studio": p("v-glow-bridal", "A make-up artist applying make-up to a smiling bride"),

  // Sample events (event.<slug>)
  "event.sample-sunset-sessions-nairobi": p("e-sunset-sessions", "Friends on picnic blankets watching an outdoor concert under trees"),
  "event.sample-founders-summit-nairobi": p("e-founders-summit", "A founder speaking into a microphone on a conference stage"),
  "event.sample-worship-night-eldoret": p("e-worship-night", "A gospel choir in purple robes singing with raised hands"),
  "event.sample-stand-up-saturday-nairobi": p("e-stand-up", "A comedian with a microphone in front of a brick wall"),
  "event.sample-kisumu-lake-arts": p("e-lake-arts", "Traditional dancers performing by the lake"),
  "event.sample-diani-beach-festival": p("e-diani-festival", "A woman in a colourful wrap dancing on the beach at a sunset festival"),
  "event.sample-nairobi-climate-summit": p("e-climate-summit", "A climate scientist speaking into a microphone on a conference panel"),
  "event.sample-mombasa-swahili-food-fest": p("e-swahili-food", "A food vendor handing over grilled skewers at an evening food festival"),
  "event.sample-benga-night-kisumu": p("e-benga-night", "A guitarist playing with his eyes closed under red stage light"),

  // Occasions
  "occasion.traditional-ceremony": p("occ-ruracio", "A bride in a beaded collar and kitenge dress at a traditional ceremony"),
  "occasion.corporate": p("occ-corporate", "Two colleagues raising a toast at an evening company celebration"),
  "occasion.conference": p("occ-conference", "A delegate with a lanyard taking notes during a conference talk"),
  "occasion.baby-shower": p("occ-baby-shower", "A pregnant woman opening a card at her garden baby shower"),
  "occasion.graduation": p("occ-graduation", "A graduate holding her diploma beside her smiling mother"),
  "occasion.private-dinner": p("occ-private-dinner", "A couple at a candlelit dinner on a deck overlooking a lake at dusk"),

  // Category pages (category.<slug>)
  "category.event-planners": p("c-event-planners", "An event planner briefing her crew over a floor plan in an event hall"),
  "category.wedding-venues": p("c-wedding-venues", "An outdoor wedding venue with white chairs and a floral arch under jacaranda trees"),
  "category.conference-venues": p("c-conference-venues", "A hotel conference room set theatre-style facing a stage and screen"),
  "category.party-venues": p("c-party-venues", "A loft party venue with lounge sofas, candles and city windows at dusk"),
  "category.wedding-planners": p("c-wedding-planners", "A wedding planner with an earpiece checking the timeline on her clipboard"),
  "category.corporate-event-planners": p("c-corporate-planners", "A corporate events manager shaking a guest's hand at a hotel gala"),
  "category.event-photographers": p("c-event-photographers", "An event photographer checking a shot on her camera at an evening party"),
  "category.wedding-photographers": p("c-wedding-photographers", "A wedding photographer smiling with his camera in a garden of bougainvillea"),
  "category.videographers": p("c-videographers", "A videographer filming a wedding reception with a camera on a gimbal"),
  // Pexels photo 25809277 (Pexels licence, free for commercial use): a real photograph, not generated.
  "category.caterers": p("c-caterers-banquet", "A waiter carrying plated dishes through a busy banquet hall full of seated guests"),
  "category.wedding-caterers": p("c-wedding-caterers", "A waitress carrying canapés and champagne at a wedding reception"),
};

/** The photo for a slot, if it has one yet. */
export function slotPhoto(slot: string): Photo | undefined {
  return slotPhotos[slot];
}
