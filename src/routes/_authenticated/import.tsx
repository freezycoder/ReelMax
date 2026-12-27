import { useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Clapperboard, FileUp, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { SiteHeader } from "@/components/SiteHeader";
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
      toast.error("Couldn't read that file", {
        description:
          "No film-title column found. Any Letterboxd-style CSV with a name/title/film column works.",
      });
      return;
    }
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
    mutationFn: clearImported,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ratings"] });
      toast.success("Imported history removed");
    },
  });

  const withRatings = entries.filter((e) => e.rating != null).length;

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl px-5 py-10">
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Your history</p>
        <h1 className="mt-2 text-4xl text-gold">Import from Letterboxd</h1>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
          Export your data from Letterboxd (Settings → Data → Export your data), then drop
          <span className="text-foreground"> watched.csv</span> or
          <span className="text-foreground"> ratings.csv</span> here. Reelmax learns which genres
          you rate highly and stops recommending films you've already seen.
        </p>

        <section className="mt-8 rounded-2xl border border-border/60 bg-card/60 p-6">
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
            className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border/70 px-6 py-12 text-center"
          >
            <FileUp className="h-8 w-8 text-primary" />
            <p className="text-sm text-muted-foreground">
              Drag your CSV here, or pick a file from your computer
            </p>
            <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
              <Upload className="mr-1.5 h-4 w-4" /> Choose CSV
            </Button>
            {fileName && (
              <p className="text-xs text-muted-foreground">
                {fileName} — {entries.length} films, {withRatings} with a rating
              </p>
            )}
            {columns && (
              <div className="flex flex-wrap justify-center gap-1.5">
                {(
                  [
                    ["Title", columns.title],
                    ["Year", columns.year],
                    ["Rating", columns.rating],
                    ["Watched date", columns.date],
                  ] as const
                ).map(([label, idx]) => (
                  <Badge key={label} variant={idx >= 0 ? "secondary" : "outline"}>
                    {label}: {idx >= 0 ? columns.headers[idx] || `column ${idx + 1}` : "not found"}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {entries.length > 0 && (
            <div className="mt-6 space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {entries.slice(0, 12).map((e) => (
                  <Badge key={`${e.title}-${e.year}`} variant="secondary">
                    {e.title}
                    {e.year ? ` (${e.year})` : ""}
                    {e.rating ? ` ★${e.rating}` : ""}
                  </Badge>
                ))}
                {entries.length > 12 && (
                  <Badge variant="outline">+{entries.length - 12} more</Badge>
                )}
              </div>
              {runImport.isPending && <Progress value={progress} />}
              <Button onClick={() => runImport.mutate()} disabled={runImport.isPending}>
                {runImport.isPending ? (
                  <>
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> Matching {progress}%
                  </>
                ) : (
                  <>Import {entries.length} films</>
                )}
              </Button>
            </div>
          )}
        </section>

        <section className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-border/60 bg-card/60 p-6">
            <h2 className="text-2xl text-gold">Your taste profile</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {imported.length} films from Letterboxd · {taste.rated} rated · {taste.seen.length}{" "}
              excluded from recommendations
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {topGenres.length ? (
                topGenres.map((g) => (
                  <Badge key={g.name}>
                    {g.name} +{Math.round(g.v * 100)}%
                  </Badge>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  Import a ratings export to build a genre profile.
                </p>
              )}
            </div>
            {imported.length > 0 && (
              <Button
                className="mt-5"
                variant="outline"
                size="sm"
                onClick={() => wipe.mutate()}
                disabled={wipe.isPending}
              >
                <Trash2 className="mr-1.5 h-4 w-4" /> Remove imported history
              </Button>
            )}
          </div>

          <div className="rounded-2xl border border-border/60 bg-card/60 p-6">
            <h2 className="text-2xl text-gold">What happens next</h2>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>· Every imported film is marked as watched and never recommended again.</li>
              <li>· Star ratings feed the same taste engine as ratings made in the app.</li>
              <li>· Mood, genre and time filters still lead — your history just refines them.</li>
            </ul>
            <Button asChild className="mt-5" size="sm">
              <Link to="/">
                <Clapperboard className="mr-1.5 h-4 w-4" /> Get recommendations
              </Link>
            </Button>
          </div>
        </section>

        {unmatched.length > 0 && (
          <section className="mt-8 rounded-2xl border border-border/60 bg-card/60 p-6">
            <h2 className="text-xl text-gold">Couldn't match {unmatched.length} films</h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {unmatched.slice(0, 30).map((u) => (
                <Badge key={`${u.title}-${u.year}`} variant="outline">
                  {u.title}
                  {u.year ? ` (${u.year})` : ""}
                </Badge>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
