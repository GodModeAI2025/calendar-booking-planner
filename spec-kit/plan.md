# Technischer Umsetzungsplan — TerminPlaner

## Phase 1: Design-System & Navigation
- GodModeAI2025 House Design System mit Topbar, Ansichts-Tabs (*Monat*, *Woche*, *Tag*, *Terminfindung & Slots*) und Kategorie-Farbpalette.

## Phase 2: Kalender-Engine
- Datums-Arithmetik (ISO-Wochenstart Montag, Monatsgitter, 7-Tage-Wochenzeitraster, Tagesagenda), Kategorie-Filter, nativer Termin-Editor im `<dialog>`.

## Phase 3: Terminfindung & Buchungs-Slots
- Poll-Editor für verfügbare Zeitfenster, Abstimmungsmatrix (*Passt* / *Vielleicht* / *Nein*), Live-Auswertung des besten Slots, 1-Klick-Übernahme in den Kalender.

## Phase 4: `.ics`-Parser/Generator & 4-Schichten-Kollaboration
- Reiner Vanilla-JS RFC-5545-Parser & -Exporter (`.ics`).
- `BroadcastChannel`, WebRTC DataChannel P2P, gzip-komprimierte `#poll=` / `#snapshot=` Links und zerstörungsfreier JSON-Merge.
