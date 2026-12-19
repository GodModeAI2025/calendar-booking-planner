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
