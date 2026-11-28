import { getSupabase } from "@/lib/supabase/client";
import type { SettingsInput } from "@/lib/schemas";
import type { Settings } from "@/lib/types";

export async function getSettings(): Promise<Settings | null> {
  const { data, error } = await getSupabase()
    .from("settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (error) throw error;
  return (data as Settings | null) ?? null;
}

export async function updateSettings(input: SettingsInput): Promise<Settings> {
  const { data, error } = await getSupabase()
    .from("settings")
    .update(input)
    .eq("id", 1)
    .select("*")
    .single();

  if (error) throw error;
  return data as Settings;
}
