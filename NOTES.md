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
