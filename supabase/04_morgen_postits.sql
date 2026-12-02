-- =====================================================================
-- Planit. – Erweiterung: offene Pausen (Mittagspause), Morgen-Briefing, Post-its
-- NACH 01, 02 und 03 einmalig im Supabase SQL Editor ausführen.
-- =====================================================================

-- ---------- Offene Pausen ----------
-- ende = null  ->  Pause läuft, bis man auf "Weiter" klickt (z. B. Mittagspause)
alter table public.pausen alter column ende drop not null;
alter table public.pausen alter column geplant_min drop not null;
alter table public.pausen add column titel text;
-- höchstens eine offene Pause gleichzeitig
create unique index pausen_eine_offene on public.pausen (user_id) where ende is null;

-- ---------- Morgen-Briefing + Tagesfokus ----------
alter table public.tage add column morgen_am timestamptz;
alter table public.tage add column fokus text;   -- "Was ist heute das Wichtigste?"

-- ---------- Post-its auf der Fokus-Seite ----------
-- x / y = Position als Anteil (0–1) der Bildschirmbreite / -höhe
create table public.postits (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  aufgabe_id  uuid not null references public.aufgaben(id) on delete cascade,
  text        text not null default '',
  x           real not null default 0.1 check (x between 0 and 1),
  y           real not null default 0.2 check (y between 0 and 1),
  farbe       text not null default 'sand',
  erstellt_am timestamptz not null default now()
);
create index postits_aufgabe on public.postits (aufgabe_id);

alter table public.postits enable row level security;
create policy eigene_postits on public.postits for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.aufgaben a where a.id = aufgabe_id and a.user_id = (select auth.uid()))
  );

revoke all on public.postits from anon;
grant select, insert, update, delete on public.postits to authenticated;
