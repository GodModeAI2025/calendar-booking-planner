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

## Abstimmungen vom Kalender trennen und ICS-Zeiten erhalten

Live-Gäste erhalten die Umfrage ohne private Termine. Verdeckte Umfragen übertragen keine fremden Stimmen. Die Auswertung verwendet zwei Punkte für Ja und einen für Vielleicht. Wiederkehrende ICS-Serien werden nicht expandiert.

Mit Node.js und Playwright, installierten Browsern Chromium und WebKit, node tests/verify.cjs im Projektordner ausführen. Die Prüfung verwendet eine temporäre Kopie mit lokalem Testzugriff, getrennte Browserkontexte und synthetische Daten. Die WebMCP-Profile werden durch Testdoubles bereitgestellt. Der Chromium-Test koppelt zwei isolierte Browserkontexte per WebRTC ohne externe ICE-Server. Die Prüfung ersetzt keine Abnahme auf physischen Geräten.

## Speicherfehler in TerminPlaner sichtbar machen

Die Anwendung meldet fehlgeschlagene Schreibvorgänge und weist vor dem Verlassen auf ungesicherte Änderungen hin. Ein Testdouble simuliert die gleichzeitige Verweigerung von IndexedDB und localStorage.

Mit Node.js und Playwright, installierten Browsern Chromium und WebKit, node tests/verify.cjs im Projektordner ausführen. Die Prüfung verwendet eine temporäre Kopie mit lokalem Testzugriff, getrennte Browserkontexte und synthetische Daten. Die Prüfung ersetzt keine Abnahme auf physischen Geräten.

## Gleichnamige Personen bei der Terminfindung unterscheiden

Die WebMCP-Registrierung beschreibt Eingabe und Ausgabe. Testdoubles prüfen beide API-Profile, Vorrang bei gleichzeitiger Verfügbarkeit und Betrieb ohne Schnittstelle. Tabellen lassen sich lokal horizontal bewegen und bekommen ausreichend breite Zellen. Teilnehmerkennung und Stimmkennung unterscheiden Personen auch bei gleichem Namen. Namen werden nicht als Schlüssel benutzt. Das Übertragen eines Antwortlinks ersetzt keine Authentifizierung.

Mit Node.js und Playwright, installierten Browsern Chromium und WebKit, node tests/verify.cjs im Projektordner ausführen. Die Prüfung verwendet eine temporäre Kopie mit lokalem Testzugriff, getrennte Browserkontexte und synthetische Daten. Die Prüfung ersetzt keine Abnahme auf physischen Geräten.

## Kalender-Backups und Tageswechsel zuverlässig übernehmen

Ein Klick in der Wochenansicht legt einen Ganztagstermin oder einen einstündigen Termin an. Um 23 Uhr endet dieser am Folgetag. Ein JSON-Backup lässt sich mehrfach zusammenführen. Der Siegerexport enthält Namen nur nach ausdrücklicher Auswahl. Die Kennung einer Person gilt im jeweiligen Tab. Die Abstimmung bietet keine verifizierte Identität. Die Bedienung mit Tastatur und kleinen Bildschirmen wird durch angepasste Beschriftungen und Rückmeldungen unterstützt.

Mit Node.js und Playwright, installierten Browsern Chromium und WebKit, node tests/verify.cjs im Projektordner ausführen. Die Prüfung verwendet eine temporäre Kopie mit lokalem Testzugriff, getrennte Browserkontexte und synthetische Daten. Die WebMCP-Profile werden durch Testdoubles bereitgestellt. Der Chromium-Test koppelt zwei isolierte Browserkontexte per WebRTC ohne externe ICE-Server. Die Prüfung ersetzt keine Abnahme auf physischen Geräten.

## Rollen und Verbindungszustände im WebRTC-Dialog erklären

Ein Klick in der Wochenansicht legt einen Ganztagstermin oder einen einstündigen Termin an. Um 23 Uhr endet dieser am Folgetag. Ein JSON-Backup lässt sich mehrfach zusammenführen. Der Siegerexport enthält Namen nur nach ausdrücklicher Auswahl. Die Kennung einer Person gilt im jeweiligen Tab. Die Abstimmung bietet keine verifizierte Identität. Nur „Nachrichtenkanal offen“ bestätigt eine aufgebaute Direktverbindung. Für ein neues Angebot zuerst die alte Verbindung beenden. Im lokalen Chromium-Test werden die Daten manuell ohne externen STUN-Server ausgetauscht. Die Bedienung mit Tastatur und kleinen Bildschirmen wird durch angepasste Beschriftungen und Rückmeldungen unterstützt.

Mit Node.js und Playwright, installierten Browsern Chromium und WebKit, node tests/verify.cjs im Projektordner ausführen. Die Prüfung verwendet eine temporäre Kopie mit lokalem Testzugriff, getrennte Browserkontexte und synthetische Daten. Die WebMCP-Profile werden durch Testdoubles bereitgestellt. Der Chromium-Test koppelt zwei isolierte Browserkontexte per WebRTC ohne externe ICE-Server. Die Prüfung ersetzt keine Abnahme auf physischen Geräten.

## Parallele Termine, Umfrageentscheidungen und lange ICS-Texte erhalten

Parallele Terminänderungen werden abgeglichen. Bei abweichenden Umfragefassungen werden Titel, Wahl und Termin zusammen ausgewählt. Lange Kalenderzeilen werden nach spätestens 75 UTF-8-Bytes gefaltet. In der kompakten Monatsansicht öffnet ein Tag seine Terminliste. Vor dem Löschen eines Termins, einer Stimme oder eines Zeitfensters erscheint eine Rückfrage.

Mit Node.js und Playwright, installierten Browsern Chromium und WebKit, node tests/verify.cjs im Projektordner ausführen. Die Prüfung verwendet eine temporäre Kopie mit lokalem Testzugriff, getrennte Browserkontexte und synthetische Daten. Die WebMCP-Profile werden durch Testdoubles bereitgestellt. Der Chromium-Test koppelt zwei isolierte Browserkontexte per WebRTC ohne externe ICE-Server. Die Prüfung ersetzt keine Abnahme auf physischen Geräten.

## Terminwahl und Einladungslink erklären

Die Einladung benennt den enthaltenen Umfragestand. Nach dem Buchen erscheinen Datum und Uhrzeit der gewählten Option.

Mit Node.js und Playwright, installierten Browsern Chromium und WebKit, node tests/verify.cjs im Projektordner ausführen. Die Prüfung verwendet eine temporäre Kopie mit lokalem Testzugriff, getrennte Browserkontexte und synthetische Daten. Die WebMCP-Profile werden durch Testdoubles bereitgestellt. Der Chromium-Test koppelt zwei isolierte Browserkontexte per WebRTC ohne externe ICE-Server. Die Prüfung ersetzt keine Abnahme auf physischen Geräten.

## Antwort-Link bei großer Schrift vollständig anzeigen

Das Feld für den Antwort-Link und die Übernahme stehen bei schmaler Ansicht untereinander. Die Browserprüfung kontrolliert 320 Pixel Breite bei vergrößerter Schrift.

Mit Node.js und Playwright, installierten Browsern Chromium und WebKit, node tests/verify.cjs im Projektordner ausführen. Die Prüfung verwendet eine temporäre Kopie mit lokalem Testzugriff, getrennte Browserkontexte und synthetische Daten. Die WebMCP-Profile werden durch Testdoubles bereitgestellt. Der Chromium-Test koppelt zwei isolierte Browserkontexte per WebRTC ohne externe ICE-Server. Die Prüfung ersetzt keine Abnahme auf physischen Geräten.

## Weitere Termine in belegten Stunden anlegen

Eine belegte Stunde bietet zusätzlich zur Bearbeitung das Anlegen eines weiteren Termins. Die Rückfrage zum Entfernen einer Stimme nennt bei offener Wahl Name und Zeile.

Mit Node.js und Playwright, installierten Browsern Chromium und WebKit, node tests/verify.cjs im Projektordner ausführen. Die Prüfung verwendet eine temporäre Kopie mit lokalem Testzugriff, getrennte Browserkontexte und synthetische Daten. Die WebMCP-Profile werden durch Testdoubles bereitgestellt. Der Chromium-Test koppelt zwei isolierte Browserkontexte per WebRTC ohne externe ICE-Server. Die Prüfung ersetzt keine Abnahme auf physischen Geräten.

## Kalendertermine per Tastatur öffnen

Kalendertermine sind als Aktionen mit Zielbezug ausgezeichnet. Eingabetaste und Leertaste öffnen die Auswahl.

Mit Node.js und Playwright, installierten Browsern Chromium und WebKit, node tests/verify.cjs im Projektordner ausführen. Die Prüfung verwendet eine temporäre Kopie mit lokalem Testzugriff, getrennte Browserkontexte und synthetische Daten. Die WebMCP-Profile werden durch Testdoubles bereitgestellt. Der Chromium-Test koppelt zwei isolierte Browserkontexte per WebRTC ohne externe ICE-Server. Die Prüfung ersetzt keine Abnahme auf physischen Geräten.

## Gleichstandswahl und gebuchte Termine konsistent übernehmen

Bei geänderter Wahl oder entferntem Zeitfenster lässt sich die frühere Buchung als eigener Termin behalten. Ältere widersprüchliche Sicherungen sind vergleichbar. Die Rückmeldung zählt nur bleibende Änderungen.

Mit Node.js und Playwright, installierten Browsern Chromium und WebKit, node tests/verify.cjs im Projektordner ausführen. Die Prüfung verwendet eine temporäre Kopie mit lokalem Testzugriff, getrennte Browserkontexte und synthetische Daten. Die WebMCP-Profile werden durch Testdoubles bereitgestellt. Der Chromium-Test koppelt zwei isolierte Browserkontexte per WebRTC ohne externe ICE-Server. Die Prüfung ersetzt keine Abnahme auf physischen Geräten.

## Stimmen und Zeitfenster in der Matrix eindeutig benennen

Die Aktionsnamen bezeichnen Zeile, Zeitfenster und Wirkung ohne Personennamen. Der Test prüft die Antwortänderung bei gleichen Namen und das Entfernen der zweiten Stimme bei verdeckter Wahl.

## Antworten wiederhergestellter Zeitfenster zusammenführen

Im Kalender-Backup unterscheiden sich fehlende und explizite Antworten. Bei gleichem Zeitstempel entscheidet für abweichende Werte die gewählte Fassung. Gelöschte Personen bleiben entfernt. Der Test vergleicht die Antworten und den heruntergeladenen Siegertermin nach einem erneuten Laden.

## Termine im Wochenraster mit einer eigenen Schaltfläche anlegen

Jede Zelle bietet eine Neuanlage mit Datum und Uhrzeit oder Ganztag. Bestehende Termine bleiben eigenständige Aktionen. Die Tests prüfen Tastatur, Maus, Touch und Abbruch.

## Uhrzeiten im Wochenraster beim Scrollen sichtbar halten

Bei der letzten Tagesspalte bleibt die Uhrzeit links im Bild. Die Prüfung kontrolliert die letzte Stunde und den Abstand zwischen der Zeitspalte und der Schaltfläche.

## Fokussierte Termine und Stunden im Wochenraster vollständig zeigen

Beim Navigieren mit der Tastatur bleibt der Fokus rechts der Zeitspalte und unter dem Wochentag sichtbar. Der Test durchläuft belegte und freie Ziele vorwärts und rückwärts und kontrolliert die Rückkehr aus dem Dialog.

## Lokale Kalender und Teilnehmer ohne Kanalzustellung aktualisieren

Die Kalenderansicht und ihr Export werden nach dem Speichern in einer zweiten lokalen Datei abgeglichen. Die Probe öffnet eine verdeckte Einladung, stimmt ab und ändert die erste Wahl. Sie prüft Teilnehmerkennung, Stimme, Vertraulichkeit, beide Sicherungen und das Neuladen. Für lokale Einladungen legt der Gast seine eigene Antwort für bis zu 30 Sekunden in den Dateieingang. Die Leitung verarbeitet sie in einer Transaktion. Ohne Empfang bleibt der Antwortlink verfügbar. Beide Browser öffnen die App direkt als Datei und an einem vollständig lokal abgefangenen gemeinsamen HTTPS-Ursprung.

## Fokus im Wochenraster bei paralleler Bearbeitung bewahren

Die Wochenansicht aktualisiert belegte Zellen über die Termin- und Zeitkennung. Ein laufender Dialog behält seine Eingabe. Bei Löschung des Auslösers führt der Weg zurück zur Schaltfläche derselben Stunde. Der Tastaturtest öffnet zwei Dateitabs bei 320 und 390 Pixeln und prüft Escape mit und ohne parallele Änderung, Abbrechen nach Umbenennen und Schließen nach Löschen. Sichtbarkeit von Uhrzeit und Tageskopf sowie der nächste Tabstopp werden mitgeprüft.

## Antwort übernehmen und Zeitfenster unterscheiden

Der Browser prüft das Eingabefeld und die Textrechtecke von „Antwort übernehmen“ bei 320, 390, 768, 820, 1024 und 1360 CSS-Pixeln mit 12,5, 16,875 und 20 Pixeln Schriftgröße. Die Aktion hat eine eigene Zeile. Nach Tab im Eingabefeld erreicht die Tastatur die Schaltfläche, unter WebKit mit Option-Tab. Bei einem ungültigen Code bleibt die Eingabe erhalten.

Die Leitung legt vier Zeitfenster rund um den Jahreswechsel an. Zwei haben den gleichen Tag und Monat in verschiedenen Jahren, zwei beginnen gleichzeitig und enden unterschiedlich. Ein isolierter Gast öffnet den Einladungslink, wählt per Tastatur und übermittelt seine Antwort als Link. Nur die Zwischenablage ist in diesem Ablauf simuliert. Die Prüfung kontrolliert sichtbare und zugängliche Namen, Kennungen, Fokus, erneute Übernahme als Code und die Zuordnung aller vier Stimmen nach dem Neuladen.

### Tastatur beim ersten Abgleich

In zwei frischen Tabs geht die Tastatur unmittelbar nach dem Start in die Woche und von „Heute“ über „Weiter“, „Meeting“, „Workshop“ und „Fokuszeit“ zu „Raum / Ressource“. Nach der ersten lokalen Leseperiode bleiben die Auswahl und die Scrollposition erhalten. Ein weiterer Tab-Schritt erreicht „Privat“. Auch nach einer tatsächlichen Terminanlage im anderen Fenster bleibt das bediente Ziel erhalten. Umschalten per Eingabetaste prüft den gesonderten gedrückten Zustand. Die Probe läuft bei 390 und 1360 Pixeln in beiden Browsern als Datei und auf einem gemeinsam im Test bereitgestellten Webursprung mit Tab bzw. Option-Tab.

## Wiederherstellung prüfen

Mit Node.js, Playwright und Chromium in einem frischen, isolierten Browserprofil ausführen. `CHROMIUM_PATH` kann auf eine lokale Chrome-Anwendung zeigen. Der Test lädt die echte HTML-Datei über einen abgefangenen Testursprung, betätigt die Bedienelemente, beendet den Renderer über `Page.crash` und öffnet die App in demselben Profil erneut.

```sh
node tests/session-crash.cjs
node tests/session-crash.cjs --webkit
node tests/session-crash.cjs --fallback
node tests/session-crash.cjs --conflict
node tests/session-crash.cjs --conflict --webkit
```

Geprüft wird die Wiederherstellung für den neuen Termin. In WebKit wird der Tab geschlossen. Mit der Option `--pages` wird die veröffentlichte Seite abgerufen und mit der lokalen Datei verglichen. `--fallback` simuliert vollen Zwischenspeicher und kontrolliert den Warnhinweis sowie die normale Speicherung. Anschließend wird die Web-Locks-API im Test deaktiviert. Die Prüfung kontrolliert die Wartefrist und versetzt die Zeit ausschließlich für den Wiederanlauf um 31 Sekunden. Im Konflikttest ist der schnelle Nachrichtenaustausch über BroadcastChannel testweise abgeschaltet. Tab A bricht während der Speicherung ab. Tab B speichert einen abweichenden Stand. Beim nächsten Start prüft der Test die aktive Fassung, den separaten JSON-Download der anderen Fassung, Abbruch und Bestätigung beim Verwerfen der Zwischenkopie. Ein zweiter Lauf hält die Datenbank bis zum Absturz in einem neutralen Tab besetzt. So prüft er auch das Zeitfenster vor Abschluss der normalen Speicherung.

## Quellen und Lizenztexte prüfen

Die beiden folgenden Läufe öffnen die Offline-Ansicht mit Touch beziehungsweise Tastatur, vergleichen die aufgeklappten Texte mit den Projektdateien und prüfen Escape, Fokusrückkehr und Linkziel. Das externe Ziel wird lokal abgefangen. Mit `--pages` als letztem Argument prüft der Test die öffentliche Seite und vergleicht die HTML-Datei byteweise.

```sh
node tests/licenses.cjs chromium
node tests/licenses.cjs webkit
```
