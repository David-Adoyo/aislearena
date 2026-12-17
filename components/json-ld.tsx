import type { JsonLd as JsonLdData } from "@/lib/seo";

/** Renders structured data safely: "<" is escaped so content can't break out of the script tag. */
export function JsonLd({ data }: { data: JsonLdData | JsonLdData[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
