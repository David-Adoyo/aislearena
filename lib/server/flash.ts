import "server-only";
import { redirect } from "next/navigation";

/** Post/redirect/get feedback: actions redirect back with ?ok= or ?error= (works without JavaScript). */
export function back(path: string, kind: "ok" | "error", message: string): never {
  const sep = path.includes("?") ? "&" : "?";
  redirect(`${path}${sep}${kind}=${encodeURIComponent(message.slice(0, 300))}`);
}

export const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
export const num = (f: FormData, k: string) => {
  const v = str(f, k);
  return v === "" ? null : Number(v);
};
/** Major-unit input (e.g. "2,500.50") → integer minor units. */
export const minor = (f: FormData, k: string, exp = 2) => {
  const v = str(f, k).replace(/[,\s]/g, "");
  if (v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n * 10 ** exp) : NaN;
};
