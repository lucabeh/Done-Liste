-- =====================================================================
-- Planit. – Bereich 1 "Übergeordnet": Knopfwechsel Mittagspause → Feierabend
-- NACH 01–05 einmalig im Supabase SQL Editor ausführen.
-- =====================================================================

-- null  = Mittagspause und Feierabend stehen immer nebeneinander
-- 15:00 = vor 15 Uhr nur "Mittagspause", ab 15 Uhr nur "Feierabend"
alter table public.einstellungen add column knopf_wechsel_ab time;
