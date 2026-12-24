import { EventPage, eventMetadata } from "@/components/pages/event-page";

export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<"/[lang]/events/[facet]/[slug]">) {
  return eventMetadata(params);
}

export default async function EventRoute({ params, searchParams }: PageProps<"/[lang]/events/[facet]/[slug]">) {
  const { facet, slug } = await params;
  return <EventPage params={params} searchParams={searchParams} at={`/events/${facet}/${slug}`} />;
}
