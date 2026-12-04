-- =====================================================================
-- Planit. – Zielbereich "My Journey": Lebensbereiche, Ziellevel, Skills, Abzeichen
-- NACH 01–08 einmalig im Supabase SQL Editor ausführen.
-- =====================================================================

-- Lebensbereiche sind Ziele der Art 'thema' (z. B. "Bewegung"); Ziele hängen per eltern_id daran
alter table public.ziele add column eltern_id uuid references public.ziele(id) on delete set null;
alter table public.ziele add column beschreibung text;                         -- "Warum ist mir das wichtig?"
alter table public.ziele add column faehigkeiten text[] not null default '{}';  -- bis zu 3 Skills, erster = Haupt-Skill
alter table public.ziele add column level_gefeiert smallint not null default 0; -- zuletzt gefeiertes Level (für den Level-up-Moment)

alter table public.ziele drop constraint if exists ziele_art_check;
alter table public.ziele add constraint ziele_art_check check (art in ('zeit', 'anzahl', 'thema'));
alter table public.ziele alter column zielwert drop not null;
alter table public.ziele drop constraint if exists ziele_zielwert_check;
alter table public.ziele add constraint ziele_zielwert_check check (zielwert is null or zielwert > 0);
alter table public.ziele add constraint ziele_faehigkeiten_max3 check (cardinality(faehigkeiten) <= 3);
create index ziele_eltern on public.ziele (eltern_id);

drop policy eigene_ziele on public.ziele;
create policy eigene_ziele on public.ziele for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (eltern_id is null or exists (
      select 1 from public.ziele z where z.id = eltern_id and z.user_id = (select auth.uid())))
  );

-- ---------- Abzeichen (einmal freigeschaltet = für immer) ----------
create table public.abzeichen (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  schluessel  text not null,
  erreicht_am timestamptz not null default now(),
  unique (user_id, schluessel)
);
alter table public.abzeichen enable row level security;
create policy eigene_abzeichen on public.abzeichen for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
revoke all on public.abzeichen from anon;
grant select, insert, update, delete on public.abzeichen to authenticated;
