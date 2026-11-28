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
| **Alle Karten** | Reihenfolge oder Shuffle |
| **Nur nicht gekonnte** | nur Karten, die noch nicht auf „kann ich“ stehen; Reihenfolge oder Shuffle |
| **Smart lernen** | Spaced Repetition wie bei Anki (Nochmal / Schwer / Gut / Einfach) |
| **Mit Claude lernen** | Chat: Claude fragt dich ab, erklärt, legt Karten an, trägt Ergebnisse ein |

Wischen: **rechts = kann ich**, **links = kann ich nicht** (im Smart-Modus: rechts = Gut, links = Nochmal). Antippen dreht die Karte um. „Zurück“ nimmt die letzte Entscheidung zurück.

**Mit Claude lernen** – Beispiele: „Frag mich die blauen Karten ab“, „Erstelle mir Karten aus diesem Foto“ (Foto anhängen), „Erklär mir den Beweis auf Karte 2 einfacher“, „Sortiere die Karten nach Kapiteln und verknüpfe Sätze mit ihren Beweisen“. Claude sieht auch deine handschriftlichen Karten. Ergebnisse aus dem Chat zählen wie im Smart-Modus.

## 9. Importieren

**Importieren** auf der Startseite oder im Stapel unter **Mehr**.

- **GoodNotes**: Notizbuch bzw. Lernkarten als **PDF** exportieren (Teilen → Exportieren → PDF) und beim Import die Aufteilung wählen (Seitenpaare, oben/unten, links/rechts, nur Vorderseiten). Mit Häkchen **„Handschrift per KI umwandeln“** werden die Karten gleich in Text + LaTeX verwandelt (Originale bleiben gespeichert). Das geht auch später: **Auswählen → KI → LaTeX**.
- **Anki**: *Datei → Exportieren → „Anki-Stapel (.apkg)“*. Text, Bilder und Lückentexte werden übernommen.
- **Bilder** (mehrere auf einmal), **CSV/TXT** (`Vorderseite;Rückseite` pro Zeile).

## 10. Backup

Zusätzlich zum Sync: **Einstellungen → Backup speichern** sichert alles als Datei (z. B. in iCloud Drive).

## Dateien

- `index.html` – die ganze App
- `sw.js`, `manifest.webmanifest`, Icons – Offline-Betrieb und Home-Bildschirm
- `lib/` – Bibliotheken für Anki-/PDF-Import und Formeln (offline verfügbar)
