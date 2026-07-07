import type { SupabaseClient } from "@supabase/supabase-js";

export interface FeatureFlag {
  key: string;
  label: string;
  description: string;
  enabled: boolean;
  built: boolean;
  updated_at: string;
}

export type FlagMap = Record<string, boolean>;

export async function getFlags(
  supabase: SupabaseClient
): Promise<{ list: FeatureFlag[]; map: FlagMap }> {
  const { data } = await supabase
    .from("feature_flags")
    .select("*")
    .order("built", { ascending: false })
    .order("label");
  const list = (data as FeatureFlag[]) ?? [];
  const map: FlagMap = {};
  for (const f of list) map[f.key] = f.enabled && f.built;
  return { list, map };
}
