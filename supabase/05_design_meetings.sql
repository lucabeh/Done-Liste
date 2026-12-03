-- =====================================================================
-- Planit. – Erweiterung: Design-Einstellungen, Meeting-Notizen, einklappbare Post-its
-- NACH 01–04 einmalig im Supabase SQL Editor ausführen.
-- =====================================================================

-- ---------- Design (gilt auf allen Geräten) ----------
alter table public.einstellungen add column design text not null default 'dunkel'
  check (design in ('dunkel', 'hell'));
alter table public.einstellungen add column akzent text not null default 'petrol'
  check (akzent in ('petrol', 'gruen', 'blau', 'terrakotta'));
alter table public.einstellungen add column hintergrund text not null default 'ohne';

-- ---------- Post-its einklappen ----------
alter table public.postits add column eingeklappt boolean not null default false;

-- ---------- Notizen zu Meetings ----------
-- pro Termin UND Datum, damit wöchentliche Termine je Woche eigene Notizen haben
create table public.termin_notizen (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  termin_id       uuid not null references public.termine(id) on delete cascade,
  datum           date not null,
  notizen         text not null default '',
  aktualisiert_am timestamptz not null default now(),
  unique (user_id, termin_id, datum)
);
create index termin_notizen_termin on public.termin_notizen (termin_id, datum);

alter table public.termin_notizen enable row level security;
create policy eigene_termin_notizen on public.termin_notizen for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.termine t where t.id = termin_id and t.user_id = (select auth.uid()))
  );

revoke all on public.termin_notizen from anon;
grant select, insert, update, delete on public.termin_notizen to authenticated;
