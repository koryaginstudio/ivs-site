import { postgresConfigured } from "./postgres";
import { supabaseConfigured } from "./supabase";

export function contentConfigured() {
  return postgresConfigured() || supabaseConfigured();
}

export function filesOnDisk() {
  return postgresConfigured();
}
