export type PublicSupabaseConfig = {
  supabaseUrl: string;
  supabasePublishableKey: string;
};

declare global {
  interface Window {
    __REELMAX_PUBLIC__?: PublicSupabaseConfig;
  }
}

// Public Supabase client values. The publishable key is meant to ship in the browser.
const DEFAULT_SUPABASE_URL = "https://hbmxmxebblnlayfwgmkd.supabase.co";
const DEFAULT_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_N7S-dIuJ18ivzntCvVveqQ__vyAkpJP";

const SUPABASE_HOST = /^[a-z0-9]+\.supabase\.co$/;
const JWT = /^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

function readEnv(name: string): string {
  if (typeof process === "undefined") return "";
  return process.env[name] ?? "";
}

function readViteEnv(name: "VITE_SUPABASE_URL" | "VITE_SUPABASE_PUBLISHABLE_KEY"): string {
  try {
    return import.meta.env[name] ?? "";
  } catch {
    return "";
  }
}

/**
 * Keep only an https://<ref>.supabase.co origin.
 * A pasted REST or Auth path, or a value such as "/", is rejected so the public default can be used.
 */
export function usableSupabaseUrl(value: string | undefined | null): string {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return "";
    if (!SUPABASE_HOST.test(parsed.hostname)) return "";
    return `https://${parsed.hostname}`;
  } catch {
    return "";
  }
}

export function usablePublishableKey(value: string | undefined | null): string {
  const trimmed = value?.trim() ?? "";
  if (trimmed.startsWith("sb_publishable_") || JWT.test(trimmed)) return trimmed;
  return "";
}

function firstUsable(
  values: Array<string | undefined | null>,
  usable: (value: string | undefined | null) => string,
): string {
  for (const value of values) {
    const next = usable(value);
    if (next) return next;
  }
  return "";
}

export function readPublicSupabaseConfig(): PublicSupabaseConfig {
  const fromWindow = typeof window !== "undefined" ? window.__REELMAX_PUBLIC__ : undefined;
  return {
    supabaseUrl: firstUsable(
      [
        readViteEnv("VITE_SUPABASE_URL"),
        fromWindow?.supabaseUrl,
        readEnv("VITE_SUPABASE_URL"),
        readEnv("SUPABASE_URL"),
        DEFAULT_SUPABASE_URL,
      ],
      usableSupabaseUrl,
    ),
    supabasePublishableKey: firstUsable(
      [
        readViteEnv("VITE_SUPABASE_PUBLISHABLE_KEY"),
        fromWindow?.supabasePublishableKey,
        readEnv("VITE_SUPABASE_PUBLISHABLE_KEY"),
        readEnv("SUPABASE_PUBLISHABLE_KEY"),
        DEFAULT_SUPABASE_PUBLISHABLE_KEY,
      ],
      usablePublishableKey,
    ),
  };
}

export function supabaseConfigured(): boolean {
  const config = readPublicSupabaseConfig();
  return Boolean(config.supabaseUrl && config.supabasePublishableKey);
}

export function publicSupabaseBootstrap(): string {
  const config = readPublicSupabaseConfig();
  return `window.__REELMAX_PUBLIC__=${JSON.stringify(config).replace(/</g, "\\u003c")}`;
}
