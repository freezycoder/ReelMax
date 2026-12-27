import type { Recommendation } from "@/lib/moods";

const KEY = "reelmax:programme";

export function storeProgramme(results: Recommendation[]) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(results));
  } catch {
    /* ignore quota / private mode */
  }
}

export function readProgramme(): Recommendation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Recommendation[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function readProgrammeFilm(id: number): Recommendation | null {
  return readProgramme().find((movie) => movie.id === id) ?? null;
}
