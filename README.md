# Mathe-Dino

[Jetzt Mathe-Dino spielen](https://bojanis.github.io/MathBuddy/)

Mathe-Dino ist ein kostenloses Rechenspiel für die erste Klasse. Wähle eine Stufe und eine Übung. Mit **Weiter** setzt du die letzte Übung dieser Stufe fort. Jede der 32 Kombinationen hat einen eigenen Spielstand.

## Gemeinsam üben

Eine Runde besteht aus zehn Aufgaben. Es gibt kein Zeitlimit. Fragen wie „Wie hast du das herausgefunden?“ helfen Kindern, ihren Rechenweg zu erklären.

| Stufe | Zahlenraum | Ideen zum Üben |
|---|---|---|
| 1 | Bis 10 | Äpfel antippen und zählen. Wie viele bleiben übrig, wenn du zwei wegnimmst? |
| 2 | Bis 20 | Erst bis 10 ergänzen. Bei 8 + 5 rechnest du 8 + 2 und dann noch 3 dazu. |
| 3 | Bis 50 | In Zehnerschritten zählen. Was verändert sich, wenn 10 dazukommen? |
| 4 | Bis 100 | Erst die Zehner vergleichen, dann die Einer. Ganze Zehner dazuzählen und abziehen. |

Auf jeder Stufe stehen acht Übungen zur Wahl. Es gibt gemischte Aufgaben, Plus, Minus, Lücken zum Ausfüllen, Zahlenvergleiche, Zahlenfolgen, Sachaufgaben und das Bauen von Zahlen. Alle Stufen sind von Anfang an frei wählbar.

**Vorlesen** nutzt die deutsche Sprachausgabe des Geräts, sofern verfügbar. Über das Lautsprechersymbol lassen sich die Spieltöne ein- und ausschalten.

**Tipp** hilft beim nächsten Rechenschritt. Nach einem Tipp oder einem Fehlversuch bleibt der Lösungsweg nach der richtigen Antwort sichtbar. Das Kind kann ihn in Ruhe ansehen und dann auf **Weiter** tippen. Nach zwei weiteren Aufgaben kommt die Aufgabe noch einmal dran, gegebenenfalls in der nächsten Runde derselben Übung.

## Fortschritt ansehen

Tippe auf den Stern oben rechts. Die Übersicht zeigt für jede Übung die gesammelten Sterne und wie viele Aufgaben das Kind auf Anhieb ohne Tipp gelöst hat. Auch mit Hilfe gibt es einen Stern. Der Vorschlag zum Weiterüben zeigt die Übung mit dem bislang niedrigsten Anteil an sofort richtigen Antworten. Bei wenigen Aufgaben ist dieser Wert nur ein erster Anhaltspunkt.

Der Spielstand bleibt im selben Browserprofil auf derselben Website. Er wird weder zwischen Geräten noch zwischen der Vorschau, der öffentlichen Seite und der heruntergeladenen Datei synchronisiert. Wer die Websitedaten löscht, löscht auch den Spielstand. Manche Browser schränken das Speichern bei lokalen Dateien ein. Das Spiel fragt keine Namen ab und verwendet keine Analysedienste.

## Pädagogische Grundlagen

* Der [Praxisleitfaden für die Grundschule](https://ies.ed.gov/ncee/wwc/PracticeGuide/26) des What Works Clearinghouse gab Anregungen für die bildlichen Darstellungen, die Rechenhilfen und die Sachaufgaben.
* Die Beispiele von Illustrative Mathematics zum [Rechnen in der ersten Klasse](https://www.illustrativemathematics.org/content-standards/1/OA) und zum [Zehnersystem](https://www.illustrativemathematics.org/content-standards/1/NBT/C) zeigen den Übergang vom Rechnen bis 20 zu Aufgaben mit Zehnern und Einern. Die vier Spielstufen sind eine eigene Einteilung.
* Die Anwendungen des Math Learning Center zum [Zehnerfeld](https://www.mathlearningcenter.org/apps/number-frames) und zum [Zahlenstrahl](https://www.mathlearningcenter.org/apps/number-line) veranschaulichen Zahlengruppen und Rechenschritte. Mathe-Dino verwendet eigene Grafiken und erzeugt die Aufgaben im Browser.

## Technische Hinweise

Mit `python3 -m http.server 3000 --directory game` einen lokalen Webserver starten und http://localhost:3000/ aufrufen. GitHub Pages veröffentlicht das Hauptverzeichnis des Zweigs `main`. Die Startseite öffnet das Spiel direkt. Auch der bisherige Pfad `/MathBuddy/game/` bleibt erreichbar. Beide Adressen verwenden im selben Browser denselben Spielstand.

Nach Änderungen an `game/index.html` mit `python3 offline.py --startseite` die Startseite aktualisieren. Mit `python3 offline.py` entsteht die eigenständige Datei `Mathe-Dino.html`. Die mitgelieferte Schrift Fredoka steht unter der [SIL Open Font License](game/OFL.txt).

Mit `node tests/questions.cjs` die Aufgabenerzeugung prüfen. Bei laufendem Webserver und installiertem Playwright für Python sowie Chromium führt `python3 tests/browser.py` die Browsertests in einem eigenen, leeren Profil aus.
