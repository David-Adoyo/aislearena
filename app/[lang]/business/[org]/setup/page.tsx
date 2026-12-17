import Link from "next/link";
import { payoutAccountAction, saveVendorProfileAction, verificationAction } from "@/lib/actions/business";
import { orgListings, photosFor, vendorSetupState } from "@/lib/server/organisations";
import { loadOrg } from "@/lib/server/portal";
import { businessNav } from "@/components/app/nav";
import { Card, Field, Flash, Input, PortalShell, Select, Textarea } from "@/components/app/ui";
import { Submit } from "@/components/app/client";
import { ListingForm } from "@/components/app/listing-form";
import { PhotoManager } from "@/components/app/photo-manager";
import { ButtonLink } from "@/components/ui";
import { policyDescriptions } from "@/modules/refunds/calculator";
import { cn } from "@/lib/cn";

export const metadata = { title: "Set up your business" };

const steps = ["Your profile", "First listing", "Photos", "Payout details", "Verification"] as const;

export default async function VendorSetup({ params, searchParams }: PageProps<"/[lang]/business/[org]/setup">) {
  const { org: slug } = await params;
  const { v, org } = await loadOrg(slug, "vendor", `/business/${slug}/setup`);
  const sp = await searchParams;
  const s = (await vendorSetupState(v.id, org.id))!;
  const done = [s.about.length >= 40, s.listings > 0, s.photos > 0, s.payout, s.verification_cases > 0];
  const firstOpen = done.findIndex((d) => !d);
  const requested = Number(sp.step);
  const step = Number.isInteger(requested) && requested >= 1 && requested <= steps.length ? requested - 1 : firstOpen === -1 ? steps.length - 1 : firstOpen;
  const base = `/business/${org.slug}/setup`;
  const next = `${base}?step=${Math.min(step + 2, steps.length)}`;
  const listing = s.first_listing ? (await orgListings(v.id, org.id)).find((l) => l.id === s.first_listing) : undefined;
  const photos = listing ? await photosFor(v.id, { listingId: listing.id }) : [];
  const complete = done.every(Boolean);

  return (
    <PortalShell eyebrow={org.name} title="Set up your business" nav={businessNav(org.slug, base)} subtitle="Five short steps. You can leave and come back — we save as you go.">
      <Flash sp={sp} />
      <ol className="mb-8 grid gap-2 sm:grid-cols-5" aria-label="Setup progress">
        {steps.map((label, i) => (
          <li key={label}>
            <Link href={`${base}?step=${i + 1}`} aria-current={i === step ? "step" : undefined}
              className={cn("flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold", i === step ? "border-navy bg-navy text-white" : "border-sand bg-white text-navy hover:border-navy")}>
              <span aria-hidden className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs", done[i] ? "bg-success text-white" : i === step ? "bg-apricot text-navy" : "bg-champagne")}>{done[i] ? "✓" : i + 1}</span>
              {label}<span className="sr-only">{done[i] ? " (done)" : ""}</span>
            </Link>
          </li>
        ))}
      </ol>

      {complete && (
        <div className="mb-6 rounded-2xl bg-success/10 p-5 text-navy">
          <p className="font-extrabold">You're set up.</p>
          <p className="mt-1 text-sm">{s.live > 0 ? "Your listing is live — customers can find you and send enquiries." : "Set your listing to Live when you're ready for enquiries."} Verification usually takes 2 working days.</p>
          <div className="mt-3 flex flex-wrap gap-2"><ButtonLink href={`/business/${org.slug}`} size="sm">Go to your dashboard</ButtonLink><ButtonLink href={`/vendors/${org.slug}`} variant="secondary" size="sm">View public profile</ButtonLink></div>
        </div>
      )}

      {step === 0 && (
        <Card title="1. Your profile">
          <form action={saveVendorProfileAction} className="grid gap-4 sm:grid-cols-2">
            <input type="hidden" name="org" value={org.slug} /><input type="hidden" name="next" value={next} />
            <Field label="About your business" className="sm:col-span-2" hint="What you do, your style, the events you love, how long you've been doing it."><Textarea name="about" required minLength={40} maxLength={4000} rows={5} defaultValue={s.about} /></Field>
            <Field label="Cancellation policy"><Select name="policy" defaultValue={s.policy}>{Object.entries(policyDescriptions).map(([k, d]) => <option key={k} value={k}>{k[0]!.toUpperCase() + k.slice(1)} — {d}</option>)}</Select></Field>
            <Field label="Deposit to confirm (%)"><Input type="number" name="deposit" min={0} max={100} defaultValue={s.deposit_pct} /></Field>
            <Field label="Usual reply time (hours)"><Input type="number" name="response" min={1} max={168} defaultValue={s.response_time_hours ?? undefined} placeholder="4" /></Field>
            <Field label="Languages you work in" hint="Codes, e.g. en, sw, fr"><Input name="languages" defaultValue={s.languages.join(", ")} maxLength={60} /></Field>
            <div className="sm:col-span-2"><Submit>Save and continue</Submit></div>
          </form>
        </Card>
      )}

      {step === 1 && (
        <Card title={listing ? "2. Your first listing" : "2. Create your first listing"}>
          <p className="mb-4 text-sm text-ink-2">A listing is a service customers can find and enquire about. Keep it as Draft until you've added photos, then set it to Live.</p>
          <ListingForm org={org} l={listing} next={next} />
        </Card>
      )}

      {step === 2 && (
        <Card title="3. Photos of your work">
          {listing ? <PhotoManager org={org.slug} portal="vendor" listingId={listing.id} photos={photos} /> : <p className="text-ink-2">Create your listing first. <Link href={`${base}?step=2`} className="font-bold underline">Go to step 2</Link></p>}
          {listing && photos.length > 0 && <div className="mt-4"><ButtonLink href={`${base}?step=4`} size="sm">Continue</ButtonLink></div>}
        </Card>
      )}

      {step === 3 && (
        <Card title="4. Where should we pay you?">
          {s.payout ? <p className="text-ink-2">Payout details are saved. You can change them any time under Earnings (changes pause payouts for 48 hours for your security). <Link href={`${base}?step=5`} className="font-bold underline">Continue</Link></p> : (
            <form action={payoutAccountAction} className="grid gap-4 sm:grid-cols-2">
              <input type="hidden" name="org" value={org.slug} /><input type="hidden" name="portal" value="vendor" /><input type="hidden" name="next" value={next} />
              <Field label="Method"><Select name="method" defaultValue="mpesa"><option value="mpesa">M-Pesa</option><option value="bank">Bank transfer</option></Select></Field>
              <Field label="Account name"><Input name="name" required maxLength={120} /></Field>
              <Field label="Phone or account number"><Input name="number" required inputMode="numeric" maxLength={40} /></Field>
              <Field label="Bank (if bank transfer)"><Input name="bank" maxLength={80} /></Field>
              <div className="sm:col-span-2"><Submit>Save and continue</Submit></div>
            </form>
          )}
        </Card>
      )}

      {step === 4 && (
        <Card title="5. Get verified">
          {s.verification_cases > 0 ? <p className="text-ink-2">Verification submitted. We'll email you when it's reviewed — usually within 2 working days.</p> : (
            <form action={verificationAction} className="grid gap-4">
              <input type="hidden" name="org" value={org.slug} /><input type="hidden" name="portal" value="vendor" /><input type="hidden" name="next" value={base} />
              <p className="text-sm text-ink-2">Verified businesses rank higher and can receive payouts. We check documents manually and never show them publicly.</p>
              <Field label="What are you verifying?"><Select name="level"><option value="identity">Identity (owner's ID)</option><option value="business">Business registration</option><option value="professional">Professional licence / membership</option></Select></Field>
              <Field label="Details" hint="e.g. registration number, ID type and last 4 digits. Our team will request uploads securely by email."><Textarea name="notes" required minLength={10} maxLength={2000} rows={3} /></Field>
              <Submit>Submit for verification</Submit>
            </form>
          )}
        </Card>
      )}
    </PortalShell>
  );
}
