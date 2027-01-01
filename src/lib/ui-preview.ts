import type { User } from "@supabase/supabase-js";

/** Screenshot/preview switch. Off in real production; verification builds set VITE_ALLOW_UI_PREVIEW=1. */
export function isUiPreview(): boolean {
  if (typeof window === "undefined") return false;
  if (new URLSearchParams(window.location.search).get("preview") !== "1") return false;
  if (import.meta.env.DEV) return true;
  return import.meta.env["VITE_ALLOW_UI_PREVIEW"] === "1";
}

export const PREVIEW_USER = {
  id: "preview-user",
  email: "preview@reelmax.local",
  app_metadata: {},
  user_metadata: { display_name: "Preview" },
  aud: "authenticated",
  created_at: "2026-01-01T00:00:00.000Z",
} as User;
