import { execFileSync } from "node:child_process";

/**
 * Minimal stand-in for pg.Client that runs each statement through the Supabase
 * Management API (POST /v1/projects/{ref}/database/query). Used by the seed when
 * the database host itself isn't reachable (e.g. from a sandbox). Parameters are
 * inlined as SQL literals; statements run one by one, so begin/commit are no-ops
 * and every write must be idempotent (the seed uses ON CONFLICT throughout).
 */
const lit = (v: unknown): string => {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "number" || typeof v === "bigint") return String(v);
  if (typeof v === "boolean") return v ? "true" : "false";
  if (v instanceof Date) return quote(v.toISOString());
  if (Array.isArray(v)) return quote(`{${v.map((x) => (x === null ? "NULL" : `"${String(x).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`)).join(",")}}`);
  if (typeof v === "object") return quote(JSON.stringify(v));
  return quote(String(v));
};
const quote = (s: string) => `'${s.replace(/'/g, "''")}'`;

export class ManagementApiClient {
  // Token: SUPABASE_MGMT_TOKEN, or none when a proxy injects the Authorization header.
  constructor(private ref: string, private token = process.env.SUPABASE_MGMT_TOKEN) {}
  async connect() {}
  async end() {}
  async query(sql: string, params: unknown[] = []) {
    const t = sql.trim().toLowerCase();
    if (t === "begin" || t === "commit" || t === "rollback") return { rows: [] as any[] };
    const text = sql.replace(/\$(\d+)/g, (_, n) => lit(params[Number(n) - 1]));
    // curl, not fetch: it honours HTTPS_PROXY, so a sandbox proxy can authenticate the call.
    const args = ["-s", "-w", "\\n%{http_code}", "-X", "POST", `https://api.supabase.com/v1/projects/${this.ref}/database/query`, "-H", "Content-Type: application/json", "--data-binary", "@-"];
    if (this.token) args.push("-H", `Authorization: Bearer ${this.token}`);
    const out = execFileSync("curl", args, { input: JSON.stringify({ query: text }), maxBuffer: 64 * 1024 * 1024 }).toString();
    const cut = out.lastIndexOf("\n");
    const status = Number(out.slice(cut + 1));
    const body = JSON.parse(out.slice(0, cut) || "null");
    if (status >= 300) throw new Error(`${status}: ${JSON.stringify(body).slice(0, 400)}\n${text.slice(0, 300)}`);
    return { rows: (Array.isArray(body) ? body : []) as any[] };
  }
}
