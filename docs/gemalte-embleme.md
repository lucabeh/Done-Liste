# Gemalte Embleme („krasser Look“) – Vorlage für ChatGPT

Die App hat drei Stufen von Emblemen:

1. **Linien-Symbole** (klein, überall) – fertig.
2. **Vektor-Embleme** mit Aura, Orbit, Lorbeer (Baum, Level-Pfad, Chronik, Charakter) – fertig, 4 KB pro Datei.
3. **Gemalte Embleme** wie in den Referenzkarten (Funke, Verwurzelung, Essenz, Zen-Krieger) – erscheinen auf der
   großen Freischaltkarte und im Detailfenster (dunkles Design). **Bisher gibt es nur diese 4.** Für alle anderen
   zeigt die App automatisch das Vektor-Emblem – sobald ein gemaltes Bild da ist, wird es verwendet.

## So bekomme ich die Bilder am besten

- **Nur das Emblem**, quadratisch, **1024 × 1024 px**, PNG – **ohne Text, ohne Kartenrahmen, ohne „Planit“-Logo**
  (Titel, Beschreibung, Seltenheit und Rauten setzt die App selbst darüber und darunter).
- Emblem mittig, füllt ca. 70 % der Fläche; Rand rundherum läuft in den dunklen Hintergrund aus
  (die App blendet die Ecken weich aus).
- Hintergrund dunkel (#10141a bis #141820), keine hellen Ecken.
- Dateiname exakt wie in der Tabelle. Ich verkleinere auf 640 px WebP (≈ 15–50 KB pro Bild) – die Ladezeit bleibt klein,
  weil ein Bild nur beim jeweiligen Moment geladen wird.

## Prompt (pro Motiv die Zeile aus der Tabelle einsetzen)

```text
Erstelle ein einzelnes, quadratisches Emblem (1024×1024) im Stil eines hochwertigen Fantasy-Spiel-Abzeichens:
ein Sechseck-Rahmen aus leuchtenden, feinen Linien, innen ein gemaltes Motiv mit sanftem Glühen, zarte Sterne/Funken,
dezente Ornamente. Dunkler Hintergrund (#12161d), der zu den Rändern weich ausläuft.
KEIN Text, keine Zahlen außer wo angegeben, kein Logo, kein Kartenrahmen.
Stimmung: ruhig, erwachsen, edel – nicht kitschig.
Seltenheit bestimmt die Pracht: Gewöhnlich = schlicht, wenige Funken · Selten = feiner Doppelrahmen ·
Episch = Lorbeer seitlich, mehr Leuchten · Legendär = goldene Akzente, Strahlen · Mythisch = sehr prachtvoll, Orbit, viele Sterne.

Motiv: <Titel> – <Bedeutung>
Seltenheit: <Seltenheit>
Grundfarbe: <Grundfarbe>
Dateiname: <Datei>
```

Referenz zum Mitschicken: die vier Bilder aus `05-motion-referenzen` (gleiche Bildsprache).

## Noch offen (51 Motive, nach Wichtigkeit)

### Level (10)

| Datei | Titel | Bedeutung | Seltenheit | Grundfarbe |
|---|---|---|---|---|
| `level-02-aufbruch.png` | Level 2 · Der Aufbruch | Du hast angefangen, etwas zu verändern. | Gewöhnlich | #8CA5B9 |
| `level-03-rhythmus.png` | Level 3 · Der Rhythmus | Du findest deinen eigenen Takt. | Selten | #58A6AC |
| `level-04-antrieb.png` | Level 4 · Der Antrieb | Aus einzelnen Handlungen entsteht Beständigkeit. | Selten | #D99555 |
| `level-05-ritual.png` | Level 5 · Das Ritual | Dein Ziel bekommt einen festen Platz im Alltag. | Episch | #9B85CF |
| `level-07-flow.png` | Level 7 · Die Selbstverständlichkeit | Was früher Überwindung kostete, fällt dir leichter. | Legendär | #528FBF |
| `level-08-einklang.png` | Level 8 · Der Einklang | Dein Ziel fügt sich in dein Leben ein. | Legendär | #AE82C4 |
| `level-09-verkoerperung.png` | Level 9 · Die Verkörperung | Dein Handeln spiegelt wider, wer du sein möchtest. | Mythisch | #CEAA58 |

### Charakterklassen (12)

| Datei | Titel | Bedeutung | Seltenheit | Grundfarbe |
|---|---|---|---|---|
| `klasse-kaempfer.png` | Der Kämpfer | Stärke & Willenskraft – Grenzen sind da, um sie zu verschieben. | Selten | #CD7563 |
| `klasse-wanderer.png` | Der Wanderer | Freiheit & Entdeckung – Der Weg ist das Ziel. | Selten | #88A77B |
| `klasse-kuenstler.png` | Der Künstler | Ausdruck & Vorstellungskraft – Die Welt ist deine Leinwand. | Selten | #B18ACD |
| `klasse-weiser.png` | Der Weise | Wissen & Erkenntnis – Verstehen ist der Anfang von allem. | Selten | #C5A168 |
| `klasse-moench.png` | Der Mönch | Ruhe & Bewusstsein – In der Ruhe liegt die Kraft. | Selten | #79B5A5 |
| `klasse-architekt.png` | Der Architekt | Struktur & Zielstrebigkeit – Aus Ideen werden Pläne. | Selten | #819FCA |
| `klasse-hueter.png` | Der Hüter | Fürsorge & Verbundenheit – Gemeinsam wächst man weiter. | Selten | #CD939E |
| `klasse-alchemist.png` | Der Alchemist | Neugier & Verwandlung – Alles lässt sich neu verbinden. | Selten | #9B91D0 |
| `klasse-handwerker.png` | Der Handwerksmeister | Präzision & Hingabe – Meisterschaft ist Übung mit Hingabe. | Selten | #BD936F |
| `klasse-wegbereiter.png` | Der Wegbereiter | Mut & Entwicklung – Wachstum beginnt hinter der Komfortzone. | Selten | #659DA7 |
| `klasse-traeumer.png` | Der Träumer | Inspiration & Innenwelt – Jede Wirklichkeit war erst ein Traum. | Selten | #A3A0D4 |
| `klasse-harmonist.png` | Der Ausgeglichene | Harmonie & Lebensqualität – Nicht das Extreme, sondern das Erfüllte. | Selten | #88B79A |

### Seltene Klassen (10)

| Datei | Titel | Bedeutung | Seltenheit | Grundfarbe |
|---|---|---|---|---|
| `klasse-philosoph-krieger.png` | Der Philosoph-Krieger | Körperliche Stärke trifft auf geistige Tiefe. | Legendär | #C2A16C |
| `klasse-renaissance.png` | Die Renaissance-Seele | Kreativität und Wissen in außergewöhnlicher Verbindung. | Legendär | #AB91D0 |
| `klasse-seelenhueter.png` | Der Seelenhüter | Emotionale Tiefe und menschliche Verbundenheit. | Legendär | #CB92AE |
| `klasse-schoepfer.png` | Der Schöpfer | Handwerkliches Können trifft auf kreative Vision. | Legendär | #C69B73 |
| `klasse-stiller-entdecker.png` | Der stille Entdecker | Die äußere Welt entdecken und innerlich wachsen. | Legendär | #7DAC90 |
| `klasse-visionaer.png` | Der visionäre Architekt | Aus Vorstellungskraft entsteht Wirklichkeit. | Legendär | #829FCA |
| `klasse-universalgelehrter.png` | Der Universalgelehrte | Vielseitigkeit als besondere Stärke. | Mythisch | #C2AB76 |
| `klasse-immergruen.png` | Der Immergrüne | Nachhaltiges Wachstum statt kurzfristiger Höchstleistung. | Mythisch | #77A98B |
| `klasse-aufsteigender.png` | Der Aufsteigende | Ein Charakter, der sich immer wieder neu entwickelt. | Mythisch | #CCB577 |

### Abzeichen (23)

| Datei | Titel | Bedeutung | Seltenheit | Grundfarbe |
|---|---|---|---|---|
| `abzeichen-first-step.png` | Erster Schritt | Erste Aktivität | Gewöhnlich | #91A8BE |
| `abzeichen-on-fire.png` | Feuer gefangen | 4 erfolgreiche Wochen mit einem Ziel | Episch | #D99555 |
| `abzeichen-steady-soul.png` | Fester Anker | 10 erfolgreiche Wochen mit einem Ziel | Episch | #749CBB |
| `abzeichen-deep-roots.png` | Tiefe Wurzeln | 26 erfolgreiche Wochen (ein halbes Jahr) | Episch | #6E9E76 |
| `abzeichen-full-circle.png` | Ein voller Kreis | Ein Jahr mit einem Ziel | Legendär | #CAA650 |
| `abzeichen-timeless.png` | Zeitlos | Zwei Jahre mit einem Ziel | Legendär | #A28BC8 |
| `abzeichen-pathfinder.png` | Eigener Weg | Erstes Ziel selbst festgelegt | Gewöhnlich | #BFA15F |
| `abzeichen-explorer.png` | Neues Terrain | Ein zweites Hobby begonnen | Gewöhnlich | #87A6BF |
| `abzeichen-phoenix.png` | Phönix | Nach mindestens 14 Tagen Pause zurückgekehrt | Episch | #D78A69 |
| `abzeichen-the-balance.png` | Drei Welten | 3 Lebensbereiche in einer Woche gepflegt | Episch | #6FA5AE |
| `abzeichen-inner-peace.png` | Innerer Frieden | 30 Achtsamkeits-Aktivitäten | Episch | #8CAE91 |
| `abzeichen-creative-mind.png` | Kreativer Kopf | 30 kreative Aktivitäten | Episch | #A48DCD |
| `abzeichen-curious-soul.png` | Neugierige Seele | 30 Lern-Aktivitäten | Episch | #91A8CE |
| `abzeichen-self-care.png` | Selbstfürsorge | 10 bewusste Erholungs-Aktivitäten | Episch | #CE93AA |
| `abzeichen-architect.png` | Baumeister | 5 Ziele auf Level 5 gebracht | Legendär | #C4A267 |
| `abzeichen-woche-7.png` | Volle Woche | 7 Aktivitäten in einer Woche | Episch | #8CA5B9 |
| `abzeichen-std-10.png` | Zehn Stunden | 10 Stunden Zeit für dich | Gewöhnlich | #9EAFC3 |
| `abzeichen-std-50.png` | Fünfzig Stunden | 50 Stunden Zeit für dich | Episch | #B0A3D2 |
| `abzeichen-std-100.png` | Hundert Stunden | 100 Stunden Zeit für dich | Legendär | #D5B46C |
| `abzeichen-km-10.png` | Erste Zehn | 10 km insgesamt | Gewöhnlich | #8CA5B9 |
| `abzeichen-km-42.png` | Marathon-Distanz | 42,2 km insgesamt | Episch | #79B5A5 |
| `abzeichen-km-100.png` | Hundert Kilometer | 100 km insgesamt | Episch | #B0A3D2 |
| `abzeichen-km-500.png` | Fünfhundert Kilometer | 500 km insgesamt | Legendär | #D5B46C |
