import Link from "next/link";
import { Ampersand } from "@/components/brand";
import { Container } from "@/components/ui";

export default function NotFound() {
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <Ampersand className="h-20 w-auto text-gold" />
      <h1 className="display mt-8 text-5xl">This page has left the party.</h1>
      <p className="mt-4 max-w-md text-ink-2">The link may be old, or the event may have ended. Let's get you somewhere worth being.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="inline-flex h-11 items-center rounded-xl bg-charcoal px-5 text-sm font-extrabold uppercase text-ivory">Home</Link>
        <Link href="/events" className="inline-flex h-11 items-center rounded-full border border-charcoal px-5 text-sm font-semibold">Discover events</Link>
      </div>
    </Container>
  );
}
