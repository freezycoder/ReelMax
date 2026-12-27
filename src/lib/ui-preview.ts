import type { User } from "@supabase/supabase-js";

/** Dev-only screenshot/preview switch. Never active in production builds. */
export function isUiPreview(): boolean {
  if (!import.meta.env.DEV) return false;
  if (typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).get("preview") === "1";
}

export const PREVIEW_USER = {
  id: "preview-user",
  email: "preview@reelmax.local",
  app_metadata: {},
  user_metadata: { display_name: "Preview" },
  aud: "authenticated",
  created_at: "2026-01-01T00:00:00.000Z",
} as User;
