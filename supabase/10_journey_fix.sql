-- =====================================================================
-- Planit. – Meine Reise: Korrektur + Erweiterung
-- NACH 09 einmalig im Supabase SQL Editor ausführen.
--
-- 1) FIX: Die Regel aus 09 hat sich selbst abgefragt ("infinite recursion
--    detected in policy for relation ziele") – dadurch schlug JEDES Speichern
--    von Zielen und Lebensbereichen fehl. Die Eigentums-Prüfung des
--    Lebensbereichs läuft jetzt über eine Funktion ohne Rekursion.
-- 2) Skillpunkte werden pro Aktivität gespeichert (nur Skills, die beim
--    Eintragen am Ziel hingen; abhängig von der Dauer).
-- 3) Jedes Ziel kann ein eigenes Symbol bekommen.
-- =====================================================================

create or replace function public.ist_eigenes_ziel(ziel uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.ziele z where z.id = ziel and z.user_id = (select auth.uid()));
$$;
revoke all on function public.ist_eigenes_ziel(uuid) from public, anon;
grant execute on function public.ist_eigenes_ziel(uuid) to authenticated;

drop policy if exists eigene_ziele on public.ziele;
create policy eigene_ziele on public.ziele for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (eltern_id is null or public.ist_eigenes_ziel(eltern_id))
  );

-- Skillpunkte dieser Aktivität, z. B. {"ausdauer": 3, "disziplin": 2}
alter table public.ziel_eintraege add column if not exists punkte jsonb;

-- Symbol des Ziels (z. B. 'laufen', 'buch')
alter table public.ziele add column if not exists symbol text;
