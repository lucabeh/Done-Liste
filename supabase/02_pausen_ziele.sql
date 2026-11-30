-- =====================================================================
-- Done-Liste – Erweiterung: Pausen, Feierabend, Ziele
-- NACH 01_schema.sql einmalig im Supabase SQL Editor ausführen.
-- =====================================================================

-- ---------- Pausen ----------
-- ende = geplantes Ende; wird bei vorzeitigem Beenden auf "jetzt" gesetzt.
create table public.pausen (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  aufgabe_id  uuid references public.aufgaben(id) on delete set null,
  start       timestamptz not null default now(),
  ende        timestamptz not null,
  geplant_min smallint not null check (geplant_min between 1 and 240),
  check (ende >= start)
);

-- ---------- Tage (Feierabend) ----------
create table public.tage (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  datum         date not null,
  feierabend_am timestamptz,
  unique (user_id, datum)
);

-- ---------- Ziele ----------
-- art 'zeit':   zielwert = Minuten pro Zeitraum
-- art 'anzahl': zielwert = Anzahl pro Zeitraum
-- einheit:      optionaler Messwert je Eintrag, z. B. 'km'
create table public.ziele (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name        text not null check (length(trim(name)) > 0),
  art         text not null default 'zeit' check (art in ('zeit', 'anzahl')),
  zeitraum    text not null default 'woche' check (zeitraum in ('woche', 'tag')),
  zielwert    numeric not null check (zielwert > 0),
  einheit     text,
  farbe       text not null default '#8fbba5',
  aktiv       boolean not null default true,
  reihenfolge double precision not null default 0,
  erstellt_am timestamptz not null default now()
);

create table public.ziel_eintraege (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ziel_id     uuid not null references public.ziele(id) on delete cascade,
  datum       date not null,
  start       time,
  dauer_min   integer check (dauer_min is null or dauer_min between 1 and 1440),
  wert        numeric,
  notiz       text,
  erstellt_am timestamptz not null default now()
);

create index pausen_user_start      on public.pausen (user_id, start);
create index tage_user_datum        on public.tage (user_id, datum);
create index ziele_user             on public.ziele (user_id);
create index ziel_eintraege_datum   on public.ziel_eintraege (user_id, datum);
create index ziel_eintraege_ziel    on public.ziel_eintraege (ziel_id);

-- ---------- Row Level Security ----------
alter table public.pausen         enable row level security;
alter table public.tage           enable row level security;
alter table public.ziele          enable row level security;
alter table public.ziel_eintraege enable row level security;

create policy eigene_pausen on public.pausen for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (aufgabe_id is null or exists (
      select 1 from public.aufgaben a where a.id = aufgabe_id and a.user_id = (select auth.uid())))
  );

create policy eigene_tage on public.tage for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy eigene_ziele on public.ziele for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy eigene_ziel_eintraege on public.ziel_eintraege for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.ziele z where z.id = ziel_id and z.user_id = (select auth.uid()))
  );

revoke all on public.pausen, public.tage, public.ziele, public.ziel_eintraege from anon;
grant select, insert, update, delete on public.pausen, public.tage, public.ziele, public.ziel_eintraege to authenticated;
