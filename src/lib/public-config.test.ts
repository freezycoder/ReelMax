import { describe, expect, test } from "bun:test";

import { readPublicSupabaseConfig, usablePublishableKey, usableSupabaseUrl } from "./public-config";

function restore(name: string, value: string | undefined) {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

describe("usableSupabaseUrl", () => {
  test("rejects a slash and other non-URLs", () => {
    expect(usableSupabaseUrl("/")).toBe("");
    expect(usableSupabaseUrl("not a url")).toBe("");
    expect(usableSupabaseUrl("")).toBe("");
  });

  test("keeps an https project URL", () => {
    expect(usableSupabaseUrl("https://hbmxmxebblnlayfwgmkd.supabase.co/")).toBe(
      "https://hbmxmxebblnlayfwgmkd.supabase.co",
    );
  });
});

describe("usablePublishableKey", () => {
  test("rejects a value that is not a publishable key", () => {
    expect(usablePublishableKey("/")).toBe("");
    expect(usablePublishableKey("secret")).toBe("");
  });
});

describe("readPublicSupabaseConfig", () => {
  test("falls back to the public project when the host URL is invalid", () => {
    const originalUrl = process.env["SUPABASE_URL"];
    const originalKey = process.env["SUPABASE_PUBLISHABLE_KEY"];
    const originalViteUrl = process.env["VITE_SUPABASE_URL"];
    const originalViteKey = process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
    process.env["VITE_SUPABASE_URL"] = "";
    process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] = "";
    process.env["SUPABASE_URL"] = "/";
    process.env["SUPABASE_PUBLISHABLE_KEY"] = "/";

    try {
      const config = readPublicSupabaseConfig();
      expect(config.supabaseUrl).toBe("https://hbmxmxebblnlayfwgmkd.supabase.co");
      expect(config.supabasePublishableKey.startsWith("sb_publishable_")).toBe(true);
    } finally {
      restore("SUPABASE_URL", originalUrl);
      restore("SUPABASE_PUBLISHABLE_KEY", originalKey);
      restore("VITE_SUPABASE_URL", originalViteUrl);
      restore("VITE_SUPABASE_PUBLISHABLE_KEY", originalViteKey);
    }
  });
});
