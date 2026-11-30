-- =====================================================================
-- Done-Liste – Datenbankschema
-- Einmalig im Supabase SQL Editor ausführen (frisches Projekt).
-- Legt alle Tabellen an (auch die für Phase 2–5) und schützt sie mit
-- Row Level Security: Jede Zeile gehört genau einem Nutzer (user_id),
-- und nur dieser Nutzer kann sie lesen, anlegen, ändern oder löschen.
-- =====================================================================

-- ---------- Typen (frei pflegbare Liste) ----------
create table public.typen (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name        text not null check (length(trim(name)) > 0),
  erstellt_am timestamptz not null default now(),
  unique (user_id, name)
);

-- ---------- Termine ----------
-- Einmalig:      datum gesetzt, wiederkehrend_woechentlich = false
-- Wöchentlich:   wochentag (1 = Mo … 7 = So) + gueltig_ab gesetzt,
--                optional gueltig_bis (Serie endet)
create table public.termine (
  id                         uuid primary key default gen_random_uuid(),
  user_id                    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  titel                      text not null check (length(trim(titel)) > 0),
  bereich                    text not null default 'beruflich' check (bereich in ('beruflich', 'privat')),
  wiederkehrend_woechentlich boolean not null default false,
  datum                      date,
  wochentag                  smallint check (wochentag between 1 and 7),
  gueltig_ab                 date,
  gueltig_bis                date,
  start                      time not null,
  ende                       time not null,
  erstellt_am                timestamptz not null default now(),
  check (ende > start),
  check (
    (wiederkehrend_woechentlich and wochentag is not null and gueltig_ab is not null)
    or (not wiederkehrend_woechentlich and datum is not null)
  )
);

-- ---------- Aufgaben ----------
-- geplanter_tag = null  ->  "Ohne Tag"
-- reihenfolge ist eine Kommazahl, damit beim Verschieben nur EINE Zeile
-- geändert werden muss (neuer Wert = Mitte zwischen den Nachbarn).
create table public.aufgaben (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  titel         text not null check (length(trim(titel)) > 0),
  typ_id        uuid references public.typen(id) on delete set null,
  bereich       text not null default 'beruflich' check (bereich in ('beruflich', 'privat')),
  geplanter_tag date,
  reihenfolge   double precision not null default 0,
  status        text not null default 'offen' check (status in ('offen', 'pausiert', 'fertig')),
  notizen       text not null default '',
  erstellt_am   timestamptz not null default now(),
  erledigt_am   timestamptz
);

-- ---------- Unter-To-dos ----------
create table public.unteraufgaben (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  aufgabe_id  uuid not null references public.aufgaben(id) on delete cascade,
  text        text not null check (length(trim(text)) > 0),
  erledigt    boolean not null default false,
  reihenfolge double precision not null default 0,
  erstellt_am timestamptz not null default now(),
  erledigt_am timestamptz
);

-- ---------- Timer-Sessions ----------
-- ende = null  ->  Timer läuft gerade
create table public.sessions (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null default auth.uid() references auth.users(id) on delete cascade,
  aufgabe_id         uuid not null references public.aufgaben(id) on delete cascade,
  start              timestamptz not null default now(),
  ende               timestamptz,
  konzentration      smallint check (konzentration between 1 and 5),
  kommentar          text,
  noch_dran_am       timestamptz,          -- letzte Bestätigung "Noch dran?"
  automatisch_beendet boolean not null default false,
  check (ende is null or ende >= start)
);
-- Datenbank erzwingt: höchstens EIN laufender Timer pro Nutzer
create unique index sessions_ein_laufender_timer on public.sessions (user_id) where ende is null;

-- ---------- Unterwegs-Eingang ----------
create table public.eingang (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  text        text not null check (length(trim(text)) > 0),
  erstellt_am timestamptz not null default now(),
  status      text not null default 'neu' check (status in ('neu', 'zugeordnet', 'verworfen'))
);

-- ---------- Indizes ----------
create index aufgaben_user_tag       on public.aufgaben (user_id, geplanter_tag);
create index aufgaben_typ            on public.aufgaben (typ_id);
create index termine_user            on public.termine (user_id);
create index unteraufgaben_aufgabe   on public.unteraufgaben (aufgabe_id);
create index sessions_aufgabe        on public.sessions (aufgabe_id);
create index sessions_user_start     on public.sessions (user_id, start);
create index eingang_user_status     on public.eingang (user_id, status);

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.typen         enable row level security;
alter table public.termine       enable row level security;
alter table public.aufgaben      enable row level security;
alter table public.unteraufgaben enable row level security;
alter table public.sessions      enable row level security;
alter table public.eingang       enable row level security;

create policy eigene_typen on public.typen for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy eigene_termine on public.termine for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Aufgaben dürfen nur auf EIGENE Typen verweisen
create policy eigene_aufgaben on public.aufgaben for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (typ_id is null or exists (
      select 1 from public.typen t where t.id = typ_id and t.user_id = (select auth.uid())))
  );

-- Unter-To-dos und Sessions dürfen nur an EIGENEN Aufgaben hängen
create policy eigene_unteraufgaben on public.unteraufgaben for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.aufgaben a where a.id = aufgabe_id and a.user_id = (select auth.uid()))
  );

create policy eigene_sessions on public.sessions for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.aufgaben a where a.id = aufgabe_id and a.user_id = (select auth.uid()))
  );

create policy eigener_eingang on public.eingang for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Nicht eingeloggte Besucher (Rolle "anon") bekommen gar keine Rechte,
-- eingeloggte nur die nötigen. RLS filtert zusätzlich auf eigene Zeilen.
revoke all on public.typen, public.termine, public.aufgaben,
              public.unteraufgaben, public.sessions, public.eingang from anon;
grant select, insert, update, delete on public.typen, public.termine, public.aufgaben,
              public.unteraufgaben, public.sessions, public.eingang to authenticated;
