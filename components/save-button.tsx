"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { savedStateAction, toggleSavedAction, type SaveState } from "@/lib/actions/saved";

/** Save to favourites. The page itself is cached, so the saved state loads after hydration. */
export function SaveButton({ kind, slug, labels, next, tone = "light" }: { kind: "vendor" | "event"; slug: string; labels: { save: string; saved: string; signIn: string }; next: string; tone?: "light" | "dark" }) {
  const [state, setState] = useState<SaveState | null>(null);
  const [pending, start] = useTransition();
  useEffect(() => { savedStateAction(kind, slug).then(setState).catch(() => setState({ signedIn: false, saved: false })); }, [kind, slug]);
  const base = `inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition ${tone === "dark" ? "bg-white/15 text-white ring-1 ring-white/30 hover:bg-white/25" : "bg-mist text-navy ring-1 ring-navy/15 hover:bg-apricot"}`;
  if (state && !state.signedIn) {
    return <Link href={`/sign-in?next=${encodeURIComponent(next)}`} className={base}><Heart className="h-4 w-4" aria-hidden />{labels.signIn}</Link>;
  }
  const saved = !!state?.saved;
  return (
    <button type="button" className={base} aria-pressed={saved} disabled={!state || pending}
      onClick={() => start(async () => setState(await toggleSavedAction(kind, slug)))}>
      <Heart className={`h-4 w-4 ${saved ? "fill-current text-apricot-deep" : ""}`} aria-hidden />
      {saved ? labels.saved : labels.save}
    </button>
  );
}
