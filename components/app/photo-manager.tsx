import Image from "next/image";
import { photoAction } from "@/lib/actions/business";
import type { PhotoRow } from "@/lib/server/organisations";
import { Field, Input } from "./ui";
import { Submit } from "./client";

/** Upload, reorder (cover) and remove photos for a listing or an event. */
export function PhotoManager({ org, portal, listingId, eventId, photos, gallery = "promo", locked }: { org: string; portal: "vendor" | "organiser"; listingId?: string; eventId?: string; photos: PhotoRow[]; gallery?: "promo" | "recap"; locked?: string }) {
  const recap = gallery === "recap";
  const hidden = (
    <>
      <input type="hidden" name="org" value={org} /><input type="hidden" name="portal" value={portal} />
      {listingId && <input type="hidden" name="listing" value={listingId} />}{eventId && <input type="hidden" name="event" value={eventId} />}{recap && <input type="hidden" name="gallery" value="recap" />}
    </>
  );
  return (
    <div>
      {photos.length === 0 ? <p className="text-ink-2">{recap ? "No photos from the event yet." : "No photos yet. Listings with real photos of your work get far more enquiries."}</p> : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {photos.map((p, i) => (
            <li key={p.id} className="overflow-hidden rounded-xl border border-sand bg-white">
              <div className="relative aspect-[4/3]"><Image src={`/media/${p.id}`} alt={p.alt} fill sizes="(min-width: 640px) 25vw, 50vw" className="object-cover" /></div>
              <div className="flex items-center justify-between gap-2 p-2 text-xs">
                {recap ? <span className="text-ink-3">#{i + 1}</span> : i === 0 ? <span className="font-bold text-success">Cover</span> : (
                  <form action={photoAction}>{hidden}<input type="hidden" name="op" value="cover" /><input type="hidden" name="media" value={p.id} /><button className="font-bold text-navy underline">Make cover</button></form>
                )}
                <form action={photoAction}>{hidden}<input type="hidden" name="op" value="remove" /><input type="hidden" name="media" value={p.id} /><button className="font-bold text-error underline">Remove</button></form>
              </div>
            </li>
          ))}
        </ul>
      )}
      {locked ? <p className="mt-4 rounded-xl bg-champagne/50 p-4 text-sm text-ink-2">{locked}</p> : <form action={photoAction} className="mt-4 grid items-end gap-3 rounded-xl bg-champagne/50 p-4 sm:grid-cols-[1fr_1fr_auto]">
        {hidden}<input type="hidden" name="op" value="add" />
        <Field label="Photo" hint="JPEG, PNG or WebP, up to 5 MB. Location data is removed."><input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required className="block w-full text-sm" /></Field>
        <Field label="Describe it"><Input name="alt" required minLength={3} maxLength={200} placeholder={recap ? "Crowd singing along during the headline set" : "Couple's first dance under string lights"} /></Field>
        <Submit>Upload</Submit>
      </form>}
      <p className="mt-2 text-xs text-ink-3">Only upload photos you took or have permission to use. Photos of guests need their consent.</p>
    </div>
  );
}
