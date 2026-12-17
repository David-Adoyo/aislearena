/**
 * Offline check-in conflict resolution (masterplan D3, Stage 8b): the earliest scan by
 * device timestamp wins (ties broken by device sequence, then device id); later scans
 * of the same ticket are flagged for review.
 */

export type OfflineScan = { ticketId: string; deviceId: string; deviceTime: string; deviceSeq: number; gateId?: string | null };

export function resolveOfflineScans(scans: OfflineScan[], alreadyCheckedIn: Set<string>) {
  const sorted = [...scans].sort(
    (a, b) => a.deviceTime.localeCompare(b.deviceTime) || a.deviceSeq - b.deviceSeq || a.deviceId.localeCompare(b.deviceId),
  );
  const winners: OfflineScan[] = [];
  const conflicts: (OfflineScan & { reason: "duplicate_offline" | "already_checked_in_online" })[] = [];
  const taken = new Set<string>();
  for (const s of sorted) {
    if (alreadyCheckedIn.has(s.ticketId)) conflicts.push({ ...s, reason: "already_checked_in_online" });
    else if (taken.has(s.ticketId)) conflicts.push({ ...s, reason: "duplicate_offline" });
    else {
      taken.add(s.ticketId);
      winners.push(s);
    }
  }
  return { winners, conflicts };
}
