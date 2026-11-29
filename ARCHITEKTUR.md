# Karteikarten-App: technischer Aufbau

Diese Datei erklärt, **wie die App gebaut ist**: welche Sprachen und Bibliotheken sie nutzt, wie die Daten gespeichert und synchronisiert werden, wie der Lernalgorithmus funktioniert und warum die Entscheidungen so gefallen sind. Am Ende stehen typische Fragen aus einem Bewerbungsgespräch mit passenden Antworten.

---

## 1. Kurz erklärt (für den Einstieg im Gespräch)

> „Ich habe eine Karteikarten-App als **Progressive Web App** gebaut. Sie läuft im Browser auf iPad, iPhone und PC, funktioniert komplett offline und synchronisiert sich über **Supabase**, sobald Internet da ist. Gelernt wird mit **FSRS**, dem Spaced-Repetition-Algorithmus, den auch Anki nutzt, und mit einem eigenen Modus, in dem man Karten von 1 bis 10 einschätzt und die App sich selbst sortiert. Über die **Claude-API** kann man Handschrift in LaTeX umwandeln und sich von einer KI abfragen lassen. Anki-Stapel lassen sich samt Lernstand importieren, dafür lese ich die SQLite-Datenbank direkt im Browser aus.“

---

## 2. Technik auf einen Blick

| Bereich | Technik | Wofür |
|---|---|---|
| Sprache | **JavaScript** (ES2020+), **HTML**, **CSS** | die ganze App, ohne Framework |
| App-Form | **PWA** (Web-App-Manifest + Service Worker) | Installation auf dem Home-Bildschirm, offline nutzbar |
| Lokaler Speicher | **IndexedDB** (Browser-Datenbank) | Stapel, Karten, Statistik, Sync-Warteschlange |
| Kleine Einstellungen | **localStorage** | API-Schlüssel, Sync-Anmeldung, Farbfilter |
| Server / Sync | **Supabase** (PostgreSQL + REST-API + Auth) | Abgleich zwischen den Geräten |
| Datenbanksprache | **SQL** (PostgreSQL) | Tabelle, Zugriffsregeln (Row Level Security), Trigger |
| KI | **Anthropic Claude API** (Messages API mit Tool Use und Bildern) | Handschrift → LaTeX, Lern-Chat |
| Hosting | **GitHub Pages**, Versionsverwaltung mit **Git** | App-Adresse für alle Geräte |
| Formeln | **KaTeX** | LaTeX schnell im Browser setzen |
| PDF-Import | **pdf.js** (Mozilla) | GoodNotes-PDFs seitenweise in Bilder umwandeln |
| Anki-Import | **JSZip**, **sql.js**, **fzstd** | .apkg entpacken (ZIP), SQLite-Datenbank lesen, Zstandard entpacken |

Es gibt **keinen Build-Schritt** (kein npm, kein Bundler). Die Bibliotheken liegen fertig in `lib/` und werden erst geladen, wenn sie gebraucht werden (z. B. pdf.js nur beim PDF-Import).

---

## 3. Gesamtbild

```
 iPad / iPhone / PC (Browser bzw. Home-Bildschirm-App)
 ┌───────────────────────────────────────────────────────────┐
 │ index.html  ── Oberfläche (HTML/CSS) + Logik (JavaScript) │
 │     │                                                     │
 │     ├── IndexedDB: decks · cards · meta · outbox          │
 │     ├── Service Worker (sw.js): App-Dateien im Cache      │
 │     └── lib/: KaTeX, pdf.js, JSZip, sql.js, fzstd         │
 └──────┬───────────────────────────────┬────────────────────┘
        │ HTTPS (REST + JWT)            │ HTTPS (direkt aus dem Browser)
        ▼                               ▼
 Supabase (PostgreSQL)            Anthropic Claude API
 Tabelle kk_items, RLS            Transkription, Lern-Chat mit Werkzeugen

 GitHub Pages liefert nur den Code aus. Die Karten liegen nie auf GitHub.
```

---

## 4. Dateien

| Datei | Inhalt |
|---|---|
| `index.html` | die komplette App: CSS oben, HTML-Ansichten in der Mitte, JavaScript unten |
| `sw.js` | Service Worker: speichert die App-Dateien zwischen, damit sie offline startet |
| `manifest.webmanifest`, Icons | Name, Farbe und Symbol für den Home-Bildschirm |
| `lib/` | Bibliotheken (lokal, damit auch offline alles geht) |
| `README.md` | Git/GitHub-Ablauf |
| `ANLEITUNG.md` | Bedienung |
| `ARCHITEKTUR.md` | diese Datei |

### Aufbau von `index.html`

Die Oberfläche besteht aus mehreren `<section>`-Ansichten (`v-home`, `v-deck`, `v-edit`, `v-learn`, `v-chat`, `v-set`, `v-stats`, `v-sort`). Die Funktion `show(name)` blendet genau eine davon ein. Das ist ein einfacher **Single-Page-App-Ansatz** ohne Router.

Das JavaScript ist in Abschnitte gegliedert (im Code mit `/* ---------- … ---------- */` markiert):

1. **Hilfsfunktionen**: `$` (querySelector), `uid()`, `esc()` gegen HTML-Einschleusung, Datumshilfen
2. **Speicher**: IndexedDB öffnen, `save()` und `remove()`. Jede Änderung wird gespeichert **und** für den Sync vorgemerkt
3. **Datenmodell**: Stapel, Karten, Verknüpfungen (`unitsOf`), Lern-Einheiten (`itemUnits`)
4. **Lern-Engine**: FSRS (`fsrsNext`), Bewertung (`applyGrade`), Statistik-Protokoll
5. **Darstellung**: Karten zeichnen (`mountFace`), Handschrift auf `<canvas>`, Lückentext (`clozeHTML`), Bild-Verdeckung (`placeMasks`)
6. **Ansichten**: Startseite, Stapel, Sortierliste mit Drag & Drop, Editor mit Stift-Eingabe
7. **Lernen**: Modi Alle / Nicht gekonnte / Schwächste zuerst / Smart, Wischgesten, Rückgängig
8. **Claude**: API-Aufruf, Transkription, Chat mit Werkzeugen (`TOOLS`, `runTool`)
9. **Import/Export**: CSV, Bilder/PDF, Anki (.apkg), Backup (JSON), Text-Export
10. **Synchronisation**: Supabase-Anmeldung, `pull()`, `push()`
11. **Start**: Daten laden, alte Lernstände umrechnen, Service Worker registrieren

---

## 5. Datenmodell

Alles wird als JSON-Objekt gespeichert. Eine Karte sieht vereinfacht so aus:

```json
{
  "id": "lq2k9x3abc12",
  "deckId": "lq2k8f1xyz99",
  "order": 3,
  "title": "Satz von Rolle",
  "colors": ["blue"],
  "front": { "text": "Satz von Rolle", "img": null, "ink": [] },
  "back":  { "text": "Ist $f$ stetig …", "img": null, "ink": [ { "c": "#141821", "w": 0.004, "p": [0.12, 0.40, 0.5] } ] },
  "linkGroup": "lq2k9x3grp1",
  "reverse": false,
  "known": true,
  "score": 6,
  "susp": false,
  "srs": { "s": 12.4, "d": 5.1, "state": "review", "ivl": 12, "due": 1796083200000, "last": 1795046400000, "reps": 4, "lapses": 1 },
  "_u": 1795861515940
}
```

- **Handschrift** (`ink`) sind Striche aus Punkten `[x, y, Druck, …]`. Die Koordinaten sind **relativ** (0–1). So sieht die Karte auf iPhone und iPad gleich aus, egal wie groß der Bildschirm ist.
- **Bilder** werden verkleinert und als Data-URL (JPEG) direkt in der Karte gespeichert. Das ist einfach und synchronisiert ohne extra Dateispeicher, kostet aber Platz.
- **Verknüpfte Karten** teilen sich eine `linkGroup` und werden beim Lernen immer zusammen abgefragt.
- **Lernstand**: `srs` für Smart lernen (vorwärts), `srsR` für die Rückwärtsrichtung, `score` für die Einschätzung 1–10, `known` für „kann ich / kann ich nicht“.
- **Statistik**: ein Datensatz pro Gerät und Tag (`st-<Gerät>-<Datum>`). Getrennt pro Gerät, damit sich zwei Geräte beim Sync nicht gegenseitig die Tageszahlen überschreiben.
- `_u` ist der Zeitstempel der letzten Änderung. Er ist zentral für den Sync.

---

## 6. Synchronisation (so funktioniert sie)

Das Prinzip heißt **Local-first mit Outbox**:

1. **Jede Änderung geht zuerst lokal** in die IndexedDB. Die App ist dadurch immer sofort schnell und funktioniert offline.
2. Gleichzeitig kommt ein Eintrag in die **Outbox** („Postausgang“): *Karte X wurde zum Zeitpunkt T geändert bzw. gelöscht.*
3. Drei Sekunden nach der letzten Änderung, beim Öffnen der App, beim Zurückkehren in die App und alle 90 Sekunden läuft `syncNow()`:
   - **Pull:** Hol alle Datensätze, die auf dem Server **seit dem letzten Abruf** geändert wurden (`server_at > zuletzt gesehen`, seitenweise je 100).
   - **Push:** Lade alle Outbox-Einträge per **Upsert** hoch (einfügen oder überschreiben, in Paketen bis 1,5 MB).
4. **Konflikte** löst die App nach **Last-Write-Wins**: Gewinnen tut die Änderung mit dem neueren `_u`-Zeitstempel. Eine noch nicht hochgeladene lokale Änderung wird nicht von älteren Server-Daten überschrieben.
5. **Löschen** wird als „Grabstein“ gespeichert (`deleted = true`), nicht wirklich entfernt. Nur so erfährt ein anderes Gerät, dass etwas gelöscht wurde.

### Auf dem Server

Eine einzige Tabelle `kk_items` (Spalten: `user_id`, `id`, `kind`, `data` als JSONB, `deleted`, `updated_at`, `server_at`).

- **Row Level Security (RLS):** Die Datenbank selbst prüft bei jeder Abfrage `auth.uid() = user_id`. Jeder sieht nur seine eigenen Karten, auch wenn der öffentliche Schlüssel im Code steht.
- Ein **Trigger** setzt `server_at` bei jedem Schreiben auf die Serverzeit. Nach dieser Spalte holen sich die Geräte die Änderungen. So spielt es keine Rolle, wenn die Uhr eines Geräts falsch geht.
- **Anmeldung** über Supabase Auth (E-Mail + Passwort). Die App bekommt ein **JWT** (Zugangstoken), das sie vor Ablauf mit dem Refresh-Token erneuert.

**Warum eine generische Tabelle mit JSON statt vieler Tabellen?** Neue Felder (z. B. `score` oder `srsR`) brauchen keine Datenbank-Änderung. Für eine App mit einem Nutzer und einigen tausend Karten ist das schnell genug.

---

## 7. Lernalgorithmen

### Smart lernen: FSRS-5

FSRS (Free Spaced Repetition Scheduler) beschreibt jede Karte mit drei Größen:

- **Stabilität S**: nach wie vielen Tagen du die Karte mit 90 % Wahrscheinlichkeit noch weißt
- **Schwierigkeit D** (1–10)
- **Abrufwahrscheinlichkeit R** nach t Tagen: `R = (1 + 19/81 · t/S)^(-0,5)`

Nach jeder Bewertung (Nochmal / Schwer / Gut / Einfach) berechnet die App mit den 19 Standard-Parametern von FSRS-5 ein neues S und D. Das nächste Intervall ist so gewählt, dass R genau auf die gewünschte Quote fällt (Standard 90 %, einstellbar). Dazu kommt, wie bei Anki:

- **Lernschritte in Minuten** (z. B. 1 und 10 Minuten) für neue und vergessene Karten. Während einer Lernrunde kommen solche Karten zeitgesteuert wieder (`L.learn`-Warteschlange).
- **Fuzz**: Intervalle ab 3 Tagen werden leicht zufällig gestreut, damit nicht alle Karten am selben Tag fällig werden.
- **Tageslimits** für neue Karten und Wiederholungen, **Problemkarten** (oft vergessen), **Geschwister-Regel** (Vorwärts und Rückwärts nicht am selben Tag).
- **Migration:** Die frühere Version nutzte SM-2 (Intervall + „Ease“). Beim Start werden alte Lernstände einmalig in FSRS-Werte umgerechnet, damit nichts verloren geht.

### Schwächste zuerst (eigener Modus)

- Man schätzt jede Karte von 1 bis 10 ein.
- Die Runde wird nach Einschätzung sortiert (niedrigste zuerst, bei Gleichstand die am längsten nicht geübte).
- Nach der Bewertung wird die Karte wieder eingereiht: Bei 1–3 kommt sie nach 3 Karten, bei 4–6 nach 8 Karten, höchstens dreimal. Ab 7 ist sie für diese Runde fertig.
- Der Modus ist bewusst **vom Smart-Plan getrennt**. Er eignet sich zum intensiven Üben vor einer Klausur, ohne die Langzeitplanung zu verfälschen.

---

## 8. Claude-Integration

- **Transkription:** Die Kartenseite (Bild + Handschrift) wird auf ein Canvas gezeichnet, als JPEG an Claude geschickt, die Antwort kommt als JSON `{title, content}` mit LaTeX zurück.
- **Lern-Chat mit Tool Use:** Claude bekommt Werkzeuge beschrieben (`list_cards`, `get_card`, `show_card`, `create_cards`, `update_card`, `grade_card`, `reorder_cards`, `link_cards`). Die App führt eine **Agenten-Schleife** aus: Anfrage senden → möchte Claude ein Werkzeug nutzen, führt die App es lokal aus → Ergebnis zurückschicken → bis Claude fertig ist (höchstens 14 Runden). So kann die KI Karten lesen und ändern, ohne direkten Datenbankzugriff zu haben.
- **Verlauf kürzen:** Ältere Bilder werden aus dem Verlauf entfernt, damit die Anfragen nicht immer größer und teurer werden.
- Der **API-Schlüssel** bleibt nur im localStorage des Geräts und wird nicht synchronisiert.

---

## 9. Import

- **Anki (.apkg):** Das ist ein ZIP-Archiv mit einer **SQLite-Datenbank**. Die App entpackt es mit JSZip und öffnet die Datenbank mit sql.js, also SQLite im Browser. Neue Anki-Versionen komprimieren mit Zstandard (fzstd) und speichern die Medienliste als Protobuf. Dafür gibt es einen kleinen eigenen Protobuf-Leser (`pbFields`). Gelesen werden `notes` (Inhalte), `cards` (Lernstand, Stapel, pausiert) und `decks` (Unterstapel → Ordner). Anki-Intervalle werden in FSRS-Werte umgerechnet. Wenn Anki schon FSRS nutzt, werden Stabilität und Schwierigkeit direkt übernommen.
- **GoodNotes (PDF):** pdf.js rendert jede Seite auf ein Canvas. Danach wird sie wahlweise geteilt (oben/unten, links/rechts, Seitenpaare) und weiße Ränder werden automatisch abgeschnitten.
- **CSV/TXT:** Das Trennzeichen (Tab, Semikolon, Komma) wird automatisch erkannt, Anführungszeichen werden korrekt behandelt.

---

## 10. Offline und PWA

Der Service Worker (`sw.js`) nutzt zwei Strategien:

- **Die Seite selbst: zuerst Netz, sonst Cache.** Ist Internet da, gibt es sofort die neueste Version, sonst startet die App aus dem Cache.
- **Bibliotheken und Icons: zuerst Cache.** Die ändern sich nicht, also schnell aus dem Speicher.
- Anfragen an Supabase und Claude werden **nie** zwischengespeichert.
- Bei einem Update erhöhe ich die Cache-Version (`karteikarten-v4`), dann räumt der Service Worker alte Caches auf.

---

## 11. Sicherheit

- **XSS-Schutz:** Fremdes HTML (aus Anki, aus der Zwischenablage, von der KI) läuft durch `sanitize()`. Die Funktion entfernt Skripte, Event-Handler (`onclick` …) und gefährliche Links. Nutzertext wird mit `esc()` maskiert.
- **Zugriffsschutz** liegt in der Datenbank (RLS), nicht im Frontend. Der öffentliche „Publishable Key“ darf deshalb im Code stehen.
- **Der Claude-Schlüssel** verlässt das Gerät nur in Richtung Anthropic.

---

## 12. Entscheidungen und Abwägungen

| Entscheidung | Warum | Nachteil |
|---|---|---|
| Kein Framework (kein React o. Ä.) | keine Abhängigkeiten, kein Build, lädt sofort, läuft offline | bei sehr großem Umfang unübersichtlicher als Komponenten |
| Eine Datei `index.html` | einfach zu deployen (GitHub Pages), einfach zu ersetzen | ca. 1.800 dichte Zeilen, schwerer zu reviewen |
| PWA statt App Store | ein Code für iPad, iPhone, PC; keine Apple-Gebühr | iOS-Einschränkungen (z. B. Push, Speichergrenzen) |
| IndexedDB statt nur localStorage | große Datenmengen (Bilder), asynchron | umständlichere API |
| Supabase | Postgres + Auth + REST fertig, kostenlos, RLS | pausiert kostenlose Projekte nach Inaktivität |
| Last-Write-Wins | einfach und robust für einen Nutzer | ändert man dieselbe Karte gleichzeitig auf zwei Geräten, gewinnt eine Version ganz |
| Bilder als Data-URL in der Karte | kein extra Dateispeicher nötig | größere Datensätze, langsamerer Sync |
| FSRS statt SM-2 | nachweislich weniger Wiederholungen bei gleicher Behaltensquote, Anki-Standard | Parameter sind Standardwerte, nicht auf den Nutzer optimiert |

---

## 13. Was ich als Nächstes verbessern würde

- Code in **Module** aufteilen und auf **TypeScript** umstellen (Typsicherheit für das Datenmodell)
- **Automatisierte Tests**, v. a. für FSRS und den Sync (Konfliktfälle)
- **Feldweises Zusammenführen** statt Last-Write-Wins
- **FSRS-Parameter aus der eigenen Lernhistorie optimieren** (wie Ankis „Optimieren“-Knopf). Dafür müsste jede einzelne Bewertung gespeichert werden, nicht nur Tageszahlen.
- Bilder in **Supabase Storage** statt in den Kartendaten
- Den Claude-Schlüssel über einen kleinen **Server-Proxy** (Edge Function) schützen, statt ihn im Browser zu halten

---

## 14. Typische Fragen im Gespräch

**„Warum eine Web-App und keine native App?“**
Ein Code für alle Geräte, kein App Store, Updates mit `git push`. Durch PWA-Technik fühlt sie sich trotzdem wie eine App an und läuft offline.

**„Wie stellst du sicher, dass nichts verloren geht, wenn man offline ist?“**
Alles wird zuerst lokal gespeichert, Änderungen stehen in einer Outbox und werden erst daraus gelöscht, wenn der Server sie bestätigt hat. Fällt das Netz mitten im Hochladen aus, bleibt der Eintrag stehen und wird beim nächsten Mal erneut gesendet. Das Upsert ist idempotent: Doppelt senden schadet nicht.

**„Was passiert bei Konflikten?“**
Last-Write-Wins über Zeitstempel. Für einen einzelnen Nutzer ist das in der Praxis ausreichend. Die bekannte Schwäche und die Lösung (feldweises Merge) kann ich benennen.

**„Wie ist das abgesichert, wenn der Schlüssel im Code steht?“**
Der Schlüssel identifiziert nur das Projekt. Die Berechtigung prüft die Datenbank per Row Level Security anhand des JWT des angemeldeten Nutzers.

**„Wie funktioniert der Lernalgorithmus?“**
FSRS modelliert die Vergessenskurve pro Karte mit Stabilität und Schwierigkeit und plant die nächste Wiederholung genau dann, wenn die Abrufwahrscheinlichkeit auf das Ziel (z. B. 90 %) fällt. Das passt gut zum Studium: Es ist im Kern Wahrscheinlichkeitsrechnung und Optimierung.

**„Was war technisch am schwierigsten?“**
Zum Beispiel der Anki-Import (verschiedene Dateiformatversionen, SQLite im Browser, Zstandard, Protobuf) oder die Stift-Eingabe mit Druckstärke und Handballen-Erkennung („Nur Pencil“).

**„Wie hast du KI eingesetzt?“**
Zwei Ebenen: in der App selbst (Claude per API mit Tool Use) und beim Entwickeln. **Sag hier ehrlich, dass der Code mit Claude als Programmier-Assistent entstanden ist** und was dein Teil war: Anforderungen, Bedienkonzept, Architektur-Entscheidungen, Testen, Fehlersuche und das Verständnis, das du mit dieser Datei zeigst. Das kommt in Gesprächen in der Regel gut an, wenn du die Entscheidungen erklären kannst. Es wirkt schlecht, wenn erst auf Nachfrage herauskommt, dass eine KI den Code geschrieben hat.
