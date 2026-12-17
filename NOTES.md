# Notizen

## Anforderungen

Wortlaut unverändert aus `README.md` übernommen, mit ID versehen:

- **R1** – Eine Frage und jede einzelne Antwort dürfen jeweils höchstens 255 Zeichen lang sein.
- **R2** – Zu jeder Frage gehört mindestens eine Antwort; die Anzahl der Antworten ist nicht begrenzt.
- **R3** – Eine gestellte Frage muss **exakt** mit einer gespeicherten Frage übereinstimmen – keine unscharfe Suche.
- **R4** – Bei einer gespeicherten Frage werden alle Antworten in der eingegebenen Reihenfolge angezeigt, jeweils in einer eigenen Zeile.
- **R5** – Bei einer unbekannten Frage erscheint genau: `Die Antwort auf die Frage nach dem Leben, dem Universum und dem ganzen Rest ist 42.`
- **R6** – Über die Browseroberfläche können Fragen sowohl hinzugefügt als auch gestellt werden.

## Diskussion der Anforderungen & Annahmen

### R1 – Zeichenlimit (255 Zeichen)

- Unklar: Zählung nach Unicode-Codepoints, UTF-16-Code-Units oder Graphemclustern?
- *Annahme:* Zählung nach Anzahl der Codepoints (`string.Length`-Semantik im Backend).
- Unklar: Müssen Frontend und Backend exakt dieselbe Grenze durchsetzen?
- *Annahme:* Beide Ebenen sollen dieselbe Grenze durchsetzen; Abweichungen werden als Befund dokumentiert.

### R2 – mindestens eine Antwort, Anzahl unbegrenzt

- Bekannt (Code-Design): eine leere/nur aus Leerzeichen bestehende Antwort führt über die API zu `400` für die gesamte Anfrage.
- Bekannt (UI-Verhalten, getestet mit `"asdf\n   \nqwer"`): beim Hinzufügen über die UI wird eine leere Zeile im Antwortfeld bereits vor dem Request herausgefiltert und stillschweigend verworfen – kein Fehler, nur weniger Antworten als eingegeben.
- Diese Abweichung zwischen UI- und API-Verhalten erfordert Tests auf **beiden** Ebenen.

### R3 – exakte Übereinstimmung, keine unscharfe Suche

- Bekannt (Code-Design): Fragenvergleich ist **case-insensitive** (`StringComparer.OrdinalIgnoreCase`).
- Unklar, ob das der Kundenanforderung "exakt" entspricht.
- Unklar, was "exakt" darüber hinaus umfasst: führende/nachgestellte Leerzeichen, mehrfache innere Leerzeichen, Unicode-Normalisierung.
- *Annahme für die Testfälle:* strikte, zeichengenaue Übereinstimmung gilt als gewünschte Interpretation; jede Abweichung wird als Befund dokumentiert.

### R4 – Reihenfolge und eigene Zeile

- *Annahme:* "eigene Zeile" bedeutet, dass Antworten durch einen Zeilenumbruch voneinander getrennt sind. Visuelles Umbrechen einer einzelnen, langen Antwort über mehrere Zeilen (durch Kastenbreite) verletzt dies nicht.

### R5 – Standardtext bei unbekannter Frage

- Unklar: Wie verhält sich das System bei einer leeren oder nur aus Leerzeichen bestehenden **Frage**?
- *Annahme:* Dieser Randfall wird separat dokumentiert, nicht automatisch als Verletzung von R5 gewertet.

### R6 – Hinzufügen und Stellen über die Browseroberfläche

- Keine inhaltliche Mehrdeutigkeit identifiziert.

## Testplan

| ID | Testidee | Ebene | Typ | Erwartetes Verhalten (laut Anforderung) | Anmerkung |
| --- | --- | --- | --- | --- | --- |
| R1 | Frage (255 Z.) + Antwort (255 Z.) | API | positiv/boundary | 201 | |
| R1 | Frage (256 Z.), Antwort gültig | API | negativ/boundary | 400 | Bekannt: kein Längencheck im Backend vorhanden |
| R1 | Antwort (256 Z.), Frage gültig | API | negativ/boundary | 400 | s.o. |
| R1 | Mehrere Antworten, eine davon 256 Z. | API | negativ/boundary | 400 (jede Antwort einzeln geprüft) | s.o. |
| R1 | Frage (256 Z.) über Formular | UI | negativ/boundary | Fehleranzeige / keine Speicherung | kein `maxlength` im Frontend vorhanden |
| R1 | Antwort (256 Z.) über Formular | UI | negativ/boundary | Fehleranzeige / keine Speicherung | s.o. |
| R2 | `answers: []` | API | negativ | 400 | |
| R2 | `answers`-Feld fehlt | API | negativ | 400 | |
| R2 | Viele Antworten (z. B. 50) | API | positiv/boundary | 201, alle über GET abrufbar | |
| R2 | Gemischt: `["A", "   ", "B"]` | API | negativ | 400 (ganze Anfrage abgelehnt) | bereits als Code-Fakt bekannt |
| R2 | UI-Eingabe `"asdf\n   \nqwer"` | UI | positiv (Abweichung dokumentieren) | laut R2 unklar spezifiziert – UI akzeptiert mit 2 Antworten, keine Fehlermeldung | bereits getestet; UI/API-Divergenz formalisieren |
| R3 | GET mit exakt gespeichertem Text | API | positiv | korrekte Antworten | |
| R3 | GET mit anderer Groß-/Kleinschreibung | API | negativ | "unbekannt" (42-Text) | Bekannt: Backend ist case-insensitive → Test schlägt fehl |
| R3 | GET mit zusätzlichem Leerzeichen (vor/nach) | API | negativ/boundary | "unbekannt" | Annahme, nicht bestätigt |
| R3 | GET mit doppeltem inneren Leerzeichen | API | negativ/boundary | "unbekannt" | Annahme, nicht bestätigt |
| R3 | Frage in anderer Groß-/Kleinschreibung über UI stellen | UI | negativ | 42-Text | konsistent mit API-Fall |
| R3 | POST gleiche Frage, andere Groß-/Kleinschreibung | API | negativ (laut Annahme sollte es *kein* Duplikat sein) | 201 (neue, andere Frage) | Bekannt: Backend liefert 409 → Test schlägt fehl |
| R4 | Frage mit Antworten in Reihenfolge B, A, C speichern & abfragen | API | positiv | `["B","A","C"]` in genau dieser Reihenfolge | Bekannt: Backend sortiert alphabetisch → Test schlägt fehl |
| R4 | Dieselbe Prüfung über die UI | UI | positiv | Listenelemente in Eingabereihenfolge | muss mit nicht-alphabetischer Reihenfolge arbeiten (anders als bestehender Test) |
| R4 | Antworten als separate Listenelemente | UI | positiv | jede Antwort eigenes `<li>` | bestätigt strukturell durch bestehende Implementierung |
| R5 | GET für nie gespeicherte Frage | API | positiv | exakter 42-Text | bereits abgedeckt (bestehender Test) |
| R5 | Frage stellen, die nie gespeichert wurde, über UI | UI | positiv | exakt derselbe Text, nichts Zusätzliches | noch nicht auf UI-Ebene abgedeckt |
| R5 | Leere/Leerzeichen-Frage stellen | API/UI | Randfall | offen – nur Verhalten dokumentieren | laut Annahme kein fester Sollwert |
| R6 | Frage über UI hinzufügen, anschließend über UI stellen (nicht-alphabetische Antwortreihenfolge) | UI | positiv, End-to-End | korrekte Antworten in Eingabereihenfolge erscheinen | ersetzt/ergänzt bestehenden Test, der R4 nicht wirklich prüft |
| API-Vertrag | POST Duplikat derselben Frage | API | negativ | 409 | |
| API-Vertrag | POST ohne `question`-Feld | API | negativ | 400 | |
