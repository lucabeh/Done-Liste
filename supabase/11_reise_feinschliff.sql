-- =====================================================================
-- Planit. – Meine Reise: Feinschliff
-- NACH 10 einmalig im Supabase SQL Editor ausführen.
--
-- 1) Dein Name (statt „Ich“ in der Mindmap und beim Charakter)
-- 2) Ziele ohne festen Wert („Noch unentschlossen“): jede Woche mit
--    mindestens einer Aktivität zählt; nach 3 Wochen kommt ein Vorschlag.
-- Lebensbereiche nutzen für ihr Symbol die Spalte ziele.symbol aus Skript 10.
-- =====================================================================

alter table public.einstellungen add column if not exists anzeigename text
  check (anzeigename is null or char_length(anzeigename) <= 30);

alter table public.ziele add column if not exists flexibel boolean not null default false;
