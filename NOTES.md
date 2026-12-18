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

| ID | Testidee | Ebene | Typ | Erwartetes Verhalten (laut Anforderung) | Anmerkung |
| --- | --- | --- | --- | --- | --- |
| `R1.1` | Frage (255 Z.) + Antwort (255 Z.) | API | positiv/boundary | `201` | |
| `R1.2` | Frage (256 Z.), Antwort gültig | API | negativ/boundary | `400` | Bekannt: kein Längencheck im Backend vorhanden |
| `R1.3` | Antwort (256 Z.), Frage gültig | API | negativ/boundary | `400` | s.o. |
| `R1.4` | Mehrere Antworten, eine davon 256 Z. | API | negativ/boundary | `400` (jede Antwort einzeln geprüft) | s.o. |
| `R1.5` | Frage (256 Z.) über Formular | UI | negativ/boundary | Fehleranzeige / keine Speicherung | kein `maxlength` im Frontend vorhanden |
| `R1.6` | Antwort (256 Z.) über Formular | UI | negativ/boundary | Fehleranzeige / keine Speicherung | s.o. |
| `R2.1` | `answers: []` | API | negativ | `400` | |
| `R2.2` | `answers`-Feld fehlt | API | negativ | `400` | |
| `R2.3` | Viele Antworten (z. B. 50) | API | positiv/boundary | `201`, alle über GET abrufbar | |
| `R2.4` | Gemischt: `["A", "   ", "B"]` | API | negativ | `400` (ganze Anfrage abgelehnt) | bereits als Code-Fakt bekannt |
| `R2.5` | UI-Eingabe `"asdf\n   \nqwer"` | UI | Beobachtung (Abweichung dokumentieren) | laut R2 unklar spezifiziert - UI akzeptiert mit 2 Antworten, keine Fehlermeldung | bereits getestet; UI/API-Divergenz formalisieren |
| `R3.1` | GET mit exakt gespeichertem Text | API | positiv | korrekte Antworten | |
| `R3.2` | GET mit anderer Groß-/Kleinschreibung | API | negativ | "unbekannt" (42-Text) | Bekannt: Backend ist case-insensitive → Test schlägt fehl |
| `R3.3` | GET mit zusätzlichem Leerzeichen (vor/nach) | API | negativ/boundary | "unbekannt" | bestätigt - keine Trimmung |
| `R3.4` | GET mit doppeltem inneren Leerzeichen | API | negativ/boundary | "unbekannt" | bestätigt - keine Normalisierung |
| `R3.5` | Frage in anderer Groß-/Kleinschreibung über UI stellen | UI | negativ | 42-Text | konsistent mit API-Fall |
| `R3.6` | POST gleiche Frage, andere Groß-/Kleinschreibung | API | negativ (laut Annahme sollte es *kein* Duplikat sein) | `201` (neue, andere Frage) | Bekannt: Backend liefert `409` → Test schlägt fehl |
| `R4.1` | Frage mit Antworten in Reihenfolge B, A, C speichern & abfragen | API | positiv | `["B","A","C"]` in genau dieser Reihenfolge | Bekannt: Backend sortiert alphabetisch → Test schlägt fehl |
| `R4.2` | Dieselbe Prüfung über die UI | UI | positiv | Listenelemente in Eingabereihenfolge | muss mit nicht-alphabetischer Reihenfolge arbeiten (anders als bestehender Test) |
| `R4.3` | Antworten als separate Listenelemente | UI | positiv | Anzahl der Listenelemente entspricht Anzahl der Antworten | bestätigt strukturell durch bestehende Implementierung |
| `R5.1` | GET für nie gespeicherte Frage | API | positiv | exakter 42-Text | bereits abgedeckt (bestehender Test) |
| `R5.2` | Frage stellen, die nie gespeichert wurde, über UI | UI | positiv | exakt derselbe Text, nichts Zusätzliches | noch nicht auf UI-Ebene abgedeckt |
| `R5.3` | Leere/Leerzeichen-Frage stellen | API/UI | Beobachtung (Randfall) | offen - nur Verhalten dokumentieren | laut Annahme kein fester Sollwert |
| `R6.1` | Frage über UI hinzufügen, anschließend über UI stellen (nicht-alphabetische Antwortreihenfolge) | UI | positiv, End-to-End | korrekte Antworten erscheinen (Reihenfolge separat durch R4.1/R4.2 geprüft) | ersetzt bestehenden Test; Inhalt wird absichtlich reihenfolge-unabhängig verglichen, um nicht am bekannten R4-Fehler zu scheitern |
| `V1` | POST Duplikat derselben Frage | API | negativ | `409` | |
| `V2` | POST ohne `question`-Feld | API | negativ | `400` | |

## Dateistruktur der Tests

Neue Tests werden auf mehrere Dateien aufgeteilt - eine Datei je Anforderung, statt einer einzigen großen Datei oder einer Aufteilung nach Ebene (API/UI):

```text
frontend/tests/
  questions.spec.ts         (bestehende Basis-Tests - unverändert gelassen)
  helpers.ts                (gemeinsame Hilfsfunktionen, keine .spec-Datei)
  r1-length.spec.ts         (R1.1-R1.6)
  r2-answer-count.spec.ts   (R2.1-R2.5)
  r3-exact-match.spec.ts    (R3.1-R3.6)
  r4-order.spec.ts          (R4.1-R4.3)
  r5-default-answer.spec.ts (R5.1-R5.3)
  r6-ui-roundtrip.spec.ts   (R6.1)
  contract.spec.ts          (V1-V2, keiner einzelnen Anforderung zugeordnet)
```

Begründung:

- Eine Datei je Anforderung hält jede Datei überschaubar und entspricht direkt der Testplan-Tabelle sowie der späteren Zuordnung in `BUGS.md`. `npx playwright test tests/r1-length.spec.ts` wird dadurch zusätzlich zu `npx playwright test -g "R1"` aussagekräftig.
- Eine Aufteilung nach Ebene (`api.spec.ts`/`ui.spec.ts`) würde die direkte Zuordnung zur Testplan-Tabelle verlieren.
- `questions.spec.ts` bleibt unverändert - die dort bereits dokumentierte Schwäche (feste Fragetexte, siehe "Beobachtungen" unten) wird nicht stillschweigend behoben, sondern durch einen eigenständigen End-to-End-Test in `r6-ui-roundtrip.spec.ts` ersetzt (mit eindeutigen Fragetexten und nicht-alphabetischer Antwortreihenfolge; die Reihenfolge selbst wird dort aber absichtlich nicht geprüft, siehe `R6.1` in der Testplan-Tabelle).
- `helpers.ts` bündelt wiederkehrende Hilfsfunktionen (z. B. eindeutige Fragetexte über `test.info().testId`, sowie dünne Wrapper zum Hinzufügen/Stellen von Fragen über API bzw. UI), um Wiederholung über ca. 28 neue Tests zu vermeiden.

## Beobachtungen

Punkte, die beim Testen aufgefallen sind, aber keine Verletzung einer Anforderung (R1-R6) darstellen. Konkrete Anforderungsverletzungen stehen in `BUGS.md`, nicht hier.

### Windows-Pfad in playwright.config.ts (plattformübergreifender Befund)

`webServer` startete das Backend ursprünglich mit einem Windows-Pfad (`..\backend\QandA.Api`), der unter macOS/Linux nicht auflöst. Bereits behoben (Pfad auf `../backend/QandA.Api` geändert, siehe Commit `ea603fd`).

### Testisolation im bestehenden Basis-Test

- Der bereits vorhandene Test `speichert eine Frage und zeigt ihre Antworten an` (`questions.spec.ts`) verwendet einen festen Fragetext (`Was gibt es zum Mittagessen?`) statt eines pro Lauf eindeutigen Textes.
- Ursache: Das Backend hält Daten nur im Arbeitsspeicher, und `playwright.config.ts` setzt `reuseExistingServer: !process.env.CI`, wodurch ein bereits laufender Server wiederverwendet wird.
- Folge: Läuft die Suite mehrfach gegen denselben, nicht neu gestarteten Backend-Prozess, ist diese Frage schon gespeichert - der zweite `POST` liefert `409`, die Oberfläche zeigt die Fehlermeldung statt der Erfolgsmeldung, und der Test schlägt fehl, obwohl die Anwendung selbst korrekt arbeitet. Live reproduziert während dieser Sitzung.
- Einordnung: kein Verstoß gegen eine Anforderung, sondern eine Schwäche im bestehenden Test selbst - entsprechend nicht in `BUGS.md`, sondern hier dokumentiert.
- Vermeidung: die neu hinzugefügten Tests verwenden durchgehend eindeutige Fragetexte (`uniqueQuestion`/`textOfLength` in `helpers.ts`), um genau dieses Problem zu vermeiden.

### R2: Unterschiedliches Verhalten von UI und API bei einer leeren Antwortzeile

Eine Antwortzeile, die nur aus Leerzeichen besteht, wird über die API (`POST` mit `answers` als Array) mit `400` für die gesamte Anfrage abgelehnt (`R2.4`), aber über die Oberfläche bereits vor dem Absenden stillschweigend herausgefiltert, ohne Fehlermeldung (`R2.5`). Beide Ergebnisse erfüllen R2 ("mindestens eine Antwort") weiterhin, daher kein Verstoß - aber ein bewusst zu dokumentierender Unterschied zwischen den beiden Ebenen.

### R5: Offener Randfall bei leerer/Leerzeichen-Frage

Eine Frage, die nur aus Leerzeichen besteht, wird mit `400 Bad Request` abgelehnt (`Program.cs:8`), statt wie eine unbekannte Frage behandelt zu werden (`R5.3`). R5 spezifiziert diesen Fall nicht; es handelt sich daher um eine dokumentierte Beobachtung, nicht um einen Fehler.

## Teststrategie & Ausführung

Die Tests sind anforderungsbasiert aufgebaut: eine Testdatei je Anforderung (R1-R6) plus `contract.spec.ts` für den allgemeinen API-Vertrag, siehe "Dateistruktur der Tests" oben. Jeder Test deckt gezielt API (`request`-Fixture) oder Oberfläche (`page`-Fixture) ab, abhängig davon, wo die jeweilige Anforderung geprüft werden muss - bei Abweichungen zwischen beiden Ebenen (z. B. R1, R3, R4) wird auf beiden getestet. Gefundene Anforderungsverletzungen sind mit Reproduktionsschritten in `BUGS.md` dokumentiert, nicht hier.

**Befehle:**

```bash
# Einrichtung (einmalig, bzw. nach Änderungen an package.json)
cd frontend && npm ci && npx playwright install chromium

# Alle Tests ausführen
npm run test:e2e

# Nur Tests zu einer Anforderung ausführen (hier: R1)
npx playwright test -g "R1"
```

**Erwartete Fehlschläge:** Die folgenden Tests schlagen aktuell absichtlich fehl, da sie dokumentierte Anforderungsverletzungen zeigen (siehe `BUGS.md` für Details):

- `R1.2`, `R1.3`, `R1.4`, `R1.5`, `R1.6` → Bug R1 (keine Prüfung des Zeichenlimits)
- `R3.2`, `R3.5`, `R3.6` → Bug R3 (Fragenvergleich case-insensitive statt exakt)
- `R4.1`, `R4.2` → Bug R4 (Antworten alphabetisch statt in Eingabereihenfolge)

Zusätzlich kann der bereits vorhandene Basis-Test `speichert eine Frage und zeigt ihre Antworten an` (`questions.spec.ts`) fehlschlagen, wenn Backend oder Frontend noch von einem vorherigen Lauf laufen (siehe "Testisolation im bestehenden Basis-Test" oben) - kein neuer Befund, nur zur Vermeidung von Verwirrung hier wiederholt.
