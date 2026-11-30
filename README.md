# Done-Liste

Persönliche Wochenplanung. Vanilla HTML/CSS/JS ohne Build-Schritt, Daten und Login über Supabase.

## Aufbau

```
index.html            Seite + Dialoge
css/style.css         Gestaltung (Desktop + Handy, hell/dunkel)
js/config.js          Supabase-URL + Publishable Key (öffentlich, das ist so gewollt)
js/db.js              Supabase-Client (per CDN)
js/api.js             alle Datenbankzugriffe
js/datum.js           Datums-Helfer (Woche ab Montag, KW)
js/app.js             Oberfläche, Drag & Drop, Tastenkürzel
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
| `N` | neue Aufgabe |
| `T` | neuer Termin |
| `←` / `→` | Woche zurück / vor |
| `H` | aktuelle Woche |
| `Enter` | im Dialog speichern |
| `Esc` | Dialog schließen |
