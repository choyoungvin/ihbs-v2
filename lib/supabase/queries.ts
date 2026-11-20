import { fallbackSettings } from "@/data/fallback";
import type { PublicSettings } from "@/types/database";

export async function getPublicSettings(): Promise<PublicSettings> {
  return fallbackSettings;
}
