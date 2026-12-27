const TMDB_FILE = /^(https:\/\/image\.tmdb\.org\/t\/p\/)(w\d+|original)(\/.+)$/;

const POSTER_WIDTHS = [185, 342, 500, 780] as const;

export function posterSrcSet(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  const match = url.match(TMDB_FILE);
  if (!match) return undefined;
  const [, prefix, , path] = match;
  return POSTER_WIDTHS.map((width) => `${prefix}w${width}${path} ${width}w`).join(", ");
}

export function posterSrc(url: string | null | undefined, width: 185 | 342 | 500 | 780 = 500) {
  if (!url) return null;
  const match = url.match(TMDB_FILE);
  if (!match) return url;
  return `${match[1]}w${width}${match[3]}`;
}
