# ADR 0002: Sample content gating

Sample vendors and events have `isDemo: true`, carry "(Sample)" in their names, show a banner and badges, are noindex, are excluded from the sitemap and JSON-LD, and are disabled when `VERCEL_ENV=production` (overridable with `NEXT_PUBLIC_DEMO_CONTENT`). We never show fabricated ratings, reviews or statistics. Ratings appear only once a vendor has `minReviewsToShowRating` verified reviews.
