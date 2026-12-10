import type { PolicyInspection } from "./policy-types";
import type { EvidenceFile, SavedInspection, Subscription, SubscriptionInput } from "./workspace-types";
import { getSupabaseClient } from "./supabase/client";
import { evidenceFileFields, subscriptionFields } from "./supabase/validation";

const BUCKET = "unloop-evidence";

function client() {
  const db = getSupabaseClient();
  if (!db) throw new Error("Connect this workspace to a Supabase project first.");
  return db;
}

function check(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export async function listSubscriptions(userId: string): Promise<Subscription[]> {
  const { data, error } = await client().from("subscriptions").select("*").eq("owner_id", userId)
    .order("created_at", { ascending: false });
  check(error);
  return data ?? [];
}

export async function saveSubscription(userId: string, input: SubscriptionInput): Promise<Subscription> {
  const fields = subscriptionFields(input);
  const rows = client().from("subscriptions");
  const query = input.id
    ? rows.update(fields).eq("owner_id", userId).eq("id", input.id)
    : rows.insert({ ...fields, owner_id: userId });
  const { data, error } = await query.select("*").single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteSubscription(userId: string, id: string): Promise<void> {
  const { error } = await client().from("subscriptions").delete().eq("owner_id", userId).eq("id", id);
  check(error);
}

export async function listSavedInspections(userId: string): Promise<SavedInspection[]> {
  const { data, error } = await client().from("saved_inspections").select("*").eq("owner_id", userId)
    .order("created_at", { ascending: false });
  check(error);
  return data ?? [];
}

export async function saveInspection(userId: string, inspection: PolicyInspection): Promise<SavedInspection> {
  const { data, error } = await client().from("saved_inspections").insert({ owner_id: userId, inspection })
    .select("*").single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteInspection(userId: string, id: string): Promise<void> {
  const { error } = await client().from("saved_inspections").delete().eq("owner_id", userId).eq("id", id);
  check(error);
}

export async function listEvidenceFiles(userId: string): Promise<EvidenceFile[]> {
  // The view includes only rows backed by an uploaded object. An interrupted upload is never a completed file.
  const { data, error } = await client().from("uploaded_evidence_files").select("*").eq("owner_id", userId)
    .order("created_at", { ascending: false });
  check(error);
  return data ?? [];
}

export async function uploadEvidenceFile(userId: string, file: File): Promise<EvidenceFile> {
  const { name, extension, mime_type, size_bytes } = evidenceFileFields(file);
  const db = client();
  const id = crypto.randomUUID();
  const storage_path = `${userId}/${id}.${extension}`;
  const { data: record, error } = await db.from("evidence_files").insert({
    id, owner_id: userId, name, storage_path, mime_type, size_bytes,
  }).select("*").single();
  if (error) throw new Error(error.message);

  const upload = await db.storage.from(BUCKET).upload(storage_path, file, { contentType: mime_type, upsert: false });
  if (!upload.error) return record;

  // A disconnected response can hide a successful upload. Retain its metadata in that case.
  const verify = await db.from("uploaded_evidence_files").select("*").eq("owner_id", userId).eq("id", id).maybeSingle();
  if (verify.data) return verify.data;
  if (verify.error) throw new Error("The upload could not be verified. Refresh Files before trying again.");
  const cleanup = await db.from("evidence_files").delete().eq("id", id).eq("owner_id", userId);
  if (cleanup.error) throw new Error(`Upload failed: ${upload.error.message}. The incomplete upload record could not be cleared.`);
  throw new Error(upload.error.message);
}

export async function getEvidenceFileUrl(file: EvidenceFile, download = false): Promise<string> {
  const { data, error } = await client().storage.from(BUCKET).createSignedUrl(file.storage_path, 60);
  if (error) throw new Error(error.message);
  if (!download) return data.signedUrl;
  // Add the filename after signing so Unicode and ampersands are encoded exactly once.
  const url = new URL(data.signedUrl);
  url.searchParams.set("download", file.name);
  return url.href;
}

export async function deleteEvidenceFile(userId: string, file: EvidenceFile): Promise<void> {
  if (file.owner_id !== userId) throw new Error("This file belongs to another workspace.");
  const db = client();
  const { error } = await db.storage.from(BUCKET).remove([file.storage_path]);
  check(error);
  // Keep metadata until Storage confirms removal. The view hides deleted objects even if cleanup needs a retry.
  const cleanup = await db.from("evidence_files").delete().eq("id", file.id).eq("owner_id", userId);
  if (cleanup.error) throw new Error("The file was removed, but its metadata could not be cleared. Retry removal.");
}
