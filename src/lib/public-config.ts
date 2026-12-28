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

function readEnv(name: string): string {
  if (typeof process === "undefined") return "";
  return process.env[name] ?? "";
}

export function readPublicSupabaseConfig(): PublicSupabaseConfig {
  const fromWindow = typeof window !== "undefined" ? window.__REELMAX_PUBLIC__ : undefined;
  return {
    supabaseUrl:
      import.meta.env["VITE_SUPABASE_URL"] ||
      fromWindow?.supabaseUrl ||
      readEnv("VITE_SUPABASE_URL") ||
      readEnv("SUPABASE_URL") ||
      DEFAULT_SUPABASE_URL,
    supabasePublishableKey:
      import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ||
      fromWindow?.supabasePublishableKey ||
      readEnv("VITE_SUPABASE_PUBLISHABLE_KEY") ||
      readEnv("SUPABASE_PUBLISHABLE_KEY") ||
      DEFAULT_SUPABASE_PUBLISHABLE_KEY,
  };
}

export function supabaseConfigured(): boolean {
  const config = readPublicSupabaseConfig();
  return Boolean(config.supabaseUrl && config.supabasePublishableKey);
}

export function publicSupabaseBootstrap(): string {
  const fromWindow = typeof window !== "undefined" ? window.__REELMAX_PUBLIC__ : undefined;
  const config = fromWindow ?? {
    supabaseUrl: readEnv("VITE_SUPABASE_URL") || readEnv("SUPABASE_URL") || DEFAULT_SUPABASE_URL,
    supabasePublishableKey:
      readEnv("VITE_SUPABASE_PUBLISHABLE_KEY") ||
      readEnv("SUPABASE_PUBLISHABLE_KEY") ||
      DEFAULT_SUPABASE_PUBLISHABLE_KEY,
  };
  return `window.__REELMAX_PUBLIC__=${JSON.stringify(config).replace(/</g, "\\u003c")}`;
}
