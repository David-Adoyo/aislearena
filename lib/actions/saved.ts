"use server";

import { revalidatePath } from "next/cache";
import { currentUserId } from "@/lib/server/session";
import { isSaved, isSavedKind, toggleSaved } from "@/lib/server/saved";

export type SaveState = { signedIn: boolean; saved: boolean };

export async function savedStateAction(kind: string, slug: string): Promise<SaveState> {
  const uid = await currentUserId();
  if (!uid || !isSavedKind(kind)) return { signedIn: !!uid, saved: false };
  return { signedIn: true, saved: await isSaved(uid, kind, slug) };
}

export async function toggleSavedAction(kind: string, slug: string): Promise<SaveState> {
  const uid = await currentUserId();
  if (!uid || !isSavedKind(kind)) return { signedIn: !!uid, saved: false };
  const saved = await toggleSaved(uid, kind, slug);
  revalidatePath("/[lang]/account/saved", "page");
  return { signedIn: true, saved };
}
