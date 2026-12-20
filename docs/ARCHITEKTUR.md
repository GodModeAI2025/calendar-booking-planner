# Architektur-Dokumentation — TerminPlaner

## Überblick
Die gesamte Anwendung ist in `index.html` gekapselt und benötigt keinen Server.

## Kernkomponenten
1. **Persistenz (`IndexedDB` + `localStorage` Fallback):** Speichert `events` und `poll` unter dem Schlüssel `workspace`.
2. **Kalender-Renderer:**
   - `renderMonth()`: 7-Spalten-Raster (Mo–So) mit Termin-Chips und Klick-zum-Anlegen.
   - `renderWeek()`: 7-Tage-Zeitraster (07:00–20:00) mit zeitproportionaler Darstellung.
   - `renderDay()`: Detail-Agenda mit Ort, Teilnehmenden und Notizen.
3. **Slot-Poll-Engine:** Verwaltet Terminvorschläge und Stimmen pro Person, berechnet Zustimmungspunkte (*Passt* = 2, *Vielleicht* = 1) und hebt den besten Slot hervor.
4. **iCalendar-Codec (`.ics`):** Serialisiert und parst `VEVENT`-Blöcke (inkl. lokalem/UTC-Zeitformat `YYYYMMDDTHHMMSS`).
5. **Kollaborationsschicht:** `BroadcastChannel('calendar-booking-planner-sync')`, natives `RTCPeerConnection`/`RTCDataChannel` (SDP-Copy/Paste), `CompressionStream('gzip')`-Hash-Links und UUID-Merge.

## Unterbrechung während des Speicherns

Noch vor der asynchronen Übergabe speichert `pendingEdit` die letzte angenommene Änderung samt Ausgangsstand in einem eigenen Eintrag von `localStorage`. Jeder Tab verwendet eine zufällige Kennung unter `calendar-booking-planner:pending:v1:`. Eine neuere Änderung ersetzt in demselben Tab die vorherige. Nach erfolgreicher Übergabe wird nur die zugehörige Zwischenkopie entfernt. Eine gesperrte oder volle Ablage führt zu einem sichtbaren Hinweis. Die Kopie ist wie die regulären Anwendungsdaten im vertrauenswürdigen Browserprofil lesbar.

Beim Start berücksichtigt die App nur verwaiste Einträge. Sie prüft den Besitz per Web Lock oder verwendet ohne diese API einen Zeitabstand von 30 Sekunden. Bereits vorhandene identische Daten brauchen keine erneute Übernahme. Für die automatische Wiederherstellung müssen geladener Stand, Ausgangsstand und aktuelle Daten innerhalb der IndexedDB-Schreibtransaktion übereinstimmen. Sonst bleibt der gespeicherte Stand bestehen und die Zwischenkopie kann als JSON gesichert werden. Die App verspricht keine Wiederherstellung vor dem Auslösen der Speicherlogik, bei Speichermangel oder nach Löschen der Website-Daten.
