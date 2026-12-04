# Planit.

Persönliche Wochenplanung. Vanilla HTML/CSS/JS ohne Build-Schritt, Daten und Login über Supabase.

## Aufbau

```
index.html            Seite + Dialoge
css/style.css         Gestaltung (Desktop + Handy, hell/dunkel)
js/config.js          Supabase-URL + Publishable Key (öffentlich, das ist so gewollt)
js/db.js              Supabase-Client (per CDN)
js/api.js             alle Datenbankzugriffe
js/zustand.js         gemeinsamer Zustand + Helfer
js/datum.js           Datums- und Zeit-Helfer
js/app.js             Start, Login, Ansichten, Tastenkürzel
js/heute.js           Hauptansicht „Heute“ + Tageskalender
js/woche.js           Planungsansicht Mo–Fr
js/fokus.js           Fokus-Modus (Timer, Unter-To-dos, Notizen)
js/timer.js           Timer, „Wie lief's?“, „Noch dran?“
js/karte.js           Aufgabenkarte
js/dialoge.js         Dialoge Aufgabe / Termin / Typen
js/dnd.js             Drag & Drop
js/kalender.js        Zeitraster für Tag und Woche
js/ziele.js           persönliche Ziele + Einträge
js/feierabend.js      Feierabend-Feedback + Privatmodus
js/woche-ritual.js    Wochenbriefing, Wochenrückblick, Einstellungen
js/ideen.js           Ideen & Feedback zur App sammeln
supabase/01_schema.sql        Tabellen + Row Level Security (einmalig ausführen)
supabase/02_pausen_ziele.sql  Pausen, Feierabend, Ziele (danach einmalig ausführen)
supabase/03_woche.sql         Wochenrituale, Einstellungen, Ideen (danach einmalig ausführen)
supabase/04_morgen_postits.sql  Mittagspause, Good Morning, Post-its (danach einmalig ausführen)
supabase/05_design_meetings.sql Design, Meeting-Notizen, einklappbare Post-its (danach einmalig ausführen)
supabase/06_kopfzeile.sql       Knopfwechsel Mittagspause → Feierabend (danach einmalig ausführen)
supabase/07_prio.sql            Prio-Stern (danach einmalig ausführen)
supabase/08_zieldatum.sql       Zieldatum + Erinnerung (danach einmalig ausführen)
supabase/09_zielbereich.sql     Meine Reise: Lebensbereiche, Level, Fähigkeiten, Abzeichen (danach einmalig ausführen)
supabase/10_journey_fix.sql     FIX Speichern von Zielen + Punkte je Aktivität + Ziel-Symbol (danach einmalig ausführen)
supabase/11_reise_feinschliff.sql Name (statt „Ich“) + unentschlossene Ziele (danach einmalig ausführen)
docs/grafik-und-texte.md        Alle Symbole + Prompts für ChatGPT, Mindmap-Grafik
docs/inhalte.csv                Alle Abzeichen, Klassen, Level, Ränge – Texte zum Ausfüllen
js/texte.js                     Beschreibungen beim Anklicken (aus docs/inhalte.csv)
js/journey.js         Level-, Punkte-, Abzeichen- und Klassen-Berechnung + Symbole
js/zielbereich.js     Meine Reise: Mindmap, Charakter, Abzeichen, Charakterbuch, Ziel-Seite, Level-up
js/faellig.js         Zieldatum, „Bald fällig“, Erinnerungen
ROADMAP.md                     Bereiche, Stand und nächste Schritte
js/meeting.js         Meeting-Seite (Notizen vor/während/nach, Aufgaben daraus)
js/design.js          Hell/Dunkel, Akzentfarbe, generierte Hintergründe
js/logo.js            Logo-Animationen (Start, erledigt, Timer läuft)
js/postits.js         Post-its auf der Fokus-Seite
icons/                App-Icon und Favicon
fonts/                Space Grotesk (SIL Open Font License) für die Wortmarke
```

## Einrichtung (einmalig)

1. **Datenbank:** Supabase → *SQL Editor* → *New query* → Inhalt von `supabase/01_schema.sql` einfügen → *Run*.
   Danach genauso mit `02_pausen_ziele.sql`, `03_woche.sql`, `04_morgen_postits.sql`, `05_design_meetings.sql`, `06_kopfzeile.sql`, `07_prio.sql`, `08_zieldatum.sql`, `09_zielbereich.sql`, `10_journey_fix.sql` und `11_reise_feinschliff.sql` (Reihenfolge einhalten).
2. **Eigenen Nutzer anlegen:** *Authentication* → *Users* → *Add user* → *Create new user* → E-Mail eintragen, Passwort beliebig, Haken bei *Auto Confirm User*.
3. **Registrierung abschalten:** *Authentication* → *Sign In / Providers* → *Allow new users to sign up* **aus**.
4. **Weiterleitung für den Anmeldelink:** *Authentication* → *URL Configuration*
   - Site URL: `https://lucabeh.github.io/Done-Liste/`
   - Redirect URLs: `https://lucabeh.github.io/**`
5. **Veröffentlichen:** GitHub → Repo → *Settings* → *Pages* → Source *Deploy from a branch* → Branch `main`, Ordner `/ (root)` → *Save*.

## Tastenkürzel (Desktop)

| Taste | Aktion |
|---|---|
| `H` | Heute |
| `W` | Woche |
| `Z` | Meine Reise (Ziele) |
| `N` | neue Aufgabe (in „Heute“: Schnelleingabe; `Enter` unten, `Shift+Enter` oben) |
| `T` | neuer Termin |
| `F` | Fokus auf laufenden Timer |
| `I` | Idee / Feedback notieren (auch im Fokus) |
| `←` / `→` | Tag (Heute) bzw. Woche zurück / vor |
| Leertaste | im Fokus: Start / Pause (in der Pause: `1`–`4` = +5/+10/+15/+30 min planen) |
| `U` / `N` | im Fokus: Unter-To-dos / Notizen ausklappen (📌 hält sie offen) |
| `P` | im Fokus: Post-its ein-/ausblenden (Doppelklick auf freie Fläche = neues Post-it) |
| `1`–`5` | in „Wie lief's?“: Bewertung |
| `Esc` | Fokus / Dialog schließen |
