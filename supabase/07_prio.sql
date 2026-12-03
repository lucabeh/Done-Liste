-- =====================================================================
-- Planit. – Bereich 2 "Heute": Prio-Markierung und Top-Prio des Tages
-- NACH 01–06 einmalig im Supabase SQL Editor ausführen.
-- =====================================================================

-- ★ Prio-Aufgaben stehen in "Heute" oben
alter table public.aufgaben add column prio boolean not null default false;

-- Die eine wichtigste Aufgabe des Tages
alter table public.tage add column top_aufgabe_id uuid references public.aufgaben(id) on delete set null;

-- Top-Prio darf nur auf EIGENE Aufgaben zeigen
drop policy eigene_tage on public.tage;
create policy eigene_tage on public.tage for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (top_aufgabe_id is null or exists (
      select 1 from public.aufgaben a where a.id = top_aufgabe_id and a.user_id = (select auth.uid())))
  );
