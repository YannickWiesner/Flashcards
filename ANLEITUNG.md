# Karteikarten-App – Anleitung

Die App ist eine Web-App (PWA). Sie läuft im Safari auf iPad und iPhone, lässt sich wie eine normale App auf den Home-Bildschirm legen und funktioniert offline. Mit Sync gleicht sie sich zwischen deinen Geräten ab, sobald Internet da ist.

## 1. Auf iPad/iPhone bringen

Die App muss einmal über eine https-Adresse erreichbar sein.

**Variante A – Netlify Drop (ca. 1 Minute)**
1. Am PC <https://app.netlify.com/drop> öffnen.
2. Den ganzen Ordner `Karteikarten` auf die Seite ziehen.
3. Du bekommst eine Adresse wie `https://irgendwas.netlify.app`. Mit kostenlosem Konto bleibt sie dauerhaft bestehen (ohne Konto wird sie nach einiger Zeit gelöscht).

**Variante B – GitHub Pages (dauerhaft)**
1. Neues Repository auf GitHub anlegen, alle Dateien aus diesem Ordner hochladen.
2. Settings → Pages → Branch `main` → Save.
3. Adresse: `https://<dein-name>.github.io/<repo-name>/`

**Auf dem iPad/iPhone:** Adresse in **Safari** öffnen → Teilen → **„Zum Home-Bildschirm“**. Ab jetzt über das Symbol starten.

> Die Home-Bildschirm-App hat einen eigenen Speicher, getrennt vom Safari-Tab. Mit eingerichtetem Sync ist das egal, sonst immer die Home-Bildschirm-App benutzen.

**Updates:** Wenn du eine neue Version hochlädst, die App einmal schließen und neu öffnen.

## 2. Synchronisation

**Bereits eingerichtet:** Supabase-Projekt „Karteikarten“, Projekt-URL und Publishable Key sind in der App hinterlegt. Du musst auf jedem Gerät nur noch unter **Einstellungen → Synchronisation** E-Mail und Passwort eingeben: auf dem ersten Gerät **„Konto erstellen“**, auf allen weiteren **„Anmelden“**.

Die folgenden Schritte brauchst du nur, falls du einmal ein neues Supabase-Projekt anlegen willst (dann URL und Key in den Einstellungen überschreiben).

### Neues Supabase-Projekt einrichten (ca. 5 Minuten, kostenlos)

Die App speichert alles auf dem Gerät und funktioniert offline. Änderungen werden vorgemerkt und hochgeladen, sobald Internet da ist. Andere Geräte holen sie sich beim Öffnen, beim Zurückkehren in die App und alle 90 Sekunden ab.

1. Auf <https://supabase.com> ein kostenloses Konto anlegen → **New project** (Name egal, Region z. B. Frankfurt, Datenbank-Passwort merken).
2. Im Projekt links **SQL Editor** → **New query** → den SQL-Text aus der App einfügen (Einstellungen → Synchronisation → „SQL für die Supabase-Einrichtung“ → „SQL kopieren“, steht auch unten) → **Run**.
3. Links **Project Settings → API** (bzw. „API Keys“): **Project URL** und den **Publishable key** (oder „anon public“) kopieren.
4. Optional, damit du keine Bestätigungs-Mail brauchst: **Authentication → Sign In / Providers → Email → „Confirm email“** ausschalten.
5. In der App: **Einstellungen → Synchronisation**: URL und Key eintragen, E-Mail und Passwort wählen → **Konto erstellen** (danach ggf. Mail bestätigen und **Anmelden**).
6. Auf jedem weiteren Gerät: dieselbe URL, derselbe Key, **Anmelden** mit derselben E-Mail.

Oben auf der Startseite siehst du den Status: „Sync ✓“, „Sync · 3“ (3 Änderungen ausstehend), „Offline · 3“ oder „Sync !“ (Fehler – antippen für Details).

Hinweis: Kostenlose Supabase-Projekte werden nach ca. einer Woche ohne Nutzung pausiert. Dann im Supabase-Dashboard auf „Restore“ klicken – deine Daten bleiben erhalten, und lokal funktioniert die App sowieso weiter.

```sql
create table if not exists public.kk_items (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null,
  kind text not null,
  data jsonb,
  deleted boolean not null default false,
  updated_at bigint not null,
  server_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);
alter table public.kk_items enable row level security;
drop policy if exists "eigene Daten" on public.kk_items;
create policy "eigene Daten" on public.kk_items for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists kk_items_sync on public.kk_items (user_id, server_at);
create or replace function public.kk_touch() returns trigger language plpgsql as $$
begin new.server_at := clock_timestamp(); return new; end $$;
drop trigger if exists kk_touch on public.kk_items;
create trigger kk_touch before insert or update on public.kk_items
  for each row execute function public.kk_touch();
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.kk_items to authenticated;
```

## 3. Claude (KI) einrichten

Für **Handschrift → LaTeX** und **Mit Claude lernen**.

1. Auf <https://console.anthropic.com> ein Konto anlegen, etwas Guthaben aufladen (5 € reichen lange), unter **API Keys** einen Schlüssel erstellen.
2. In der App: **Einstellungen → Claude** → Schlüssel einfügen → **Verbindung testen**.
3. Modell: *Sonnet 5.5* ist der gute Mittelweg. *Opus 5.5* liest schwierige Handschrift am besten, ist aber teurer. *Haiku 5.5* ist am günstigsten.

Der Schlüssel bleibt nur auf dem jeweiligen Gerät gespeichert (wird nicht synchronisiert) – auf jedem Gerät einmal eintragen.

## 4. Karten erstellen

- **+ Karte** öffnet den Editor. Oben zwischen Vorder- und Rückseite wechseln.
- **Stift / Marker / Radierer**: mit dem Apple Pencil schreiben. Sobald der Pencil erkannt wird, zeichnet nur noch der Stift („Nur Pencil“ schaltet um).
- **Text**: tippen, Formeln mit `$a^2+b^2=c^2$` bzw. `$$ … $$`. Im Editor siehst du den LaTeX-Code, beim Lernen wird er schön gesetzt.
- **Bild**: Foto aus der Mediathek oder direkt mit der Kamera.
- **KI → LaTeX**: wandelt die Handschrift bzw. das Foto der aktuellen Seite in Text mit LaTeX um. **Original zurück** macht es rückgängig.
- **Titel** und **Farben** direkt unter der Werkzeugleiste.
- **Speichern & nächste Karte** mit Häkchen *„Mit vorheriger Karte verknüpfen“* – z. B. für Satz und Beweis.

## 5. Farbcodes und Filter

- Farben im Editor antippen, oder im Stapel **Auswählen** → Karten antippen → **Farbe**. Eine Karte kann mehrere Farben haben.
- Den Farben eigene Namen geben: **Einstellungen → Farbcodes** (z. B. Blau = „Klausur 1“).
- Im Stapel oben bei **„Lernen mit:“** eine oder mehrere Farben antippen. Dann gelten **alle Modi** nur für diese Karten – in deiner Reihenfolge, im Shuffle, im Smart-Modus und auch im Claude-Chat.

## 6. Reihenfolge festlegen

Im Stapel **Reihenfolge festlegen**: Liste mit den Titeln aller Karten. Am Griff ≡ ziehen zum Verschieben, Titel antippen zum Umbenennen. Über **Sortieren** geht es automatisch: wie angelegt, nach Titel, nach Farbe oder umgekehrt.

## 7. Verknüpfen

Im Stapel **Auswählen** → Karten antippen → **Verknüpfen**. Verknüpfte Karten (farbiger Rand, Ketten-Symbol) kommen in **jedem** Modus direkt nacheinander, auch im Shuffle, im Smart-Modus und beim Farbfilter (passt eine Karte zum Filter, kommt die ganze Gruppe mit).

## 8. Lernmodi

| Modus | Was passiert |
|---|---|
| **Alle Karten** | Reihenfolge oder Shuffle, wischen: rechts = kann ich, links = kann ich nicht |
| **Nur nicht gekonnte** | nur Karten, die noch nicht auf „kann ich“ stehen |
| **Schwächste zuerst** | Du schätzt jede Karte von **1 (kann ich gar nicht) bis 10 (sitzt perfekt)** ein. Die App sortiert automatisch: niedrige Einschätzungen zuerst. Karten mit 1–3 kommen nach 3 Karten wieder, 4–6 nach 8 Karten, bis sie sitzen. „Nur schwache (1–6)“ übt gezielt die Lücken. |
| **Smart lernen** | Spaced Repetition mit **FSRS**, dem Algorithmus, den auch Anki heute nutzt (Nochmal / Schwer / Gut / Einfach). Neue und vergessene Karten kommen nach Minuten wieder (Lernschritte), danach in Tagen. Unter den Knöpfen steht, wann die Karte wiederkommt. |
| **Mit Claude lernen** | Chat: Claude fragt dich ab, erklärt, legt Karten an, trägt Ergebnisse ein |

Antippen dreht die Karte um. „Zurück“ nimmt die letzte Bewertung zurück. Am PC: Leertaste = umdrehen, 1–4 (Smart) bzw. 1–9 und 0 (Einschätzung) = bewerten, E = bearbeiten.

**Antwort eintippen:** Häkchen „Antwort vor dem Umdrehen eintippen“ im Stapel. Nach dem Umdrehen siehst du Wort für Wort, was gestimmt hat (grün), was gefehlt hat (rot) und was falsch war (durchgestrichen).

**Menü ⋯ beim Lernen:** Karte bearbeiten, vorlesen, Farbe markieren, **bis morgen zurückstellen**, **pausieren** (kommt nicht mehr dran, bis du es aufhebst), Lernstand vergessen, löschen.

## 8a. Smart lernen einstellen

Im Stapel bei Smart lernen auf **Optionen**:
- **Neue Karten pro Tag** und **höchstens Wiederholungen pro Tag**.
- **Wie viel willst du behalten?** 90 % ist der Anki-Standard. Vor Klausuren 93–95 %, dann wiederholst du öfter.
- **Lernschritte** (Minuten), z. B. „1 10“: Eine neue Karte kommt nach 1 und nach 10 Minuten nochmal, danach am nächsten Tag.
- **Reihenfolge neuer Karten**: wie im Stapel oder zufällig.
- **Problemkarten**: Wenn du eine Karte z. B. 8-mal vergessen hast, wird sie markiert (oder auf Wunsch pausiert). Formulier sie um oder lass dir von Claude eine Eselsbrücke geben.
- „Für alle Stapel übernehmen“ setzt die Optionen überall gleich.

Vorwärts- und Rückwärtsrichtung derselben Karte kommen nicht am selben Tag (wie in Anki).

**Extra lernen** (neben „Optionen“): heute mehr neue Karten, **vorlernen** (was in den nächsten Tagen fällig wird), heute vergessene Karten üben, schwierigste Karten üben, zufällige Auswahl, nur bestimmte Farben. Die Übungsrunden ändern deinen Smart-Plan nicht.

## 8b. Suchen, Status, Sortieren

- Im Stapel über der Kartenliste: **Suchfeld** und Status-Filter (Neu, Heute fällig, Lernphase, Kann ich nicht, Schwach 1–4, Problemkarten, Pausiert, Rückwärts).
- Auf der Startseite **Suchen** durchsucht alle Stapel.
- **Auswählen** → *Pausieren an/aus*, *Rückwärts an/aus*, *Verschieben* in einen anderen Stapel, *Lernstand zurücksetzen*.
- **Reihenfolge festlegen → Sortieren**: zusätzlich *nach Einschätzung (schwächste zuerst)*, *oft vergessene zuerst*, *fällige zuerst*. Verknüpfte Karten bleiben dabei zusammen.

## 8c. Besondere Kartentypen

- **Lückentext:** Im Editor Werkzeug *Text*, Wort markieren → **[…] Lücke**. Beim Lernen steht dort „[…]“, auf der Rückseite wird es aufgedeckt. Nochmal antippen (Cursor in der Lücke) entfernt die Lücke. Anki-Schreibweise `{{c1::Wort}}` geht auch.
- **Bild verdecken:** Bild einfügen, Werkzeug **Verdecken**, Rechtecke über die Stellen ziehen, die abgefragt werden sollen (z. B. Beschriftungen eines Diagramms). Antippen löscht ein Rechteck. Auf der Rückseite sind die Stellen rot umrandet aufgedeckt.
- **Auch rückwärts abfragen:** Häkchen unten im Editor. Die Karte wird dann auch Rückseite → Vorderseite abgefragt, mit eigenem Lernstand.

## 8d. Ordner und Statistik

- **Ordner** (wie Unterstapel in Anki): im Stapel *Mehr → In Ordner einsortieren*. Auf der Startseite gibt es pro Ordner **Ordner lernen**, oben **Alles lernen** für alles Fällige.
- **Statistik** (Startseite oder im Stapel): heute gelernt, Serie, Erinnerungsquote, Zeit pro Karte, Kartenstatus, fällige Karten der nächsten 30 Tage, Lernkalender und die am häufigsten vergessenen Karten (antippen zum Bearbeiten).

## 9. Importieren

**Importieren** auf der Startseite oder im Stapel unter **Mehr**.

- **GoodNotes**: Notizbuch bzw. Lernkarten als **PDF** exportieren (Teilen → Exportieren → PDF) und beim Import die Aufteilung wählen (Seitenpaare, oben/unten, links/rechts, nur Vorderseiten). Mit Häkchen **„Handschrift per KI umwandeln“** werden die Karten gleich in Text + LaTeX verwandelt (Originale bleiben gespeichert). Das geht auch später: **Auswählen → KI → LaTeX**.
- **Anki**: *Datei → Exportieren → „Anki-Stapel (.apkg)“*. Text, Bilder, Lückentexte und Rückwärtskarten werden übernommen. Optional auch der **Lernstand** (Fälligkeiten, Intervalle, pausierte Karten) und die **Unterstapel** (aus „Mathe::Analysis“ wird Stapel „Analysis“ im Ordner „Mathe“).
- **Bilder** (mehrere auf einmal), **CSV/TXT** (`Vorderseite;Rückseite` pro Zeile).

## 10. Backup

Zusätzlich zum Sync: **Einstellungen → Backup speichern** sichert alles als Datei (z. B. in iCloud Drive). Einzelne Stapel: *Mehr → Als Textdatei exportieren* (lässt sich in Anki oder Excel öffnen, enthält nur den Text).

## Dateien

- `index.html` – die ganze App
- `sw.js`, `manifest.webmanifest`, Icons – Offline-Betrieb und Home-Bildschirm
- `lib/` – Bibliotheken für Anki-/PDF-Import und Formeln (offline verfügbar)
