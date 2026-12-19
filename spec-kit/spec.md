# Produkt-Spezifikation — TerminPlaner

## 1. Zielsetzung
Kombination aus lokalem Business-Kalender (Monat/Woche/Tag), Ressourcen-Übersicht, serverloser Terminfindung (Live-Host-Modus & asynchroner `#poll=`/`#vote=`-Link-Modus) und `.ics`-Import/Export in einer einzigen HTML-Datei.

## 2. User Stories
- **US-01 Kalenderansichten:** Termine in Monats-, Wochen- und Tagesansicht durchblättern, nach Kategorien filtern und anlegen/bearbeiten.
- **US-02 3-Stufen-Terminfindung:** Abstimmungsmatrix mit *Ja* (2 Pkt.), *Wenn's sein muss* (1 Pkt.) und *Nein* (0 Pkt.) sowie automatischer Gewinner-Slot-Hervorhebung.
- **US-03 Live-Modus & Verdeckte Abstimmung:** Synchronisation über `BroadcastChannel` (Multi-Tab) und WebRTC DataChannel; Host kann Stimmen bis zum gemeinsamen Aufdecken verdecken (`hiddenVotes`).
- **US-04 Asynchroner Zero-Server-Link-Modus:** Organisator teilt `#poll=...`, Teilnehmende erhalten eine fokussierte Abstimmungsansicht und kopieren per 1-Klick ihren `#vote=...` Antwort-Link/Code; beim Öffnen oder Einfügen beim Organisator wird die Stimme duplikatfrei gemerged.
- **US-05 1-Klick Gewinner-`.ics` Export:** Exportiert den Gewinner-Slot als RFC-5545-`.ics`-Kalendereinladung inkl. aller zugesagten Teilnehmenden oder bucht ihn direkt in den Kalender.
- **US-06 Allgemeiner `.ics`-Import & -Export:** Import und Export kompletter Kalenderdateien nach RFC 5545.
