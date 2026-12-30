/** "Ticket Yangu" (the tickets link in the header and footer) is shown with "Yangu" in italics. */
export const TICKETS_NAV_LABEL = "Ticket Yangu";

export function NavLabel({ label }: { label: string }) {
  if (label !== TICKETS_NAV_LABEL) return <>{label}</>;
  return <>Ticket <em className="italic">Yangu</em></>;
}
