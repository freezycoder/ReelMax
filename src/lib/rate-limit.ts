import { getRequest } from "@tanstack/react-start/server";

const hits = new Map<string, number[]>();

function clientKey(): string {
  try {
    const request = getRequest();
    const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    return forwarded || request.headers.get("x-real-ip") || "unknown";
  } catch {
    return "unknown";
  }
}

function allow(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((stamp) => now - stamp < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) {
    for (const [stored, stamps] of hits) {
      if (stamps.every((stamp) => now - stamp >= windowMs)) hits.delete(stored);
    }
  }
  return true;
}

/** Caps paid catalogue calls. Normal browsing stays under these limits. */
export function allowCatalogueRequest(
  bucket: string,
  perClient: number,
  globalLimit: number,
): boolean {
  const windowMs = 60_000;
  return (
    allow(`${bucket}:global`, globalLimit, windowMs) &&
    allow(`${bucket}:${clientKey()}`, perClient, windowMs)
  );
}
