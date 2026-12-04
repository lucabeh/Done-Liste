# Grafiken und Texte für „Meine Reise“

Diese Datei wird aus `js/journey.js` erzeugt – sie enthält **alle** Symbole, Klassen, Abzeichen, Level und Ränge, die es in der App gibt.

- **Texte** (Beschreibung beim Anklicken): `docs/inhalte.csv` – Spalten `beschreibung` und `zitat` ausfüllen.
- **Symbole**: Liste und Prompts unten. Insgesamt 112 Dateien – Reihenfolge nach Wirkung siehe „Empfohlene Reihenfolge“.

---

## 1. Technische Vorgaben für Symbole

Die App färbt jedes Symbol selbst ein (Farbe des Lebensbereichs, Bronze/Silber/Gold, Grau für gesperrt) und setzt es in ein Sechseck. Deshalb:

| Vorgabe | Wert |
|---|---|
| Format | **PNG mit transparentem Hintergrund** (oder SVG, falls möglich) |
| Größe | 512 × 512 px, quadratisch |
| Farbe | **nur Weiß** (#FFFFFF) auf transparent – keine Farben, keine Verläufe |
| Stil | Linien-Icon (Outline), gleichmäßige Strichstärke ≈ 7 % der Bildbreite, abgerundete Enden |
| Rand | Motiv mittig, ca. 12 % Abstand zu allen Seiten |
| Verboten | Text, Rahmen, Sechseck, Kreis drumherum, Hintergrund, Schatten |
| Erkennbarkeit | muss auch bei **20 px** noch eindeutig sein → wenige Details |
| Dateiname | genau wie in den Tabellen unten |

Schick mir die Dateien als ZIP. Ich lege sie in `assets/symbole/` ab und baue sie ein.

**Ehrliche Einschätzung:** Über 112 Icons in einem einheitlichen Stil schafft ChatGPT nicht in einem Rutsch – die Stile driften. Bewährt hat sich:
1. Zuerst **ein** Probe-Icon erzeugen, bis der Stil passt.
2. Dieses Icon bei jeder weiteren Anfrage **als Bild mitschicken** („genau in diesem Stil“).
3. Pro Anfrage nur eine Gruppe (max. ~12 Icons), jedes Icon als eigenes Bild.

## 2. Empfohlene Reihenfolge

1. **Klassen** (12 + 10 selten) – größte Wirkung: Enthüllung, Charakter, Mitte der Mindmap.
2. **Fähigkeiten** (12) und **Level** (10) – überall sichtbar.
3. **Abzeichen** (23 eigene; die 36 Fähigkeits-Abzeichen nutzen das Fähigkeits-Symbol in Bronze/Silber/Gold).
4. **Ziele** und **Lebensbereiche** – einige überschneiden sich, die bisherigen Symbole sind dort schon brauchbar.

## 3. Prompt für ChatGPT (Symbole)

Zuerst den Stil festlegen (einmal pro Chat):

```
Du gestaltest ein einheitliches Icon-Set für eine persönliche Entwicklungs-App mit leichter Rollenspiel-Anmutung
(Charakterklassen, Abzeichen, Level). Stil für ALLE Icons:
- minimalistisches Linien-Icon (Outline), gleichmäßige Strichstärke (ca. 7 % der Bildbreite), abgerundete Linienenden
- nur reines Weiß (#FFFFFF) auf vollständig transparentem Hintergrund
- keine Füllflächen, keine Verläufe, keine Schatten, kein Text, kein Rahmen, kein Kreis oder Sechseck um das Motiv
- 512 × 512 px, Motiv mittig mit ca. 12 % Rand
- ruhig, edel, leicht mystisch – aber so schlicht, dass es bei 20 px Größe noch eindeutig erkennbar ist
Erzeuge jedes Icon als eigenes Bild. Bestätige den Stil zuerst mit einem Probe-Icon: „Der Kämpfer – zwei gekreuzte Schwerter“.
```

Danach je Gruppe (Probe-Icon als Bild anhängen):

```
Erzeuge genau in diesem Stil folgende Icons, jedes als eigenes Bild mit diesem Dateinamen:
<Liste aus Abschnitt 4 einfügen>
```

### Optional: farbige Klassen-Embleme (für die Enthüllung)

```
Gestalte ein farbiges Emblem für die Charakterklasse „<Name>“ (<Thema>) einer persönlichen Entwicklungs-App.
Sechseckiges Wappen, edles Fantasy-Design, flache Illustration mit dezenten Verläufen, Hauptfarbe <Farbe>,
zentrales Symbol: <Motiv>. Dunkler, transparenter Hintergrund, kein Text. 1024 × 1024 px PNG.
Alle Klassen-Embleme müssen als Serie zusammenpassen.
```
(Farben stehen in der Tabelle „Klassen“.)

## 4. Alle Symbole

### Level

| Datei | Bedeutung | Hinweis |
|---|---|---|
| `level-01-funke.png` | Der Funke – Eine Idee wird zur Handlung. | jetzt: funke |
| `level-02-aufbruch.png` | Der Aufbruch – Du hast angefangen, etwas zu verändern. | jetzt: aufbruch |
| `level-03-rhythmus.png` | Der Rhythmus – Du findest deinen eigenen Takt. | jetzt: rhythmus |
| `level-04-antrieb.png` | Der Antrieb – Aus einzelnen Handlungen entsteht Beständigkeit. | jetzt: antrieb |
| `level-05-ritual.png` | Das Ritual – Dein Ziel bekommt einen festen Platz im Alltag. | jetzt: ritual |
| `level-06-wurzeln.png` | Die Verwurzelung – Was einst eine Entscheidung war, beginnt Wurzeln zu schlagen. | jetzt: wurzeln |
| `level-07-flow.png` | Die Selbstverständlichkeit – Was früher Überwindung kostete, fällt dir leichter. | jetzt: flow |
| `level-08-einklang.png` | Der Einklang – Dein Ziel fügt sich in dein Leben ein. | jetzt: einklang |
| `level-09-verkoerperung.png` | Die Verkörperung – Dein Handeln spiegelt wider, wer du sein möchtest. | jetzt: verkoerperung |
| `level-10-essenz.png` | Die Essenz – Aus einem Ziel ist ein Teil deiner Identität geworden. | jetzt: essenz |

<details><summary>Als Liste zum Kopieren</summary>

```
- level-01-funke.png: Der Funke – Eine Idee wird zur Handlung.
- level-02-aufbruch.png: Der Aufbruch – Du hast angefangen, etwas zu verändern.
- level-03-rhythmus.png: Der Rhythmus – Du findest deinen eigenen Takt.
- level-04-antrieb.png: Der Antrieb – Aus einzelnen Handlungen entsteht Beständigkeit.
- level-05-ritual.png: Das Ritual – Dein Ziel bekommt einen festen Platz im Alltag.
- level-06-wurzeln.png: Die Verwurzelung – Was einst eine Entscheidung war, beginnt Wurzeln zu schlagen.
- level-07-flow.png: Die Selbstverständlichkeit – Was früher Überwindung kostete, fällt dir leichter.
- level-08-einklang.png: Der Einklang – Dein Ziel fügt sich in dein Leben ein.
- level-09-verkoerperung.png: Die Verkörperung – Dein Handeln spiegelt wider, wer du sein möchtest.
- level-10-essenz.png: Die Essenz – Aus einem Ziel ist ein Teil deiner Identität geworden.
```
</details>

### Fähigkeiten

| Datei | Bedeutung | Hinweis |
|---|---|---|
| `skill-ausdauer.png` | Ausdauer (Laufen, Radfahren, Schwimmen) | auch für die Fähigkeits-Abzeichen in Bronze/Silber/Gold |
| `skill-kraft.png` | Kraft (Krafttraining, Klettern) | auch für die Fähigkeits-Abzeichen in Bronze/Silber/Gold |
| `skill-wissen.png` | Wissen (Lesen, Sprachen, Lernen) | auch für die Fähigkeits-Abzeichen in Bronze/Silber/Gold |
| `skill-fokus.png` | Fokus (Lernen, Schach, konzentriertes Arbeiten) | auch für die Fähigkeits-Abzeichen in Bronze/Silber/Gold |
| `skill-kreativitaet.png` | Kreativität (Musik, Malen, Schreiben) | auch für die Fähigkeits-Abzeichen in Bronze/Silber/Gold |
| `skill-achtsamkeit.png` | Achtsamkeit (Meditation, Journaling) | auch für die Fähigkeits-Abzeichen in Bronze/Silber/Gold |
| `skill-balance.png` | Balance (Yoga, Spaziergänge, Erholung) | auch für die Fähigkeits-Abzeichen in Bronze/Silber/Gold |
| `skill-disziplin.png` | Disziplin (Regelmäßige Routinen) | auch für die Fähigkeits-Abzeichen in Bronze/Silber/Gold |
| `skill-selbstreflexion.png` | Selbstreflexion (Tagebuch, Wochenreflexion) | auch für die Fähigkeits-Abzeichen in Bronze/Silber/Gold |
| `skill-verbundenheit.png` | Verbundenheit (Freundschaften, Familie) | auch für die Fähigkeits-Abzeichen in Bronze/Silber/Gold |
| `skill-geschicklichkeit.png` | Geschicklichkeit (Instrumente, Handwerk) | auch für die Fähigkeits-Abzeichen in Bronze/Silber/Gold |
| `skill-entdeckergeist.png` | Entdeckergeist (Reisen, neue Hobbys) | auch für die Fähigkeits-Abzeichen in Bronze/Silber/Gold |

<details><summary>Als Liste zum Kopieren</summary>

```
- skill-ausdauer.png: Ausdauer (Laufen, Radfahren, Schwimmen)
- skill-kraft.png: Kraft (Krafttraining, Klettern)
- skill-wissen.png: Wissen (Lesen, Sprachen, Lernen)
- skill-fokus.png: Fokus (Lernen, Schach, konzentriertes Arbeiten)
- skill-kreativitaet.png: Kreativität (Musik, Malen, Schreiben)
- skill-achtsamkeit.png: Achtsamkeit (Meditation, Journaling)
- skill-balance.png: Balance (Yoga, Spaziergänge, Erholung)
- skill-disziplin.png: Disziplin (Regelmäßige Routinen)
- skill-selbstreflexion.png: Selbstreflexion (Tagebuch, Wochenreflexion)
- skill-verbundenheit.png: Verbundenheit (Freundschaften, Familie)
- skill-geschicklichkeit.png: Geschicklichkeit (Instrumente, Handwerk)
- skill-entdeckergeist.png: Entdeckergeist (Reisen, neue Hobbys)
```
</details>

### Klassen

| Datei | Bedeutung | Hinweis |
|---|---|---|
| `klasse-kaempfer.png` | Der Kämpfer – Stärke & Willenskraft | Farbe in der App #d9735b |
| `klasse-wanderer.png` | Der Wanderer – Freiheit & Entdeckung | Farbe in der App #7fae7a |
| `klasse-kuenstler.png` | Der Künstler – Ausdruck & Vorstellungskraft | Farbe in der App #b48ad6 |
| `klasse-weiser.png` | Der Weise – Wissen & Erkenntnis | Farbe in der App #d2a85a |
| `klasse-moench.png` | Der Mönch – Ruhe & Bewusstsein | Farbe in der App #5fb59b |
| `klasse-architekt.png` | Der Architekt – Struktur & Zielstrebigkeit | Farbe in der App #6f97d6 |
| `klasse-hueter.png` | Der Hüter – Fürsorge & Verbundenheit | Farbe in der App #d97f98 |
| `klasse-alchemist.png` | Der Alchemist – Neugier & Verwandlung | Farbe in der App #9d8ee6 |
| `klasse-handwerker.png` | Der Handwerksmeister – Präzision & Hingabe | Farbe in der App #c98d5e |
| `klasse-wegbereiter.png` | Der Wegbereiter – Mut & Entwicklung | Farbe in der App #4fa3a8 |
| `klasse-traeumer.png` | Der Träumer – Inspiration & Innenwelt | Farbe in der App #8f97e0 |
| `klasse-harmonist.png` | Der Ausgeglichene – Harmonie & Lebensqualität | Farbe in der App #86b88d |

<details><summary>Als Liste zum Kopieren</summary>

```
- klasse-kaempfer.png: Der Kämpfer – Stärke & Willenskraft
- klasse-wanderer.png: Der Wanderer – Freiheit & Entdeckung
- klasse-kuenstler.png: Der Künstler – Ausdruck & Vorstellungskraft
- klasse-weiser.png: Der Weise – Wissen & Erkenntnis
- klasse-moench.png: Der Mönch – Ruhe & Bewusstsein
- klasse-architekt.png: Der Architekt – Struktur & Zielstrebigkeit
- klasse-hueter.png: Der Hüter – Fürsorge & Verbundenheit
- klasse-alchemist.png: Der Alchemist – Neugier & Verwandlung
- klasse-handwerker.png: Der Handwerksmeister – Präzision & Hingabe
- klasse-wegbereiter.png: Der Wegbereiter – Mut & Entwicklung
- klasse-traeumer.png: Der Träumer – Inspiration & Innenwelt
- klasse-harmonist.png: Der Ausgeglichene – Harmonie & Lebensqualität
```
</details>

### Seltene Klassen

| Datei | Bedeutung | Hinweis |
|---|---|---|
| `klasse-philosoph-krieger.png` | Der Philosoph-Krieger – Körperliche Stärke trifft auf geistige Tiefe. | Mischung aus Der Kämpfer + Der Weise |
| `klasse-zen-krieger.png` | Der Zen-Krieger – Disziplin, Kraft und innere Ruhe. | Mischung aus Der Kämpfer + Der Mönch |
| `klasse-renaissance.png` | Die Renaissance-Seele – Kreativität und Wissen in außergewöhnlicher Verbindung. | Mischung aus Der Künstler + Der Weise |
| `klasse-seelenhueter.png` | Der Seelenhüter – Emotionale Tiefe und menschliche Verbundenheit. | Mischung aus Der Hüter + Der Träumer |
| `klasse-schoepfer.png` | Der Schöpfer – Handwerkliches Können trifft auf kreative Vision. | Mischung aus Der Handwerksmeister + Der Künstler |
| `klasse-stiller-entdecker.png` | Der stille Entdecker – Die äußere Welt entdecken und innerlich wachsen. | Mischung aus Der Wanderer + Der Mönch |
| `klasse-visionaer.png` | Der visionäre Architekt – Aus Vorstellungskraft entsteht Wirklichkeit. | Mischung aus Der Künstler + Der Architekt |
| `klasse-universalgelehrter.png` | Der Universalgelehrte – Vielseitigkeit als besondere Stärke. | eigene Klasse |
| `klasse-immergruen.png` | Der Immergrüne – Nachhaltiges Wachstum statt kurzfristiger Höchstleistung. | eigene Klasse |
| `klasse-aufsteigender.png` | Der Aufsteigende – Ein Charakter, der sich immer wieder neu entwickelt. | eigene Klasse |

<details><summary>Als Liste zum Kopieren</summary>

```
- klasse-philosoph-krieger.png: Der Philosoph-Krieger – Körperliche Stärke trifft auf geistige Tiefe.
- klasse-zen-krieger.png: Der Zen-Krieger – Disziplin, Kraft und innere Ruhe.
- klasse-renaissance.png: Die Renaissance-Seele – Kreativität und Wissen in außergewöhnlicher Verbindung.
- klasse-seelenhueter.png: Der Seelenhüter – Emotionale Tiefe und menschliche Verbundenheit.
- klasse-schoepfer.png: Der Schöpfer – Handwerkliches Können trifft auf kreative Vision.
- klasse-stiller-entdecker.png: Der stille Entdecker – Die äußere Welt entdecken und innerlich wachsen.
- klasse-visionaer.png: Der visionäre Architekt – Aus Vorstellungskraft entsteht Wirklichkeit.
- klasse-universalgelehrter.png: Der Universalgelehrte – Vielseitigkeit als besondere Stärke.
- klasse-immergruen.png: Der Immergrüne – Nachhaltiges Wachstum statt kurzfristiger Höchstleistung.
- klasse-aufsteigender.png: Der Aufsteigende – Ein Charakter, der sich immer wieder neu entwickelt.
```
</details>

### Abzeichen

| Datei | Bedeutung | Hinweis |
|---|---|---|
| `abzeichen-first-step.png` | Erster Schritt – Erste Aktivität | jetzt: schritte |
| `abzeichen-on-fire.png` | Feuer gefangen – 4 erfolgreiche Wochen mit einem Ziel | jetzt: antrieb |
| `abzeichen-steady-soul.png` | Fester Anker – 10 erfolgreiche Wochen mit einem Ziel | jetzt: anker |
| `abzeichen-deep-roots.png` | Tiefe Wurzeln – 26 erfolgreiche Wochen (ein halbes Jahr) | jetzt: baum |
| `abzeichen-full-circle.png` | Ein voller Kreis – Ein Jahr mit einem Ziel | jetzt: sonne |
| `abzeichen-timeless.png` | Zeitlos – Zwei Jahre mit einem Ziel | jetzt: flow |
| `abzeichen-pathfinder.png` | Eigener Weg – Erstes Ziel selbst festgelegt | jetzt: kompass |
| `abzeichen-explorer.png` | Neues Terrain – Ein zweites Hobby begonnen | jetzt: feder |
| `abzeichen-phoenix.png` | Phönix – Nach mindestens 14 Tagen Pause zurückgekehrt | jetzt: phoenix |
| `abzeichen-the-balance.png` | Drei Welten – 3 Lebensbereiche in einer Woche gepflegt | jetzt: balance |
| `abzeichen-inner-peace.png` | Innerer Frieden – 30 Achtsamkeits-Aktivitäten | jetzt: achtsamkeit |
| `abzeichen-creative-mind.png` | Kreativer Kopf – 30 kreative Aktivitäten | jetzt: kreativitaet |
| `abzeichen-curious-soul.png` | Neugierige Seele – 30 Lern-Aktivitäten | jetzt: wissen |
| `abzeichen-self-care.png` | Selbstfürsorge – 10 bewusste Erholungs-Aktivitäten | jetzt: herz |
| `abzeichen-architect.png` | Baumeister – 5 Ziele auf Level 5 gebracht | jetzt: krone |
| `abzeichen-woche-7.png` | Volle Woche – 7 Aktivitäten in einer Woche | jetzt: kalender |
| `abzeichen-std-10.png` | Zehn Stunden – 10 Stunden Zeit für dich | jetzt: sanduhr |
| `abzeichen-std-50.png` | Fünfzig Stunden – 50 Stunden Zeit für dich | jetzt: sanduhr |
| `abzeichen-std-100.png` | Hundert Stunden – 100 Stunden Zeit für dich | jetzt: sanduhr |
| `abzeichen-km-10.png` | Erste Zehn – 10 km insgesamt | jetzt: flagge |
| `abzeichen-km-42.png` | Marathon-Distanz – 42,2 km insgesamt | jetzt: flagge |
| `abzeichen-km-100.png` | Hundert Kilometer – 100 km insgesamt | jetzt: flagge |
| `abzeichen-km-500.png` | Fünfhundert Kilometer – 500 km insgesamt | jetzt: flagge |

<details><summary>Als Liste zum Kopieren</summary>

```
- abzeichen-first-step.png: Erster Schritt – Erste Aktivität
- abzeichen-on-fire.png: Feuer gefangen – 4 erfolgreiche Wochen mit einem Ziel
- abzeichen-steady-soul.png: Fester Anker – 10 erfolgreiche Wochen mit einem Ziel
- abzeichen-deep-roots.png: Tiefe Wurzeln – 26 erfolgreiche Wochen (ein halbes Jahr)
- abzeichen-full-circle.png: Ein voller Kreis – Ein Jahr mit einem Ziel
- abzeichen-timeless.png: Zeitlos – Zwei Jahre mit einem Ziel
- abzeichen-pathfinder.png: Eigener Weg – Erstes Ziel selbst festgelegt
- abzeichen-explorer.png: Neues Terrain – Ein zweites Hobby begonnen
- abzeichen-phoenix.png: Phönix – Nach mindestens 14 Tagen Pause zurückgekehrt
- abzeichen-the-balance.png: Drei Welten – 3 Lebensbereiche in einer Woche gepflegt
- abzeichen-inner-peace.png: Innerer Frieden – 30 Achtsamkeits-Aktivitäten
- abzeichen-creative-mind.png: Kreativer Kopf – 30 kreative Aktivitäten
- abzeichen-curious-soul.png: Neugierige Seele – 30 Lern-Aktivitäten
- abzeichen-self-care.png: Selbstfürsorge – 10 bewusste Erholungs-Aktivitäten
- abzeichen-architect.png: Baumeister – 5 Ziele auf Level 5 gebracht
- abzeichen-woche-7.png: Volle Woche – 7 Aktivitäten in einer Woche
- abzeichen-std-10.png: Zehn Stunden – 10 Stunden Zeit für dich
- abzeichen-std-50.png: Fünfzig Stunden – 50 Stunden Zeit für dich
- abzeichen-std-100.png: Hundert Stunden – 100 Stunden Zeit für dich
- abzeichen-km-10.png: Erste Zehn – 10 km insgesamt
- abzeichen-km-42.png: Marathon-Distanz – 42,2 km insgesamt
- abzeichen-km-100.png: Hundert Kilometer – 100 km insgesamt
- abzeichen-km-500.png: Fünfhundert Kilometer – 500 km insgesamt
```
</details>

### Ziele

| Datei | Bedeutung | Hinweis |
|---|---|---|
| `ziel-laufen.png` | Laufen |  |
| `ziel-rad.png` | Radfahren |  |
| `ziel-schwimmen.png` | Schwimmen |  |
| `ziel-kraft.png` | Krafttraining |  |
| `ziel-yoga.png` | Yoga |  |
| `ziel-lotus.png` | Meditation |  |
| `ziel-gipfel.png` | Wandern |  |
| `ziel-buch.png` | Lesen |  |
| `ziel-sprache.png` | Sprachen |  |
| `ziel-geschicklichkeit.png` | Musik |  |
| `ziel-pinsel.png` | Malen |  |
| `ziel-stift.png` | Schreiben |  |
| `ziel-kamera.png` | Fotografie |  |
| `ziel-kochen.png` | Kochen |  |
| `ziel-pflanze.png` | Garten |  |
| `ziel-code.png` | Programmieren |  |
| `ziel-verbundenheit.png` | Freunde & Familie |  |
| `ziel-herz.png` | Selbstfürsorge |  |
| `ziel-mond.png` | Schlaf |  |
| `ziel-funke.png` | Sonstiges |  |
| `ziel-hammer.png` | Handwerk |  |
| `ziel-fokus.png` | Schach |  |
| `ziel-wissen.png` | Lernen & Kurse |  |
| `ziel-schild.png` | Ehrenamt |  |
| `ziel-balance.png` | Digital Detox |  |
| `ziel-kompass.png` | Neues ausprobieren |  |

<details><summary>Als Liste zum Kopieren</summary>

```
- ziel-laufen.png: Laufen
- ziel-rad.png: Radfahren
- ziel-schwimmen.png: Schwimmen
- ziel-kraft.png: Krafttraining
- ziel-yoga.png: Yoga
- ziel-lotus.png: Meditation
- ziel-gipfel.png: Wandern
- ziel-buch.png: Lesen
- ziel-sprache.png: Sprachen
- ziel-geschicklichkeit.png: Musik
- ziel-pinsel.png: Malen
- ziel-stift.png: Schreiben
- ziel-kamera.png: Fotografie
- ziel-kochen.png: Kochen
- ziel-pflanze.png: Garten
- ziel-code.png: Programmieren
- ziel-verbundenheit.png: Freunde & Familie
- ziel-herz.png: Selbstfürsorge
- ziel-mond.png: Schlaf
- ziel-funke.png: Sonstiges
- ziel-hammer.png: Handwerk
- ziel-fokus.png: Schach
- ziel-wissen.png: Lernen & Kurse
- ziel-schild.png: Ehrenamt
- ziel-balance.png: Digital Detox
- ziel-kompass.png: Neues ausprobieren
```
</details>

### Lebensbereiche

| Datei | Bedeutung | Hinweis |
|---|---|---|
| `bereich-ausdauer.png` | Bewegung |  |
| `bereich-kraft.png` | Kraft |  |
| `bereich-kreativitaet.png` | Kreativität |  |
| `bereich-lotus.png` | Achtsamkeit |  |
| `bereich-buch.png` | Wissen |  |
| `bereich-verbundenheit.png` | Menschen |  |
| `bereich-mond.png` | Erholung |  |
| `bereich-herz.png` | Gesundheit |  |
| `bereich-gipfel.png` | Abenteuer |  |
| `bereich-hammer.png` | Handwerk |  |
| `bereich-pflanze.png` | Natur |  |
| `bereich-zirkel.png` | Struktur |  |
| `bereich-geschicklichkeit.png` | Musik |  |
| `bereich-kompass.png` | Entdecken |  |
| `bereich-sonne.png` | Lebensfreude |  |
| `bereich-stern.png` | Sonstiges |  |

<details><summary>Als Liste zum Kopieren</summary>

```
- bereich-ausdauer.png: Bewegung
- bereich-kraft.png: Kraft
- bereich-kreativitaet.png: Kreativität
- bereich-lotus.png: Achtsamkeit
- bereich-buch.png: Wissen
- bereich-verbundenheit.png: Menschen
- bereich-mond.png: Erholung
- bereich-herz.png: Gesundheit
- bereich-gipfel.png: Abenteuer
- bereich-hammer.png: Handwerk
- bereich-pflanze.png: Natur
- bereich-zirkel.png: Struktur
- bereich-geschicklichkeit.png: Musik
- bereich-kompass.png: Entdecken
- bereich-sonne.png: Lebensfreude
- bereich-stern.png: Sonstiges
```
</details>

### Oberfläche

| Datei | Bedeutung | Hinweis |
|---|---|---|
| `ui-schloss.png` | Schloss (gesperrt) |  |
| `ui-reise.png` | Kompass – Link „Meine Reise“ |  |
| `ui-person.png` | Person – Mitte der Mindmap vor der Klassen-Enthüllung |  |

<details><summary>Als Liste zum Kopieren</summary>

```
- ui-schloss.png: Schloss (gesperrt)
- ui-reise.png: Kompass – Link „Meine Reise“
- ui-person.png: Person – Mitte der Mindmap vor der Klassen-Enthüllung
```
</details>

## 5. Mindmap

**Meine Empfehlung:** Knoten, Linien und Fortschrittsringe bleiben als Vektorgrafik in der App. Sie werden je Lebensbereich eingefärbt, zeigen den Fortschritt als Ring und bleiben beim Zoomen (bis 3×) scharf. Fertige Bilder für die Knoten würden unscharf und ließen sich nicht einfärben.

Was du gestalten kannst und was ich dann umsetze:

| Was | Format | Wofür |
|---|---|---|
| **Entwurf / Moodboard** der Mindmap | Bild oder Screenshot, gern mit Pfeilen und Notizen | Ich baue das Aussehen in Vektorgrafik nach (Formen, Linien, Glanz, Abstände) |
| Hintergrund-Textur dunkel | PNG 1024 × 1024, nahtlos kachelbar, sehr dunkel (#16191e), dezent (Sterne, Papier, feine Karte) | Hintergrund hinter der Mindmap |
| Hintergrund-Textur hell | wie oben, hell (#f6f4ef) | helles Design |
| Mitte („Du“) | nutzt die Klassen-Icons | – |
| Lebensbereich-Knoten | nutzt die Lebensbereich-Icons | – |

Prompt für die Textur:

```
Nahtlos kachelbare Hintergrundtextur, 1024 × 1024 px, sehr dunkel (#16191e), sehr dezent:
feine Sternenkarte mit zarten Verbindungslinien, leichtes Papierkorn, kein Text, keine hellen Flecken,
Kontrast so gering, dass helle Schrift darauf gut lesbar bleibt.
```

## 6. Texte (`docs/inhalte.csv`)

Spalten: `typ, schluessel, name, gruppe, bedingung_oder_bisheriger_text` (nicht ändern) und `beschreibung, zitat` (ausfüllen).
`schluessel` nicht ändern – darüber ordne ich die Texte zu.

Prompt für ChatGPT:

```
Hier ist eine CSV-Datei mit allen Leveln, Rängen, Fähigkeiten, Klassen, Abzeichen und Lebensbereichen
einer persönlichen Entwicklungs-App (Deutsch, Du-Form). Fülle für jede Zeile:
- beschreibung: 2–3 Sätze, motivierend, ruhig, ohne Floskeln und ohne Ausrufezeichen; erklärt, was es bedeutet
  und warum es wertvoll ist. Bei gesperrten Abzeichen soll Neugier entstehen.
- zitat: optional, ein kurzer eigener Satz (keine berühmten Zitate), max. 12 Wörter.
Ändere die anderen Spalten nicht. Gib die komplette CSV zurück.
```
