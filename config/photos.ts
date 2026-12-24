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

  // Service and occasion photos below are real photographs from Pexels (Pexels licence, free for
  // commercial use), chosen as wide scenes of the service itself so they crop well in wide heroes.
  // Pexels photo 40437365
  "category.wedding-planners": p("cat-wedding-planners", "A couple exchanging vows under a floral arch at an outdoor ceremony, guests looking on"),
  // Pexels photo 7648051
  "category.event-planners": p("cat-event-planners", "Two event planners laying out name badges at a conference registration desk"),
  // Pexels photo 16120243
  "category.corporate-event-planners": p("cat-corporate-event-planners", "A banquet hall set for a corporate gala, round tables facing a lit stage"),
  // Pexels photo 6544769
  "category.wedding-venues": p("cat-wedding-venues", "A garden wedding venue with a wooden arch and rows of benches under palm trees"),
  // Pexels photo 9275222
  "category.conference-venues": p("cat-conference-venues", "A full conference hall watching a speaker on a lit stage"),
  // Pexels photo 10360901
  "category.party-venues": p("cat-party-venues", "Guests dancing under string lights at an evening party"),
  // Pexels photo 40776483
  "category.wedding-photographers": p("cat-wedding-photographers", "A wedding photographer photographing a bride and groom on a beach"),
  // Pexels photo 13521541
  "category.event-photographers": p("cat-event-photographers", "A photographer with a flash taking pictures at an indoor event"),
  // Pexels photo 5599289
  "category.videographers": p("cat-videographers", "A videographer filming an event audience with a camera on a tripod"),
  // Pexels photo 13788485
  "category.photo-booths": p("cat-photo-booths", "A wedding photo booth sign with props such as glasses and speech bubbles"),
  // Pexels photo 37976951
  "category.wedding-caterers": p("cat-wedding-caterers", "A wedding buffet laid out under a pergola with flowers and dishes"),
  // Pexels photo 11157601
  "category.private-chefs": p("cat-private-chefs", "A team of chefs preparing dishes across a kitchen counter"),
  // Pexels photo 7856735
  "category.decorators": p("cat-decorators", "A wedding hall decorated with a flower-lined aisle, white chairs and draped ceiling"),
  // Pexels photo 6913762
  "category.florists": p("cat-florists", "A florist arranging hydrangeas and roses in a vase"),
  // Pexels photo 13230484
  "category.lighting-designers": p("cat-lighting-designers", "A stage lighting rig with blue and red beams above a concert stage"),
  // Pexels photo 7715623
  "category.djs": p("cat-djs", "A DJ playing to a crowd with hands in the air under stage lights"),
  // Pexels photo 8063134
  "category.mcs": p("cat-mcs", "An MC speaking to guests at a wedding reception in a decorated hall"),
  // Pexels photo 35427712
  "category.live-bands": p("cat-live-bands", "A band in suits singing and playing keyboards at an outdoor event"),
  // Pexels photo 34623187
  "category.sound-and-lighting": p("cat-sound-and-lighting", "A sound engineer at the mixing desk facing a lit stage and audience"),
  // Pexels photo 33115768
  "category.tent-and-furniture-hire": p("cat-tent-and-furniture-hire", "A white marquee tent set with chairs for an outdoor wedding"),
  // Pexels photo 29388914
  "category.cake-designers": p("cat-cake-designers", "A tiered wedding cake on a dessert table between flower arrangements"),
  // Pexels photo 39490367
  "category.makeup-artists": p("cat-makeup-artists", "A make-up artist applying make-up to a bride in Nairobi"),
  // Pexels photo 34585117
  "category.event-security": p("cat-event-security", "A security steward in a high-visibility vest watching a crowd at an outdoor event"),
  // Pexels photo 37828108
  "category.guest-transport": p("cat-guest-transport", "A black wedding car decorated with flowers and ribbons"),
  // Pexels photo 25809277
  "category.caterers": p("cat-caterers", "A waiter carrying plated dishes through a busy banquet hall full of seated guests"),
  // Pexels photo 4262415
  "occasion.birthday": p("occ-birthday", "A family clapping around a birthday cake in a bright kitchen"),
};

/** The photo for a slot, if it has one yet. */
export function slotPhoto(slot: string): Photo | undefined {
  return slotPhotos[slot];
}
