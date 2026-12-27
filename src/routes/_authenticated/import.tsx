import { useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { FileUp, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/SiteHeader";
import { EmptyState, ErrorState } from "@/components/EmptyState";
import { useAuth } from "@/hooks/useAuth";
import { matchLetterboxdFilms } from "@/lib/letterboxd.functions";
import {
  clearImported,
  parseLetterboxdCsvDetailed,
  saveImportedFilms,
  toStars,
  type ColumnMap,
  type LetterboxdEntry,
  type MatchedFilm,
} from "@/lib/letterboxd";
import { buildTaste, fetchRatings } from "@/lib/ratings";
import { GENRES } from "@/lib/moods";
import { isUiPreview } from "@/lib/ui-preview";

export const Route = createFileRoute("/_authenticated/import")({
  head: () => ({
    meta: [
      { title: "Import your Letterboxd history — Reelmax" },
      {
        name: "description",
        content:
          "Upload your Letterboxd CSV export so Reelmax learns your taste and never recommends a film you've already watched.",
      },
      { property: "og:title", content: "Import your Letterboxd history — Reelmax" },
      {
        property: "og:description",
        content: "Turn your Letterboxd diary into smarter, mood-aware film recommendations.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ImportPage,
});

const BATCH = 40;

function ImportPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const matchFilms = useServerFn(matchLetterboxdFilms);

  const [entries, setEntries] = useState<LetterboxdEntry[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [unmatched, setUnmatched] = useState<{ title: string; year: string | null }[]>([]);
  const [columns, setColumns] = useState<ColumnMap | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);

  const ratingsQuery = useQuery({ queryKey: ["ratings"], queryFn: fetchRatings, enabled: !!user });
  const rows = ratingsQuery.data ?? [];
  const imported = rows.filter(
    (r) => (r as unknown as { source?: string }).source === "letterboxd",
  );
  const taste = useMemo(() => buildTaste(rows), [rows]);

  const topGenres = useMemo(
    () =>
      Object.entries(taste.byGenre)
        .map(([id, v]) => ({ name: GENRES.find((g) => g.id === Number(id))?.name, v }))
        .filter((g) => g.name && g.v > 0.05)
        .sort((a, b) => b.v - a.v)
        .slice(0, 6),
    [taste],
  );

  const onFile = async (file: File) => {
    const text = await file.text();
    const { entries: parsed, columns: map } = parseLetterboxdCsvDetailed(text);
    if (!parsed.length) {
      setParseError(
        "No film-title column found. Any Letterboxd-style CSV with a name, title or film column works.",
      );
      toast.error("Couldn't read that file", {
        description:
          "No film-title column found. Any Letterboxd-style CSV with a name/title/film column works.",
      });
      return;
    }
    setParseError(null);
    setFileName(file.name);
    setEntries(parsed);
    setColumns(map);
    setUnmatched([]);
    setProgress(0);
    toast.success(`${parsed.length} films read from ${file.name}`);
  };

  const runImport = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Sign in first");
      if (isUiPreview()) {
        setProgress(100);
        return entries.length;
      }
      const missed: { title: string; year: string | null }[] = [];
      let saved = 0;
      for (let i = 0; i < entries.length; i += BATCH) {
        const slice = entries.slice(i, i + BATCH);
        const res = await matchFilms({
          data: {
            entries: slice.map((e) => ({
              title: e.title,
              year: e.year,
              rating: toStars(e.rating),
            })),
          },
        });
        if (res.error) throw new Error(res.error);
        missed.push(...res.unmatched);
        const films: MatchedFilm[] = res.matched.map((m) => ({ ...m, source: "letterboxd" }));
        if (films.length) saved += await saveImportedFilms(user.id, films);
        setProgress(Math.min(100, Math.round(((i + slice.length) / entries.length) * 100)));
      }
      setUnmatched(missed);
      return saved;
    },
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ["ratings"] });
      setEntries([]);
      toast.success(`Imported ${saved} films`, {
        description: "Your recommendations now skip them and lean on your taste.",
      });
    },
    onError: (e: Error) => toast.error("Import failed", { description: e.message }),
  });

  const wipe = useMutation({
    mutationFn: async () => {
      if (isUiPreview()) return;
      await clearImported();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ratings"] });
      toast.success("Imported history removed");
    },
  });

  const withRatings = entries.filter((e) => e.rating != null).length;

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="page-shell max-w-4xl">
        <p className="text-sm font-medium text-primary">Your history</p>
        <h1 className="mt-2 text-4xl">Import from Letterboxd</h1>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
          Export your data from Letterboxd (Settings → Data → Export your data), then drop
          <span className="text-foreground"> watched.csv</span> or
          <span className="text-foreground"> ratings.csv</span> here. Reelmax learns which genres
          you rate highly and stops recommending films you've already seen.
        </p>

        <section className="mt-8">
          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void onFile(f);
              e.target.value = "";
            }}
          />
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) void onFile(f);
            }}
            className="flex flex-col items-start gap-3 rounded-lg border border-dashed border-border px-6 py-10"
          >
            <FileUp className="h-6 w-6 text-primary" />
            <p className="text-sm text-muted-foreground">
              Drag your CSV here, or pick a file from your computer
            </p>
            <Button variant="outline" onClick={() => inputRef.current?.click()}>
              <Upload className="h-4 w-4" /> Choose CSV
            </Button>
            {fileName && (
              <p className="text-sm text-muted-foreground">
                {fileName} — {entries.length} films, {withRatings} with a rating
              </p>
            )}
            {columns && (
              <p className="text-sm text-muted-foreground">
                Title: {columns.title >= 0 ? "found" : "missing"} · Year:{" "}
                {columns.year >= 0 ? "found" : "missing"} · Rating:{" "}
                {columns.rating >= 0 ? "found" : "missing"}
              </p>
            )}
          </div>

          {parseError && (
            <div className="mt-6">
              <ErrorState title="Couldn't read that file" body={parseError} />
            </div>
          )}

          {ratingsQuery.isError && (
            <div className="mt-6">
              <ErrorState
                title="Couldn't load your history"
                body="Sign in again or retry in a moment."
              />
            </div>
          )}

          {entries.length > 0 && (
            <div className="mt-6 space-y-4">
              <ul className="space-y-1 text-sm text-muted-foreground">
                {entries.slice(0, 12).map((e) => (
                  <li key={`${e.title}-${e.year}`}>
                    {e.title}
                    {e.year ? ` (${e.year})` : ""}
                    {e.rating ? ` · ${e.rating}` : ""}
                  </li>
                ))}
                {entries.length > 12 && <li>+{entries.length - 12} more</li>}
              </ul>
              {runImport.isPending && (
                <div>
                  <div className="h-2 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full bg-primary" style={{ width: `${progress}%` }} />
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">Matching titles… {progress}%</p>
                </div>
              )}
              {runImport.isError && (
                <ErrorState
                  title="Import failed"
                  body={runImport.error.message}
                  action={
                    <Button variant="outline" onClick={() => runImport.mutate()}>
                      Try again
                    </Button>
                  }
                />
              )}
              <Button onClick={() => runImport.mutate()} disabled={runImport.isPending}>
                {runImport.isPending ? `Matching ${progress}%` : `Import ${entries.length} films`}
              </Button>
            </div>
          )}
        </section>

        <section className="mt-12 grid gap-10 sm:grid-cols-2">
          <div>
            <h2 className="font-sans text-lg font-semibold tracking-normal">Your taste profile</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {imported.length} films from Letterboxd · {taste.rated} rated · {taste.seen.length}{" "}
              excluded from recommendations
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {topGenres.length ? (
                topGenres.map((g) => (
                  <span key={g.name} className="text-sm text-foreground">
                    {g.name} +{Math.round(g.v * 100)}%
                  </span>
                ))
              ) : (
                <EmptyState
                  icon={FileUp}
                  title="No genre profile yet"
                  body="Import a ratings export to build a genre profile."
                />
              )}
            </div>
            {imported.length > 0 && (
              <Button
                className="mt-5"
                variant="outline"
                onClick={() => wipe.mutate()}
                disabled={wipe.isPending}
              >
                <Trash2 className="h-4 w-4" /> Remove imported history
              </Button>
            )}
          </div>

          <div>
            <h2 className="font-sans text-lg font-semibold tracking-normal">What happens next</h2>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>Every imported film is marked as watched and never recommended again.</li>
              <li>Star ratings feed the same taste engine as ratings made in the app.</li>
              <li>Mood, genre and time filters still lead. Your history just refines them.</li>
            </ul>
            <Button asChild className="mt-5">
              <Link to="/">Get recommendations</Link>
            </Button>
          </div>
        </section>

        {unmatched.length > 0 && (
          <section className="mt-10">
            <h2 className="font-sans text-lg font-semibold tracking-normal">
              Couldn't match {unmatched.length} films
            </h2>
            <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
              {unmatched.slice(0, 30).map((u) => (
                <li key={`${u.title}-${u.year}`}>
                  {u.title}
                  {u.year ? ` (${u.year})` : ""}
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
