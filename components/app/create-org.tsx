import { createOrgAction } from "@/lib/actions/business";
import { categories } from "@/config/categories";
import { cities, countries } from "@/config/markets";
import { Card, Field, Input, Select } from "./ui";
import { Submit } from "./client";

export function CreateOrgForm({ capability }: { capability: "vendor" | "organiser" }) {
  return (
    <Card title={capability === "vendor" ? "Create your business profile" : "Create your organiser profile"}>
      <form action={createOrgAction} className="grid gap-4 sm:grid-cols-2">
        <input type="hidden" name="capability" value={capability} />
        <Field label={capability === "vendor" ? "Business name" : "Organiser or brand name"} className="sm:col-span-2"><Input name="name" required minLength={2} maxLength={120} /></Field>
        <Field label="Web address" hint="aislearena.co.ke/providers/your-service/your-name — letters, numbers and dashes"><Input name="slug" pattern="[a-z0-9-]{3,60}" maxLength={60} placeholder="your-business" /></Field>
        {capability === "vendor" && (
          <Field label="Main service"><Select name="category" defaultValue="wedding-photographers">{categories.map((c) => <option key={c.slug} value={c.slug}>{c.name.en}</option>)}</Select></Field>
        )}
        <Field label="Country"><Select name="country" defaultValue="KE">{countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</Select></Field>
        <Field label="Home city"><Select name="city" defaultValue="nairobi">{cities.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</Select></Field>
        <Field label="Currency you charge in"><Select name="currency" defaultValue="KES">{[...new Set(countries.map((c) => c.currency))].sort().map((c) => <option key={c}>{c}</option>)}</Select></Field>
        <div className="sm:col-span-2"><Submit>Create</Submit></div>
      </form>
    </Card>
  );
}
