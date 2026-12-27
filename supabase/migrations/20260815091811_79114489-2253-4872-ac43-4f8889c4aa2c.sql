ALTER TABLE public.ratings ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'app';
CREATE INDEX IF NOT EXISTS ratings_user_source_idx ON public.ratings (user_id, source);