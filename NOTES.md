# Notizen

## Anforderungen

Wortlaut unverändert aus `README.md` übernommen, mit ID versehen:

- **R1** - Eine Frage und jede einzelne Antwort dürfen jeweils höchstens 255 Zeichen lang sein.
- **R2** - Zu jeder Frage gehört mindestens eine Antwort; die Anzahl der Antworten ist nicht begrenzt.
- **R3** - Eine gestellte Frage muss **exakt** mit einer gespeicherten Frage übereinstimmen - keine unscharfe Suche.
- **R4** - Bei einer gespeicherten Frage werden alle Antworten in der eingegebenen Reihenfolge angezeigt, jeweils in einer eigenen Zeile.
- **R5** - Bei einer unbekannten Frage erscheint genau: `Die Antwort auf die Frage nach dem Leben, dem Universum und dem ganzen Rest ist 42.`
- **R6** - Über die Browseroberfläche können Fragen sowohl hinzugefügt als auch gestellt werden.

## Diskussion der Anforderungen & Annahmen

### R1 - Zeichenlimit (255 Zeichen)

- Unklar: Zählung nach Unicode-Codepoints, UTF-16-Code-Units oder Graphemclustern?
- *Annahme:* Zählung nach UTF-16-Code-Units (`string.Length`-Semantik im Backend bzw. `.length` in den Tests) - nicht nach Unicode-Codepoints, die bei Zeichen außerhalb der Basic Multilingual Plane (z. B. Emoji) abweichen würden.
- Unklar: Müssen Frontend und Backend exakt dieselbe Grenze durchsetzen?
- *Annahme:* Beide Ebenen sollen dieselbe Grenze durchsetzen; Abweichungen werden als Befund dokumentiert.

### R2 - mindestens eine Antwort, Anzahl unbegrenzt

- Bekannt (Code-Design): eine leere/nur aus Leerzeichen bestehende Antwort führt über die API zu `400` für die gesamte Anfrage.
- Bekannt (UI-Verhalten, getestet mit `"asdf\n   \nqwer"`): beim Hinzufügen über die UI wird eine leere Zeile im Antwortfeld bereits vor dem Request herausgefiltert und stillschweigend verworfen - kein Fehler, nur weniger Antworten als eingegeben.
- Diese Abweichung zwischen UI- und API-Verhalten erfordert Tests auf **beiden** Ebenen.

### R3 - exakte Übereinstimmung, keine unscharfe Suche

- Bekannt (Code-Design): Fragenvergleich ist **case-insensitive** (`StringComparer.OrdinalIgnoreCase`).
- Unklar, ob das der Kundenanforderung "exakt" entspricht.
- Unklar, was "exakt" darüber hinaus umfasst: führende/nachgestellte Leerzeichen, mehrfache innere Leerzeichen, Unicode-Normalisierung.
- *Annahme für die Testfälle:* strikte, zeichengenaue Übereinstimmung gilt als gewünschte Interpretation; jede Abweichung wird als Befund dokumentiert.

### R4 - Reihenfolge und eigene Zeile

- *Annahme:* "eigene Zeile" bedeutet, dass Antworten durch einen Zeilenumbruch voneinander getrennt sind. Visuelles Umbrechen einer einzelnen, langen Antwort über mehrere Zeilen (durch Kastenbreite) verletzt dies nicht.

### R5 - Standardtext bei unbekannter Frage

- Unklar: Wie verhält sich das System bei einer leeren oder nur aus Leerzeichen bestehenden **Frage**?
- *Annahme:* Dieser Randfall wird separat dokumentiert, nicht automatisch als Verletzung von R5 gewertet.

### R6 - Hinzufügen und Stellen über die Browseroberfläche

- Keine inhaltliche Mehrdeutigkeit identifiziert.

## Testplan

Die ID setzt sich aus der betroffenen Anforderung (`R1`-`R6`) und einer laufenden Nummer innerhalb dieser Anforderung zusammen (z. B. `R1.2` = zweiter Testfall zu R1). Testideen, die keiner einzelnen Anforderung, sondern dem allgemeinen API-Vertrag aus der README zugeordnet sind (Duplikat/unvollständige Anfrage), beginnen stattdessen mit `V` (für Vertrag).

Die Spalte "Erwartetes Verhalten" leitet sich ausschließlich aus den Anforderungen ab; Ursachen gefundener Abweichungen wurden zusätzlich im Code nachvollzogen und sind in `BUGS.md` dokumentiert.

| ID | Testidee | Ebene | Typ | Erwartetes Verhalten (laut Anforderung) | Anmerkung |
| --- | --- | --- | --- | --- | --- |
| `R1.1` | Frage (255 Z.) + Antwort (255 Z.) | API | positiv/boundary | `201` | |
| `R1.2` | Frage (256 Z.), Antwort gültig | API | negativ/boundary | `400` | |
| `R1.3` | Antwort (256 Z.), Frage gültig | API | negativ/boundary | `400` | |
| `R1.4` | Mehrere Antworten, eine davon 256 Z. | API | negativ/boundary | `400` (jede Antwort einzeln geprüft) | |
| `R1.5` | Frage (256 Z.) über Formular | UI | negativ/boundary | Fehleranzeige / keine Speicherung | |
| `R1.6` | Antwort (256 Z.) über Formular | UI | negativ/boundary | Fehleranzeige / keine Speicherung | |
| `R2.1` | `answers: []` | API | negativ | `400` | |
| `R2.2` | `answers`-Feld fehlt | API | negativ | `400` | |
| `R2.3` | Viele Antworten (z. B. 50) | API | positiv/boundary | `201`, alle über GET abrufbar | |
| `R2.4` | Gemischt: `["A", "   ", "B"]` | API | negativ | `400` (ganze Anfrage abgelehnt) | |
| `R2.5` | UI-Eingabe `"asdf\n   \nqwer"` | UI | Beobachtung (Abweichung dokumentieren) | laut R2 unklar spezifiziert - UI akzeptiert mit 2 Antworten, keine Fehlermeldung | |
| `R3.1` | GET mit exakt gespeichertem Text | API | positiv | korrekte Antworten | |
| `R3.2` | GET mit anderer Groß-/Kleinschreibung | API | negativ | "unbekannt" (42-Text) | |
| `R3.3` | GET mit zusätzlichem Leerzeichen (vor/nach) | API | negativ/boundary | "unbekannt" | |
| `R3.4` | GET mit doppeltem inneren Leerzeichen | API | negativ/boundary | "unbekannt" | |
| `R3.5` | Frage in anderer Groß-/Kleinschreibung über UI stellen | UI | negativ | 42-Text | |
| `R3.6` | POST gleiche Frage, andere Groß-/Kleinschreibung | API | negativ (laut Annahme sollte es *kein* Duplikat sein) | `201` (neue, andere Frage) | |
| `R4.1` | Frage mit Antworten in Reihenfolge Zebra, Mango, Apfel speichern & abfragen | API | positiv | `["Zebra","Mango","Apfel"]` in genau dieser Reihenfolge | |
| `R4.2` | Dieselbe Prüfung über die UI | UI | positiv | Listenelemente in Eingabereihenfolge | |
| `R4.3` | Antworten als separate Listenelemente | UI | positiv | Anzahl der Listenelemente entspricht Anzahl der Antworten. Eine Antwort je Listenelement; Inhalt durch R6.1, Reihenfolge durch R4.1/R4.2 abgedeckt | |
| `R5.1` | GET für nie gespeicherte Frage | API | positiv | exakter 42-Text | |
| `R5.2` | Frage stellen, die nie gespeichert wurde, über UI | UI | positiv | exakt derselbe Text, nichts Zusätzliches | |
| `R5.3` | Leere/Leerzeichen-Frage stellen | API/UI | Beobachtung (Randfall) | offen - nur Verhalten dokumentieren | |
| `R6.1` | Frage über UI hinzufügen, anschließend über UI stellen (nicht-alphabetische Antwortreihenfolge) | UI | positiv, End-to-End | korrekte Antworten erscheinen (Reihenfolge separat durch R4.1/R4.2 geprüft) | ergänzt bestehenden Test; Inhalt wird absichtlich reihenfolge-unabhängig verglichen, um nicht am bekannten R4-Fehler zu scheitern |
| `V1` | POST Duplikat derselben Frage | API | negativ | `409` | |
| `V2` | POST ohne `question`-Feld | API | negativ | `400` | |

## Dateistruktur der Tests

Eine Testdatei je Anforderung (`r1-length.spec.ts` bis `r6-ui-roundtrip.spec.ts`), `contract.spec.ts` für `V1`/`V2`, `helpers.ts` für gemeinsame Hilfsfunktionen; `questions.spec.ts` bleibt unverändert.

## Beobachtungen

Punkte, die beim Testen aufgefallen sind, aber keine Verletzung einer Anforderung (R1-R6) darstellen. Konkrete Anforderungsverletzungen stehen in `BUGS.md`, nicht hier.

### Windows-Pfad in playwright.config.ts (plattformübergreifender Befund)

`webServer` startete das Backend ursprünglich mit einem Windows-Pfad (`..\backend\QandA.Api`), der unter macOS/Linux nicht auflöst. Bereits behoben (Pfad auf `../backend/QandA.Api` geändert, siehe Commit `ea603fd`).

### Testisolation im bestehenden Basis-Test

- Der bereits vorhandene Test `speichert eine Frage und zeigt ihre Antworten an` (`questions.spec.ts`) verwendet einen festen Fragetext (`Was gibt es zum Mittagessen?`) statt eines pro Lauf eindeutigen Textes.
- Ursache: Das Backend hält Daten nur im Arbeitsspeicher, und `playwright.config.ts` setzt `reuseExistingServer: !process.env.CI`, wodurch ein bereits laufender Server wiederverwendet wird.
- Folge: Läuft die Suite mehrfach gegen denselben, nicht neu gestarteten Backend-Prozess, ist diese Frage schon gespeichert - der zweite `POST` liefert `409`, die Oberfläche zeigt die Fehlermeldung statt der Erfolgsmeldung, und der Test schlägt fehl, obwohl die Anwendung selbst korrekt arbeitet.
- Einordnung: kein Verstoß gegen eine Anforderung, sondern eine Schwäche im bestehenden Test selbst - entsprechend nicht in `BUGS.md`, sondern hier dokumentiert.
- Vermeidung: die neu hinzugefügten Tests verwenden durchgehend eindeutige Fragetexte (`uniqueQuestion`/`textOfLength` in `helpers.ts`), um genau dieses Problem zu vermeiden.

### R2: Unterschiedliches Verhalten von UI und API bei einer leeren Antwortzeile

Eine Antwortzeile, die nur aus Leerzeichen besteht, wird über die API (`POST` mit `answers` als Array) mit `400` für die gesamte Anfrage abgelehnt (`R2.4`), aber über die Oberfläche bereits vor dem Absenden stillschweigend herausgefiltert, ohne Fehlermeldung (`R2.5`). Beide Ergebnisse erfüllen R2 ("mindestens eine Antwort") weiterhin, daher kein Verstoß - aber ein bewusst zu dokumentierender Unterschied zwischen den beiden Ebenen.

### R5: Offener Randfall bei leerer/Leerzeichen-Frage

Eine Frage, die nur aus Leerzeichen besteht, wird mit `400 Bad Request` abgelehnt (`Program.cs:8`), statt wie eine unbekannte Frage behandelt zu werden (`R5.3`). R5 spezifiziert diesen Fall nicht; es handelt sich daher um eine dokumentierte Beobachtung, nicht um einen Fehler.

