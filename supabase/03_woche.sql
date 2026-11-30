-- =====================================================================
-- Done-Liste – Erweiterung: Wochenbriefing, Wochenfeedback, Einstellungen, Ideen
-- NACH 01_schema.sql und 02_pausen_ziele.sql einmalig ausführen.
-- =====================================================================

-- ---------- Einstellungen (eine Zeile pro Nutzer) ----------
-- Wochentag: 1 = Montag … 7 = Sonntag
create table public.einstellungen (
  user_id         uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  woche_start_tag smallint not null default 1 check (woche_start_tag between 1 and 7),
  woche_start_zeit time not null default '08:00',
  woche_ende_tag  smallint not null default 5 check (woche_ende_tag between 1 and 7),
  woche_ende_zeit time not null default '15:00'
);

-- ---------- Wochen (Briefing / Feedback je Kalenderwoche) ----------
create table public.wochen (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  montag      date not null,
  briefing_am timestamptz,
  feedback_am timestamptz,
  fokus       text,          -- "Was ist diese Woche wirklich wichtig?"
  reflexion   text,          -- "Was nimmst du mit?"
  unique (user_id, montag)
);

-- ---------- Ideen / Feedback zur App ----------
create table public.ideen (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  text        text not null check (length(trim(text)) > 0),
  erstellt_am timestamptz not null default now(),
  gesendet    boolean not null default false
);

-- ---------- Aufgaben: Übernahme aus Vorwoche + Status "gestrichen" ----------
alter table public.aufgaben add column uebernommen_aus date;
alter table public.aufgaben drop constraint if exists aufgaben_status_check;
alter table public.aufgaben add constraint aufgaben_status_check
  check (status in ('offen', 'pausiert', 'fertig', 'gestrichen'));

create index wochen_user_montag on public.wochen (user_id, montag);
create index ideen_user         on public.ideen (user_id, gesendet);

-- ---------- Row Level Security ----------
alter table public.einstellungen enable row level security;
alter table public.wochen        enable row level security;
alter table public.ideen         enable row level security;

create policy eigene_einstellungen on public.einstellungen for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy eigene_wochen on public.wochen for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy eigene_ideen on public.ideen for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.einstellungen, public.wochen, public.ideen from anon;
grant select, insert, update, delete on public.einstellungen, public.wochen, public.ideen to authenticated;
