# TerminPlaner — Kalender-, Termin- & Ressourcen-Planer (inkl. Serverloser Terminfindung)

Eine vollständig im Browser laufende **Single-File-HTML-Anwendung** für Monats-, Wochen- und Tageskalender, Ressourcenplanung, **serverlose Terminfindung im Live- oder Asynchron-Link-Modus** sowie nativen `.ics`-iCalendar-Import und -Export.

## In einer Minute ausprobieren
1. `index.html` direkt im Browser öffnen — realistische Beispieltermine und eine laufende Terminumfrage sind sofort sichtbar.
2. Zwischen **Monats-, Wochen- und Tagesansicht** wechseln oder per Klick auf einen Tag/Termin Details anlegen und bearbeiten.
3. Im Tab **Terminfindung & Slots**:
   - In der **3-Stufen-Abstimmungsmatrix** (*✓ Ja* / *~ Wenn's sein muss* / *✕ Nein*) abstimmen — der **Gewinner-Slot** wird automatisch hervorgehoben.
   - **Live-Modus (Host-Tab = Server):** per `BroadcastChannel` (mehrere Tabs) oder WebRTC DataChannel live abstimmen, optional als **Verdeckte Abstimmung** (Stimmen bleiben maskiert, bis der Host sie aufdeckt).
   - **Asynchroner Link-Modus (Zero-Server):** `#poll=...`-Link teilen → Teilnehmende stimmen offline ab und senden per 1-Klick einen `#vote=...`-Antwort-Link/Code zurück → Organisator fügt ihn ein oder öffnet ihn, automatischer duplikatfreier Merge!
   - Per **1-Klick Gewinner-`.ics` Export** die fertige Kalendereinladung inkl. aller Teilnehmenden herunterladen oder direkt in den Kalender buchen.

## Funktionsumfang
- **3 Kalenderansichten:** Interaktive Monats-, Wochen- (07:00–20:00) und Tagesansicht mit Kategorie-Farben und Filter.
- **Mega Serverlose Terminfindung:**
  - 3-Stufen-Matrix (*Ja*, *Wenn's sein muss*, *Nein*) mit automatischer Gewinner-Slot-Hervorhebung.
  - **Live-Modus** (`BroadcastChannel` + WebRTC DataChannel) inkl. **Verdeckte Abstimmung** (Erst nach Host-Freigabe sichtbar).
  - **Asynchroner Link-Modus** (`#poll=...` verteilen → `#vote=...` Antwort-Code/Link zurücksenden → automatischer Merge ohne Duplikate).
  - **1-Klick Gewinner-`.ics` Export** & 1-Klick Übernahme in den eigenen Kalender.
- **Standard-kompatibles `.ics` (RFC 5545):** Vollständiger Kalender-Import und -Export sowie JSON-Backup & UUID-Merge.
- **Local-First & Druck:** `IndexedDB`-Speicherung mit `localStorage`-Fallback sowie `@media print`.

## Abgedeckte Top-100-Business-Kategorien
- Unternehmenskalender & Wochenplanung
- Serverlose Terminfindung & Gruppen-Abstimmung
- Raum- & Ressourcen-Belegungsplanung
- Plattformunabhängiger iCalendar-Austausch (`.ics`)

## Datenschutz & Lizenz
100 % lokal im Browser, keine externen Skripte oder Server. Veröffentlicht unter der **MIT-Lizenz** (siehe `LICENSE`).
