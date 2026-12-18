# Fehlerbericht

Gefundene Fehler mit Bezug zu den Anforderungen aus `NOTES.md` (siehe dort für die Diskussion der Anforderungen und Annahmen). Jeder Eintrag folgt demselben Format: Zusammenfassung, Beschreibung, Ebene (API und/oder UI), Schritte zur Reproduktion, erwartetes Ergebnis, tatsächliches Ergebnis, Schweregrad, Priorität, Tests.

Reine Beobachtungen ohne Verletzung einer Anforderung (Testisolation, UI-/API-Abweichungen, offene Randfälle) stehen in `NOTES.md`, nicht hier.

**Umgebung (gilt für alle Einträge):** macOS, Backend (.NET SDK 11.0.101, ASP.NET Core Minimal API, `Program.cs`), Frontend (React/Vite, `App.tsx`), Chromium 153.0.8010.12 über Playwright 1.63.0.

## R1: Keine Prüfung des Zeichenlimits (255 Zeichen)

**Zusammenfassung:** Eine Frage und jede einzelne Antwort dürfen laut R1 höchstens 255 Zeichen lang sein; weder Backend noch Frontend prüfen das.

**Beschreibung:** Die Validierung beim Speichern (`POST /api/questions`, `Program.cs`) prüft nur, ob Frage und Antworten nicht leer bzw. nur aus Leerzeichen bestehen (`string.IsNullOrWhiteSpace`). Eine Längenprüfung existiert an keiner Stelle - weder für die Frage noch für einzelne Antworten. Das Frontend (`App.tsx`) setzt ebenfalls kein `maxLength` auf dem Frage-Eingabefeld oder dem Antworten-Textfeld, sodass auch die Oberfläche nichts abfängt.

**Ebene:** API und UI - betrifft beide gleichermaßen, da weder Backend noch Frontend eine Längenprüfung vornehmen.

**Schritte zur Reproduktion:**

1. API: Sende `POST /api/questions` mit einer Frage aus 256 Zeichen und einer gültigen Antwort. Beobachte den Statuscode.
2. API: Wiederhole mit einer gültigen Frage und einer 256 Zeichen langen Antwort.
3. UI: Fülle das Formular "Frage hinzufügen" in der Oberfläche mit einer 256 Zeichen langen Frage bzw. Antwort aus und sende es ab. Beobachte, ob die Erfolgsmeldung erscheint.

**Erwartetes Ergebnis:** `400 Bad Request` über die API bzw. eine Fehlermeldung/keine Speicherung über die Oberfläche.

**Tatsächliches Ergebnis:** `201 Created`, die Frage bzw. Antwort wird gespeichert, unabhängig von der Länge.

**Schweregrad:** Mittel - verletzt eine explizite Datenvorgabe des Kunden, blockiert aber nicht die grundsätzliche Nutzung der Anwendung.

**Priorität:** Hoch - vom Kunden explizit vorgegebene Grenze ist komplett ungeprüft; wirkt sich auf Datenqualität und Darstellung aus.

**Tests:** API: `R1.2`, `R1.3`, `R1.4` - UI: `R1.5`, `R1.6` (alle in `frontend/tests/r1-length.spec.ts`)

## R3: Fragenvergleich ist case-insensitive statt exakt

**Zusammenfassung:** R3 verlangt eine exakte Übereinstimmung ohne unscharfe Suche; der Vergleich ignoriert aktuell Groß-/Kleinschreibung, sowohl beim Abfragen als auch bei der Duplikatsprüfung.

**Beschreibung:** Die Fragen werden in `Program.cs` in einem `Dictionary<string, string[]>` mit `StringComparer.OrdinalIgnoreCase` gespeichert. Dadurch gelten zwei Fragen, die sich nur in Groß-/Kleinschreibung unterscheiden, als identisch - sowohl beim Abruf (`GET /api/questions`) als auch bei der Duplikatsprüfung beim Speichern (`POST /api/questions`, führt zu `409`).

**Ebene:** API und UI - der Abgleich erfolgt serverseitig über denselben `Dictionary`. Das betrifft direkte API-Aufrufe (Abfrage und Duplikatsprüfung) ebenso wie das Stellen der Frage über die Oberfläche, da diese lediglich die API-Antwort unverändert anzeigt.

**Schritte zur Reproduktion:**

1. API: Speichere eine Frage, z. B. `Wer bin ich?`, mit einer Antwort.
2. API: Frage dieselbe Frage mit anderer Groß-/Kleinschreibung über `GET /api/questions` ab, z. B. `WER BIN ICH?`.
3. UI: Stelle dieselbe großgeschriebene Variante über das Formular "Frage stellen".
4. API: Versuche zusätzlich, die großgeschriebene Variante erneut per `POST` zu speichern.

**Erwartetes Ergebnis:** Schritt 2 und 3 liefern den Standardtext (R5), da es sich laut R3 um eine andere Frage handelt. Schritt 4 liefert `201 Created` (neue, eigenständige Frage), nicht `409`.

**Tatsächliches Ergebnis:** Schritt 2 und 3 liefern die zu Schritt 1 gespeicherten Antworten. Schritt 4 liefert `409 Conflict` ("Diese Frage ist bereits gespeichert.").

**Schweregrad:** Hoch - betrifft die Kernlogik des Fragenabgleichs und kann zu für Nutzer überraschenden Ergebnissen führen (falsche Antwort oder blockiertes Speichern).

**Priorität:** Hoch - zentrale Anforderung; Nutzer erhalten falsche Antworten oder können scheinbar neue Fragen nicht speichern.

**Tests:** API: `R3.2`, `R3.6` - UI: `R3.5` (alle in `frontend/tests/r3-exact-match.spec.ts`)

## R4: Antworten werden alphabetisch statt in Eingabereihenfolge zurückgegeben

**Zusammenfassung:** R4 verlangt, dass Antworten in der eingegebenen Reihenfolge angezeigt werden; das Backend sortiert sie stattdessen alphabetisch.

**Beschreibung:** `GET /api/questions` sortiert die gespeicherten Antworten vor der Rückgabe mit `.OrderBy(a => a).ToArray()` (`Program.cs`). Das überschreibt die ursprüngliche Eingabereihenfolge vollständig - sowohl über die API als auch in der Oberfläche, die exakt das zurückgegebene Array anzeigt.

**Ebene:** API und UI - die Sortierung passiert serverseitig vor der Antwort, betrifft also sowohl die rohe API-Antwort als auch die Anzeige über die Oberfläche, die diese Antwort unverändert rendert.

**Schritte zur Reproduktion:**

1. API: Speichere eine Frage mit Antworten in einer nicht-alphabetischen Reihenfolge, z. B. `Zebra`, `Mango`, `Apfel`, per `POST /api/questions`. Frage sie per `GET /api/questions` ab.
2. UI: Wiederhole mit demselben Muster über die Formulare "Frage hinzufügen" und "Frage stellen".

**Erwartetes Ergebnis:** Die Antworten erscheinen in der eingegebenen Reihenfolge: `Zebra`, `Mango`, `Apfel`.

**Tatsächliches Ergebnis:** Die Antworten erscheinen alphabetisch sortiert: `Apfel`, `Mango`, `Zebra`.

**Schweregrad:** Mittel - die Antworten selbst sind korrekt und vollständig, nur die Reihenfolge stimmt nicht; kann aber bei reihenfolgeabhängigen Antworten (z. B. Schritten) die Bedeutung verändern.

**Priorität:** Mittel - kein Blocker für die Grundfunktion, aber bei reihenfolgeabhängigen Antworten für Nutzer sichtbar und irreführend.

**Tests:** API: `R4.1` - UI: `R4.2` (beide in `frontend/tests/r4-order.spec.ts`)
