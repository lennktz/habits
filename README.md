# Habits – Habit-Tracker als PWA

Eine kleine Web-App zum Abhaken von Gewohnheiten, mit einer einfachen To-do-Liste. Sie lässt sich auf dem Handy zum Homebildschirm hinzufügen, startet dann ohne Browserleiste wie eine normale App und funktioniert offline. Alle Daten bleiben auf deinem Gerät, es gibt weder Konto noch Server.

## Dateien

| Datei | Zweck |
|---|---|
| `index.html` | Grundgerüst der App |
| `styles.css` | Design (hell/dunkel automatisch) |
| `app.js` | Die gesamte Logik |
| `sw.js` | Service Worker: sorgt für den Offline-Betrieb |
| `manifest.webmanifest` | Name, Farben und Icons für die Installation |
| `icons/` | App-Icons (Android, iPhone, Favicon) |

Es gibt keinen Build-Schritt. Die Dateien werden genau so hochgeladen, wie sie hier liegen.

## Lokal ausprobieren

Service Worker funktionieren nur über `http://localhost` oder HTTPS, nicht per Doppelklick auf `index.html`.

```bash
cd habit-tracker
python3 -m http.server 8080
# dann im Browser: http://localhost:8080
```

## Veröffentlichen mit GitHub Pages (kostenlos, mit HTTPS)

1. Erstelle auf **github.com** ein kostenloses Konto, falls du noch keins hast.
2. Klicke oben rechts auf **+ → New repository**.
   - Repository name: z. B. `habits`
   - Sichtbarkeit: **Public** (GitHub Pages ist für öffentliche Repos kostenlos. Deine Habit-Daten sind trotzdem privat, denn sie liegen nur auf deinem Handy.)
   - Klicke auf **Create repository**.
3. Klicke auf der neuen, leeren Seite auf den Link **„uploading an existing file“**.
4. Ziehe **den Inhalt** des Ordners `habit-tracker` ins Browserfenster, also `index.html`, `app.js`, `styles.css`, `sw.js`, `manifest.webmanifest`, `README.md` und den Ordner `icons`. Wichtig: `index.html` muss ganz oben im Repo liegen und nicht in einem Unterordner.
5. Klicke unten auf **Commit changes**.
6. Öffne im Repo **Settings → Pages** (in der linken Spalte).
   - Unter „Build and deployment“ → Source: **Deploy from a branch**
   - Branch: **main**, Ordner: **/ (root)** → **Save**
7. Warte 1–2 Minuten und lade die Seite neu. Oben erscheint dann
   **„Your site is live at https://DEIN-NAME.github.io/habits/“**.

Diese Adresse öffnest du auf dem Handy.

### Später etwas ändern

Lade die geänderten Dateien wieder über **Add file → Upload files** hoch. Die installierte App holt sich die neue Version im Hintergrund selbst. Spätestens beim zweiten Öffnen nach dem Update ist sie da.

## Zum Homebildschirm hinzufügen

### iPhone / iPad (Safari)
1. Öffne die Adresse in **Safari**.
2. Tippe unten auf **Teilen** (Quadrat mit Pfeil nach oben).
3. Scrolle nach unten und tippe auf **„Zum Home-Bildschirm“**. Prüfe, dass **„Als Web-App öffnen“** eingeschaltet ist, falls diese Option angezeigt wird.
4. Tippe auf **Hinzufügen**.

Hinweis: Die App auf dem Homebildschirm hat einen eigenen Speicher, getrennt von Safari. Lege deine Habits deshalb in der installierten App an.

### Android (Chrome)
1. Öffne die Adresse in **Chrome**.
2. Tippe auf **⋮ (Menü) → „App installieren“** oder **„Zum Startbildschirm hinzufügen“**. Manchmal schlägt Chrome das auch unten von selbst vor.
3. Bestätige mit **Installieren**.

## Bedienung

- **Abhaken:** Tippe auf den Habit.
- **Bearbeiten, Verschieben, Löschen:** Drücke lange auf den Habit (am Computer: Rechtsklick).
- **Verlauf:** Tippe auf einen vergangenen Tag, um ihn nachträglich abzuhaken oder abzuwählen.
- **To-dos:** Tippe oben ins Feld und bestätige mit „Fertig“ oder **+**. Tippen hakt ein To-do ab, dann wandert es nach „Erledigt“. Lange drücken öffnet Bearbeiten und Löschen; nach dem Löschen kannst du es im Hinweis unten rückgängig machen.
- **Zahl am App-Icon:** Unter Zahnrad → „App-Icon“ einschalten. Das App-Icon zeigt dann die Anzahl offener To-dos (iPhone: ab iOS 16.4, nur in der installierten App).
- **Backup:** Über das Zahnrad → **Daten exportieren**. Auf dem iPhone öffnet sich das Teilen-Menü, dort wählst du **„In Dateien sichern“**. Mit **Daten importieren** spielst du ein Backup wieder ein. Dabei werden die aktuellen Daten ersetzt.

## Wie gerechnet wird

- Alle Daten werden in **lokaler Zeit** berechnet. Der neue Tag beginnt also um Mitternacht deiner Zeitzone, auch bei der Umstellung auf Sommer- oder Winterzeit.
- Die Wochen beginnen am **Montag**.
- **Streak:** Er zählt die Tage in Folge. Ist heute noch nicht abgehakt, zählt er bis gestern und bleibt bis Mitternacht bestehen.
- **Erfolgsquote:** Sie gilt für die angezeigten 8 Wochen ab dem Tag, an dem der Habit angelegt wurde. Heute zählt erst mit, wenn der Habit abgehakt ist.
