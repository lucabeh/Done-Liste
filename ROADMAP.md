# Planit. – Roadmap nach Bereichen

Arbeitsweise: **ein Bereich nach dem anderen.** Bauen → 1–2 Tage testen (zu zweit) → korrigieren → abhaken → nächster Bereich.
Fehler werden jederzeit sofort behoben, egal in welchem Bereich.

Status: ✅ fertig · 🧪 im Test · 🔨 in Arbeit · ⏳ geplant

---

## 1 · Übergeordnet — ✅ abgehakt
- ✅ Mittagspause und Feierabend nebeneinander im Menüband
- ✅ Einstellung: ab Uhrzeit X wird aus „Mittagspause“ der „Feierabend“-Knopf
- ✅ „Idee“ und „+ Termin“ aus dem Menüband ins ⋯-Menü (Tasten `I` / `T` bleiben)
- ✅ „Typen“ heißen jetzt „Kategorien“
- ✅ Neue Kategorie direkt in jeder Auswahl anlegen („+ Neue Kategorie …“)
- ✅ Automatische deutsche Silbentrennung (nach Wörterbuch, keine Stummel unter 3 Buchstaben)
- ✅ Fix: Einstellung „Nur ein Knopf“ war zusammengequetscht

## 2 · Heute — ✅ abgehakt (Ziele → eigener Bereich)
- ✅ ★ Prio: markierte Aufgaben stehen oben; zwischen „Prio“ und den übrigen per Drag & Drop
- ✅ Good Morning fragt „Was ist heute Prio?“ (antippen setzt den Stern)
- ❌ Top-Prio-Feld wieder entfernt – Stern reicht (Entscheidung nach Test)
- ✅ Ziele in Heute abhaken (erste Version) – Feinschliff im eigenen Bereich „Ziele“

## 3 · Aufgaben als Projekte + Fokus — 🧪 im Test
- ✅ Aufgaben sind die Projekte (kein eigener Projekt-Typ)
- ✅ Zieldatum pro Aufgabe (Karte: „bis Fr 12.12.“, Fokus: „noch 9 Tage“)
- ✅ Erinnerung: 1 Tag vorher „Bald fällig“ in Heute, am Tag oben im Good Morning, optional eigene Erinnerung (nur bei offener App; Push mit Bereich 7)
- ✅ Fortschritt sichtbar: Unter-To-dos (Karte ☑ 2/3, Fokus mit Balken) + investierte Zeit
- ✅ Post-it-Knopf als Post-it-Symbol
- ✅ Zuletzt berührtes Post-it liegt immer oben
- ✅ Pause: „+5 / +10 …“ entfernt, Uhr zählt einfach hoch

## 4 · Meeting — ⏳
- (Feedback aus den Tests sammeln)

## 5 · Woche — ⏳
- (Feedback aus den Tests sammeln)

## Ziele „Meine Reise“ — 🧪 im Test (Konzepte: Planit_My_Journey.pdf, Planit_Character_Evolution.pdf)
- ✅ Mindmap: Name → Lebensbereiche → Ziele; Knoten wachsen/leuchten mit dem Level
- ✅ 10 Ziellevel (Der Funke … Die Essenz), anteiliges Leveln, gedeckelt bei 100 %/Woche, kein Levelverlust
- ✅ 12 Skills, bis zu 3 pro Ziel (Haupt-Skill +10, weitere +5 pro Aktivität)
- ✅ 15 Abzeichen (Beständigkeit + Persönliche Entwicklung), dauerhaft gespeichert
- ✅ Level-up-/Abzeichen-Moment („Meine Reise fortsetzen“)
- ✅ My Character: Character Level, Skill Points, Abzeichen
- ✅ Ziel-Seite: Level-Pfad, Zielerfüllung pro Woche, Verlauf
- ✅ Heute: geschaffte Ziele verschwinden, „Super, alle Ziele erreicht!“, Klick aufs Ziel → Ziel-Seite
- ✅ Feedback Test 1: Fix Speichern (SQL 10), alles auf Deutsch, Klick auf Ziel in der Mindmap öffnet es,
  Mindmap verschieben/zoomen, Hover zeigt Fähigkeiten, Punkte je Aktivität nach Dauer (grüner Zuwachs),
  Fähigkeiten-/Ziel-Symbole, 59 Abzeichen (gesperrt mit Schloss + Fortschritt, eigene je Fähigkeit),
  Charakterklassen nach 28 Tagen (12 Klassen + 10 seltene), Charakterbuch, Heute als offene Zeilen,
  Wochenrückblick: erst beruflich, dann „Zeit für dich“
- ✅ Feedback Test 2 (SQL 11): Lebensbereiche mit Symbol und eigener Seite (Klick in der Mindmap),
  Formular „1. Lebensbereich → 2. Ziel (Vorschläge) → 3. Fähigkeiten (automatisch)“, Pflichtfelder markiert,
  „Noch unentschlossen“ (Vorschlag nach 3 Wochen), Mausrad-Zoom, Stärke 0–100 statt Punkte-Balken
  (100 Aktivitäten/Jahr ≈ Legende, Abbau nach 14 Tagen Pause, nie unter 50 % des Bestwerts),
  Ränge Anfänger … Legende, Fähigkeitenbaum + Chronik, erste Spuren der Klasse an Tag 7 und 14,
  Name statt „Ich“, Top-Abzeichen beim Charakter, Abzeichen/Klassen anklickbar mit Detailtext,
  Leiste: Lebensbereich → Ziele, Vorlagen für Grafiken und Texte (docs/)
- ✅ Material eingebaut: Icon-Set (js/symbole.js), farbige Embleme hell/dunkel mit Animation (assets/embleme/),
  alle 117 Texte (js/texte.js) – Detailfenster für Level, Ränge, Fähigkeiten, Abzeichen, Klassen, Lebensbereiche
- ✅ Drei Bäume (Körper · Geist · Herz) als Skilltree: Fähigkeiten + alle 59 Abzeichen, Zweige, Fortschrittsringe
- ✅ Fix: „Meine Reise“ am Handy erreichbar (mit „‹ Heute“ zurück)
- ✅ „Krasser Look“: Freischaltkarten im Stil der Referenzen (Banner, Glanz, Funkeln, Seltenheit mit Rauten, Infokasten),
  Embleme im Baum, Level-Pfad, Chronik, Top-Abzeichen, Mindmap-Mitte; 4 gemalte Embleme (Funke, Verwurzelung, Essenz, Zen-Krieger)
- ✅ 51 weitere Bühnen-Embleme eingespielt (assets/kunst, 640 px WebP) – alle Level, Klassen und Abzeichen-Motive
- ✅ Bäume: gesperrte Knoten zeigen nur ein Schloss (Emblem bleibt Überraschung); „So wächst …“ zeigt je Ast,
  welche eigenen Ziele ihn füttern (Haupt voll, Neben ½) bzw. typische Aktivitäten; Fähigkeit-Detail „Wächst durch“
- ✅ Mindmap: Ziele und Lebensbereiche als Sechseck-Embleme, Pracht wächst mit dem Level (Doppelrahmen → Lorbeer →
  Orbit → Strahlen), Fortschritt läuft am Rahmen; Hintergrund wählbar (Punkte, Sternenhimmel, Nebel, Höhenlinien, Schlicht)
- ✅ 28 gemalte Motive (assets/motive, eingefärbt in der Bereichsfarbe) + 7 gemalte Mindmap-Hintergründe
- ✅ Neue Symbole/Vorlagen: Haustiere (Pfote), Entspannen, Filme & Serien
- ✅ Zielseite: Ziel-Emblem (Motiv des Ziels) neben dem Level-Emblem; Bereichsseite mit Bereichs-Emblem
- ⏳ Motive fehlen noch für: Hammer (Handwerk), Pflanze (Natur), Zirkel (Struktur) – zeigen bis dahin das Liniensymbol
- ⏳ Nachbessern (ChatGPT „nochmal“): Kämpfer, Tiefe Wurzeln, Zeitlos, Universalgelehrter, Schöpfer – Motiv nicht getroffen
- ⏳ noch ungenutzt aus dem Grafikpaket: Embleme für Spezialisierungen (12-zukunft) – kommen mit den Spezialisierungen
- ⏳ später: Spezialisierungen (ab Woche 12) und Meisterklassen (ab Woche 26), Pausenmodus (Urlaub/Krankheit), Reflexionsfragen ab höheren Leveln, wählbare Titel (The Warrior …),
  einmalige Ziele mit Meilensteinen, Trainingsdaten-Import (z. B. Strava)

## 6 · Design-Feinschliff — ⏳
- erst, wenn die Funktionen stehen
- eigene / KI-Hintergrundbilder (Nutzungsrechte klären, ≤ 500 KB, 1920 px)

## 7 · Handy + installierbare App — ⏳
- installierbar auf dem Startbildschirm (PWA), Push-Erinnerungen
- später: App-Store-Version (z. B. Capacitor)

---

## Später / ausdrücklich noch nicht
- Outlook-Termine per Power Automate
- KI-gestützte Zuordnung und Empfehlungen
- Mails als Eingangsquelle
- Strava-Anbindung, Werte per Screenshot
- Fokus-Musik (nur mit geklärter Lizenz); erzeugte Geräusche (Rauschen, Regen) sind lizenzfrei möglich
- Unterwegs-Eingang (Handy-Diktat → Zuordnung)
- Auswertung: Konzentration nach Kategorie × Wochentag × Tageszeit, Sport-Effekt
