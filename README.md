# Done-Liste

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
supabase/01_schema.sql  Tabellen + Row Level Security (einmalig ausführen)
```

## Einrichtung (einmalig)

1. **Datenbank:** Supabase → *SQL Editor* → *New query* → Inhalt von `supabase/01_schema.sql` einfügen → *Run*.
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
| `N` | neue Aufgabe (in „Heute“: Schnelleingabe; `Enter` unten, `Shift+Enter` oben) |
| `T` | neuer Termin |
| `F` | Fokus auf laufenden Timer |
| `←` / `→` | Tag (Heute) bzw. Woche zurück / vor |
| Leertaste | im Fokus: Start / Pause |
| `1`–`5` | in „Wie lief's?“: Bewertung |
| `Esc` | Fokus / Dialog schließen |
