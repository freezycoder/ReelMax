import { supabase } from "@/integrations/supabase/client";

export type LetterboxdEntry = {
  title: string;
  year: string | null;
  /** Letterboxd 0.5–5 rating, if the export has one */
  rating: number | null;
  watchedDate: string | null;
};

/** Minimal RFC4180 CSV parser — handles quoted fields, commas and newlines inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  const clean = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i];
    if (quoted) {
      if (c === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
      continue;
    }
    if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((v) => v.trim() !== ""));
}

/** Normalises a header cell: lowercase, strip punctuation/spaces. */
function norm(h: string) {
  return h
    .trim()
    .toLowerCase()
    .replace(/[\s_\-.]+/g, " ")
    .replace(/[^a-z0-9 ]/g, "")
    .trim();
}

/** Candidate header names per field, in priority order (exact match first, then contains). */
const FIELD_ALIASES = {
  title: ["name", "title", "film", "film name", "film title", "movie", "movie name", "movie title"],
  year: ["year", "release year", "film year", "released", "release date"],
  rating: [
    "rating",
    "your rating",
    "my rating",
    "rating10",
    "rating 10",
    "stars",
    "score",
    "user rating",
  ],
  date: ["watched date", "date watched", "date", "diary date", "logged date", "watched"],
} as const;

export type ColumnMap = {
  title: number;
  year: number;
  rating: number;
  date: number;
  headers: string[];
};

/** Auto-detects which column holds which field, tolerating renamed/reordered headers. */
export function detectColumns(header: string[]): ColumnMap {
  const cells = header.map(norm);
  const used = new Set<number>();

  const pick = (aliases: readonly string[]) => {
    for (const a of aliases) {
      const i = cells.findIndex((c, idx) => !used.has(idx) && c === a);
      if (i !== -1) {
        used.add(i);
        return i;
      }
    }
    for (const a of aliases) {
      const i = cells.findIndex(
        (c, idx) => !used.has(idx) && c.length > 0 && (c.includes(a) || a.includes(c)),
      );
      if (i !== -1) {
        used.add(i);
        return i;
      }
    }
    return -1;
  };

  // Order matters: claim the most specific fields before the generic ones.
  const title = pick(FIELD_ALIASES.title);
  const rating = pick(FIELD_ALIASES.rating);
  const year = pick(FIELD_ALIASES.year);
  const date = pick(FIELD_ALIASES.date);
  return { title, year, rating, date, headers: header.map((h) => h.trim()) };
}

/** Falls back to sniffing values when no usable header row exists. */
function detectByValues(rows: string[][]): ColumnMap | null {
  const sample = rows.slice(0, 20);
  if (!sample.length) return null;
  const cols = Math.max(...sample.map((r) => r.length));
  let title = -1;
  let year = -1;
  let rating = -1;
  let date = -1;
  for (let c = 0; c < cols; c++) {
    const vals = sample.map((r) => (r[c] ?? "").trim()).filter(Boolean);
    if (!vals.length) continue;
    const all = (re: RegExp) => vals.every((v) => re.test(v));
    if (year === -1 && all(/^(18|19|20)\d{2}$/)) year = c;
    else if (date === -1 && all(/^\d{4}-\d{2}-\d{2}/)) date = c;
    else if (rating === -1 && all(/^([0-5](\.5)?|10|[0-9](\.\d)?)$/)) rating = c;
    else if (title === -1 && vals.some((v) => /[a-z]/i.test(v))) title = c;
  }
  if (title === -1) return null;
  return { title, year, rating, date, headers: [] };
}

/**
 * Accepts any Letterboxd export sheet that has a film-name column, whatever it's
 * called: watched.csv, ratings.csv, diary.csv, reviews.csv, or a renamed export.
 */
export function parseLetterboxdCsv(text: string): LetterboxdEntry[] {
  return parseLetterboxdCsvDetailed(text).entries;
}

export function parseLetterboxdCsvDetailed(text: string): {
  entries: LetterboxdEntry[];
  columns: ColumnMap | null;
} {
  const rows = parseCsv(text);
  if (!rows.length) return { entries: [], columns: null };

  let map = detectColumns(rows[0]!);
  let body = rows.slice(1);
  if (map.title === -1) {
    // No recognisable header — treat every row as data and sniff the shape.
    const sniffed = detectByValues(rows);
    if (!sniffed) return { entries: [], columns: null };
    map = sniffed;
    body = rows;
  }

  const { title: iName, year: iYear, rating: iRating, date: iDate } = map;

  const seen = new Set<string>();
  const out: LetterboxdEntry[] = [];
  for (const r of body) {
    const title = (r[iName] ?? "").trim();
    if (!title) continue;
    const yearCell = iYear >= 0 ? (r[iYear] ?? "").trim() : "";
    const year = (yearCell.match(/(18|19|20)\d{2}/)?.[0] ?? "").trim();
    const key = `${title.toLowerCase()}|${year}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const rawCell = iRating >= 0 ? (r[iRating] ?? "").trim() : "";
    // Supports numeric ratings and star glyphs ("★★★½").
    const starGlyphs = (rawCell.match(/★/g)?.length ?? 0) + (rawCell.includes("½") ? 0.5 : 0);
    let rawRating = starGlyphs > 0 ? starGlyphs : Number(rawCell.replace(",", "."));
    // 10-point scales get halved onto Letterboxd's 0.5–5 range.
    if (Number.isFinite(rawRating) && rawRating > 5) rawRating = rawRating / 2;
    out.push({
      title,
      year: year || null,
      rating: Number.isFinite(rawRating) && rawRating > 0 ? rawRating : null,
      watchedDate: iDate >= 0 ? (r[iDate] ?? "").trim() || null : null,
    });
  }
  return { entries: out, columns: map };
}

/** Letterboxd is half-star 0.5–5; our stars are whole 1–5. */
export function toStars(rating: number | null): number | null {
  if (rating == null) return null;
  return Math.min(5, Math.max(1, Math.round(rating)));
}

export type MatchedFilm = {
  movie_id: number;
  title: string;
  year: string | null;
  poster: string | null;
  genre_ids: number[];
  rating: number | null;
  source: string;
};

export async function saveImportedFilms(userId: string, films: MatchedFilm[]) {
  const chunkSize = 200;
  let saved = 0;
  for (let i = 0; i < films.length; i += chunkSize) {
    const chunk = films.slice(i, i + chunkSize).map((f) => ({
      user_id: userId,
      movie_id: f.movie_id,
      title: f.title,
      year: f.year,
      poster: f.poster,
      genre_ids: f.genre_ids,
      rating: f.rating,
      watched: true,
      source: "letterboxd",
      updated_at: new Date().toISOString(),
    }));
    const { error } = await supabase
      .from("ratings")
      .upsert(chunk, { onConflict: "user_id,movie_id" });
    if (error) throw error;
    saved += chunk.length;
  }
  return saved;
}

export async function clearImported() {
  const { error } = await supabase.from("ratings").delete().eq("source", "letterboxd");
  if (error) throw error;
}
