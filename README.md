# Karteikarten

Eigene Karteikarten-App für iPad, iPhone und PC: Handschrift mit Apple Pencil, Bilder, LaTeX, verknüpfte Karten, Farbcodes, Smart-Lernen mit FSRS wie in Anki, Einschätzen 1–10, Statistik, Claude als Lerncoach, Import aus GoodNotes (PDF) und Anki.

**App öffnen:** https://yannickwiesner.github.io/Flashcards/

Wie die App selbst funktioniert und wie du Sync (Supabase) und Claude einrichtest, steht in der [ANLEITUNG.md](ANLEITUNG.md). Diese README erklärt, wie du den Code über Git und GitHub verwaltest.

---

## Wie das Zusammenspiel funktioniert

```
Dein PC (Ordner Karteikarten)  --git push-->  GitHub (Repo Flashcards)  --GitHub Pages-->  App-Adresse für alle Geräte
```

- **Git** speichert die Versionen deiner App-Dateien auf deinem PC.
- **GitHub** ist die Online-Kopie davon.
- **GitHub Pages** macht aus dem Repo eine Webseite. Über diese Adresse öffnen iPad, iPhone und PC die App.
- **Deine Karten** liegen *nicht* auf GitHub. Sie liegen auf jedem Gerät und werden über Supabase abgeglichen (siehe ANLEITUNG). Git ist nur für den Code der App da.

---

## Einmalige Einrichtung (schon erledigt, falls du das hier auf GitHub liest)

In der Eingabeaufforderung (cmd):

```
git --version
```
Prüft, ob Git installiert ist. Falls nicht: `winget install Git.Git`, danach die cmd neu öffnen.

```
git config --global user.name "Yannick Wiesner"
git config --global user.email "deine@mail.de"
```
Sagt Git, wer die Änderungen macht. Das ist nur einmal pro PC nötig.

```
cd C:\Users\yanni\projecte\Karteikarten
git init
git add .
git commit -m "Karteikarten-App"
git branch -M main
git remote add origin https://github.com/YannickWiesner/Flashcards.git
git push -u origin main
```

| Befehl | Was er macht |
|---|---|
| `cd …` | wechselt in den App-Ordner |
| `git init` | macht den Ordner zu einem Git-Projekt (legt den versteckten Ordner `.git` an) |
| `git add .` | merkt alle Dateien für die nächste Version vor |
| `git commit -m "…"` | speichert die vorgemerkten Dateien als Version mit Beschreibung |
| `git branch -M main` | nennt den Hauptzweig `main` (den nutzt GitHub Pages) |
| `git remote add origin …` | legt fest, wohin hochgeladen wird; `origin` ist der Kurzname für die GitHub-Adresse |
| `git push -u origin main` | lädt alles zu GitHub hoch; `-u` merkt sich das Ziel, danach reicht `git push` |

**GitHub Pages einschalten (einmalig im Browser):**
Repo → **Settings** → **Pages** → Source „Deploy from a branch“ → Branch **main**, Ordner **/ (root)** → **Save**. Nach 1–2 Minuten ist die App unter der Adresse oben erreichbar. Das Repo muss dafür öffentlich sein. Das ist unbedenklich: Im Code stecken weder Karten noch dein Claude-Schlüssel.

---

## Alltag: eine neue Version hochladen

Immer wenn sich Dateien im Ordner geändert haben (z. B. eine neue `index.html` von Claude):

```
cd C:\Users\yanni\projecte\Karteikarten
git add .
git commit -m "kurze Beschreibung, z. B. Farbfilter verbessert"
git push
```

Nach etwa einer Minute ist die neue Version online. Auf iPad und iPhone die App **einmal komplett schließen** (vom unteren Rand hochwischen und die App wegwischen) und neu öffnen. Beim ersten Start lädt sie die neue Version.

---

## Nützliche Befehle

| Befehl | Wofür |
|---|---|
| `git status` | zeigt, welche Dateien geändert und noch nicht hochgeladen sind |
| `git log --oneline` | Liste aller gespeicherten Versionen |
| `git diff` | zeigt die Änderungen seit der letzten Version |
| `git pull` | holt den Stand von GitHub, falls du dort direkt etwas geändert hast |
| `git restore index.html` | verwirft deine noch nicht gespeicherten Änderungen an einer Datei |

**Zu einer alten Version zurück** (wenn ein Update kaputt ist):

```
git log --oneline
git revert HEAD
git push
```
`git revert HEAD` nimmt die letzte Version zurück, indem es eine neue „Rückgängig“-Version anlegt. Dabei geht nichts verloren. Danach mit `git push` hochladen.

---

## Wenn etwas schiefgeht

- **`rejected … fetch first`** beim Push: Auf GitHub gibt es etwas, das du lokal nicht hast (z. B. eine im Browser erstellte README). Lösung:
  ```
  git pull origin main --allow-unrelated-histories --no-edit
  git push
  ```
- **`remote origin already exists`**: Die Verbindung ist schon eingerichtet, den Befehl einfach überspringen.
- **`nothing to commit`**: Seit der letzten Version hat sich nichts geändert, es gibt nichts hochzuladen.
- **Anmeldefenster beim Push**: Mit dem GitHub-Konto anmelden. Windows merkt sich das danach.
- **App zeigt alte Version**: App komplett schließen und neu öffnen. Notfalls in Safari die Seite neu laden.
- **Seite zeigt 404**: GitHub Pages ist noch nicht eingeschaltet, oder es dauert noch 1–2 Minuten.

---

## Dateien

| Datei | Inhalt |
|---|---|
| `index.html` | die komplette App |
| `sw.js` | Offline-Funktion (speichert die App auf dem Gerät zwischen) |
| `manifest.webmanifest`, `*.png` | Name und Symbol für den Home-Bildschirm |
| `lib/` | Bibliotheken für Anki- und PDF-Import und für Formeln |
| `ANLEITUNG.md` | Bedienung, Sync- und Claude-Einrichtung |
| `ARCHITEKTUR.md` | wie die App technisch aufgebaut ist (Sprachen, Aufbau, Sync, Lernalgorithmus) |
