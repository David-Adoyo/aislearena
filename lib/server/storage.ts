import "server-only";
import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { one } from "./db";

/**
 * Image storage. With SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY set, bytes go to the
 * public "media" bucket in Supabase Storage (implemented, untested against a live
 * project). Otherwise they are kept in the database (private.media_blobs), which is
 * fine for previews and small catalogues.
 */

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const allowed = { "image/jpeg": "jpeg", "image/png": "png", "image/webp": "webp" } as const;
export type ImageType = keyof typeof allowed;

const supabase = () => {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? { url, key } : null;
};

/** Identify the format from the file's first bytes (never trust the browser's label). */
export function sniffImage(b: Buffer): ImageType | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.length > 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}

/**
 * Validate and re-encode: strips EXIF (including GPS location), applies orientation and
 * caps the long edge at 2400 px. Throws a user-facing message on bad input.
 */
export async function prepareImage(file: File) {
  if (file.size === 0) throw new Error("Choose a photo to upload.");
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("Photos can be up to 5 MB.");
  const input = Buffer.from(await file.arrayBuffer());
  const type = sniffImage(input);
  if (!type) throw new Error("Upload a JPEG, PNG or WebP photo.");
  const sharp = (await import("sharp")).default;
  try {
    const img = sharp(input, { limitInputPixels: 40_000_000 }).rotate().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true });
    const out = type === "image/png" ? await img.png().toBuffer({ resolveWithObject: true })
      : type === "image/webp" ? await img.webp({ quality: 86 }).toBuffer({ resolveWithObject: true })
      : await img.jpeg({ quality: 86, mozjpeg: true }).toBuffer({ resolveWithObject: true });
    if (out.data.length > MAX_UPLOAD_BYTES) throw new Error("That photo is too large after processing. Try a smaller one.");
    return { data: out.data, type, width: out.info.width, height: out.info.height };
  } catch (e) {
    if ((e as Error).message.startsWith("That photo")) throw e;
    throw new Error("We couldn't read that photo. Try another file.");
  }
}

/** Store bytes and return the storage path recorded on media_assets. */
export async function putImage(c: PoolClient, mediaId: string, data: Buffer, type: ImageType) {
  const sb = supabase();
  if (sb) {
    const path = `${mediaId}.${allowed[type]}`;
    const r = await fetch(`${sb.url}/storage/v1/object/media/${path}`, {
      method: "POST", headers: { Authorization: `Bearer ${sb.key}`, "Content-Type": type, "x-upsert": "false", "Cache-Control": "31536000" }, body: new Uint8Array(data),
    });
    if (!r.ok) throw new Error("Photo storage is unavailable. Try again shortly.");
    return path;
  }
  await c.query("insert into private.media_blobs (media_id, data) values ($1, $2)", [mediaId, data]);
  return `db:${mediaId}`;
}

export async function removeImage(storagePath: string) {
  const sb = supabase();
  if (sb && !storagePath.startsWith("db:")) {
    await fetch(`${sb.url}/storage/v1/object/media/${storagePath}`, { method: "DELETE", headers: { Authorization: `Bearer ${sb.key}` } }).catch(() => undefined);
  }
}

/** Resolve for serving: either inline bytes or a public Supabase URL. */
export async function readImage(c: PoolClient, row: { id: string; storage_path: string }) {
  if (row.storage_path.startsWith("db:")) {
    const b = await one<{ data: Buffer }>(c, "select data from private.media_blobs where media_id = $1", [row.id]);
    return b ? { bytes: b.data } : null;
  }
  const sb = supabase();
  return sb ? { url: `${sb.url}/storage/v1/object/public/media/${row.storage_path}` } : null;
}

export const newMediaId = () => randomUUID();
