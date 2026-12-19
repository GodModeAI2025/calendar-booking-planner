# Test- & Verifikationsplan — TerminPlaner

## 1. Statische Prüfungen
- [x] Alle 9 Projektdateien vorhanden.
- [x] JavaScript-Syntaxprüfung via `new Function(script)` ohne Fehler bestanden.
- [x] Null externe CDN-Referenzen.

## 2. Funktionale Tests
- **Monat/Woche/Tag:** Wechsel zwischen Ansichten sowie Vor/Zurück/Heute aktualisiert Datum und Termine korrekt.
- **Termin-CRUD:** Neuer Termin wird sofort im Kalender angezeigt und übersteht Seiten-Reload.
- **Terminfindung:** Neuen Slot hinzufügen, Stimme abgeben, „Als Termin buchen“ klicken → erscheint im Kalender.
- **`.ics`-Roundtrip:** Kalender als `.ics` exportieren, Datei wieder importieren → Termine werden ohne Duplikate erkannt/übernommen.
- **Share-Link:** `#poll=...` Link in neuem Tab öffnen → lädt die Terminumfrage direkt zur Abstimmung.
