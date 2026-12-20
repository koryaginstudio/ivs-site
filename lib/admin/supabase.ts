import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const supabaseUrl = () => process.env.IVS_SUPABASE_URL?.trim() || "";
export const supabaseKey = () => process.env.IVS_SUPABASE_SECRET_KEY?.trim() || "";
export const supabaseConfigured = () => Boolean(supabaseUrl() && supabaseKey());

export function supabaseAdmin(): SupabaseClient {
  if (!supabaseConfigured()) throw new Error("Supabase не подключён");
  return createClient(supabaseUrl(), supabaseKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => fetch(input, { ...init, cache: "no-store", signal: AbortSignal.timeout(15000) }),
    },
  });
}
