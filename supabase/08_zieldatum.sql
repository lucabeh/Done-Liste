-- =====================================================================
-- Planit. – Bereich 3 "Aufgaben als Projekte": Zieldatum und Erinnerung
-- NACH 01–07 einmalig im Supabase SQL Editor ausführen.
-- =====================================================================

-- Bis wann soll die Aufgabe (das "Projekt") fertig sein?
alter table public.aufgaben add column zieldatum date;
-- Optionale eigene Erinnerung (Datum + Uhrzeit)
alter table public.aufgaben add column erinnerung_am timestamptz;
create index aufgaben_zieldatum on public.aufgaben (user_id, zieldatum) where zieldatum is not null;

-- Aufräumen: Top-Prio wurde nach dem Test wieder entfernt
drop policy eigene_tage on public.tage;
alter table public.tage drop column top_aufgabe_id;
create policy eigene_tage on public.tage for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
