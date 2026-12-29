import { describe, expect, test } from "bun:test";

import { readPublicSupabaseConfig, usablePublishableKey, usableSupabaseUrl } from "./public-config";

describe("usableSupabaseUrl", () => {
  test("rejects a slash and other values that are not a Supabase origin", () => {
    expect(usableSupabaseUrl("/")).toBe("");
    expect(usableSupabaseUrl("not a url")).toBe("");
    expect(usableSupabaseUrl("http://hbmxmxebblnlayfwgmkd.supabase.co")).toBe("");
    expect(usableSupabaseUrl("https://example.com")).toBe("");
  });

  test("trims a pasted project URL and strips a REST or Auth path", () => {
    expect(usableSupabaseUrl("  https://hbmxmxebblnlayfwgmkd.supabase.co/rest/v1/  ")).toBe(
      "https://hbmxmxebblnlayfwgmkd.supabase.co",
    );
    expect(usableSupabaseUrl("https://hbmxmxebblnlayfwgmkd.supabase.co/auth/v1")).toBe(
      "https://hbmxmxebblnlayfwgmkd.supabase.co",
    );
  });
});

describe("usablePublishableKey", () => {
  test("accepts a publishable key or a JWT and rejects anything else", () => {
    expect(usablePublishableKey("sb_publishable_example")).toBe("sb_publishable_example");
    expect(usablePublishableKey("eyJhbGciOiJIUzI1NiJ9.e30.sig")).toBe(
      "eyJhbGciOiJIUzI1NiJ9.e30.sig",
    );
    expect(usablePublishableKey("/")).toBe("");
    expect(usablePublishableKey("sb_secret_example")).toBe("");
  });
});

describe("readPublicSupabaseConfig", () => {
  test("falls back to the public project when the host values are unusable", () => {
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
      expect(config.supabasePublishableKey).toBe("sb_publishable_N7S-dIuJ18ivzntCvVveqQ__vyAkpJP");
    } finally {
      restore("SUPABASE_URL", originalUrl);
      restore("SUPABASE_PUBLISHABLE_KEY", originalKey);
      restore("VITE_SUPABASE_URL", originalViteUrl);
      restore("VITE_SUPABASE_PUBLISHABLE_KEY", originalViteKey);
    }
  });
});

function restore(name: string, value: string | undefined) {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}
