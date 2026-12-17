import type { ReactNode } from "react";
import { requireStaff } from "@/lib/server/session";
import { adminNav } from "./nav";
import { Flash, PortalShell } from "./ui";

/** Staff-only shell: checks the role for this section and renders the admin navigation. */
export async function AdminPage({ path, title, roles, sp, children, subtitle }: { path: string; title: string; roles?: string[]; sp: Record<string, string | string[] | undefined>; children: (uid: string) => Promise<ReactNode> | ReactNode; subtitle?: ReactNode }) {
  const v = await requireStaff(path, roles);
  return (
    <PortalShell eyebrow={`Platform admin · ${v.staffRole?.replace(/_/g, " ")}`} title={title} subtitle={subtitle} nav={adminNav(path, v.staffRole)}>
      <Flash sp={sp} />
      {await children(v.id)}
    </PortalShell>
  );
}
