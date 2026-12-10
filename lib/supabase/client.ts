import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
let client: SupabaseClient<Database> | undefined;

export function hasSupabaseConfig(): boolean {
  return Boolean(url && publishableKey);
}

/** Private workspace data is loaded by the browser using the signed-in user's JWT. */
export function getSupabaseClient() {
  if (typeof window === "undefined" || !url || !publishableKey) return null;
  client ??= createClient<Database>(url, publishableKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  return client;
}
