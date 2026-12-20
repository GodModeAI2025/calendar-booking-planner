# TerminPlaner

Live-Gäste erhalten die Umfrage ohne private Termine. Verdeckte Umfragen übertragen keine fremden Stimmen. Die Auswertung verwendet zwei Punkte für Ja und einen für Vielleicht. Wiederkehrende ICS-Serien werden nicht expandiert.

## Bedienung

Ein Klick in der Wochenansicht legt einen Ganztagstermin oder einen einstündigen Termin an. Um 23 Uhr endet dieser am Folgetag. Ein JSON-Backup lässt sich mehrfach zusammenführen. Der Siegerexport enthält Namen nur nach ausdrücklicher Auswahl. Die Kennung einer Person gilt im jeweiligen Tab. Die Abstimmung bietet keine verifizierte Identität. Nur „Nachrichtenkanal offen“ bestätigt eine aufgebaute Direktverbindung. Für ein neues Angebot zuerst die alte Verbindung beenden. Im lokalen Chromium-Test werden die Daten manuell ohne externen STUN-Server ausgetauscht. Die Bedienung mit Tastatur und kleinen Bildschirmen wird durch angepasste Beschriftungen und Rückmeldungen unterstützt.

Parallele Terminänderungen werden abgeglichen. Bei abweichenden Umfragefassungen werden Titel, Wahl und Termin zusammen ausgewählt. Lange Kalenderzeilen werden nach spätestens 75 UTF-8-Bytes gefaltet. In der kompakten Monatsansicht öffnet ein Tag seine Terminliste. Vor dem Löschen eines Termins, einer Stimme oder eines Zeitfensters erscheint eine Rückfrage.

Die Einladung benennt den enthaltenen Umfragestand. Nach dem Buchen erscheinen Datum und Uhrzeit der gewählten Option.

Das Feld für den Antwort-Link und die Übernahme stehen bei schmaler Ansicht untereinander. Die Browserprüfung kontrolliert 320 Pixel Breite bei vergrößerter Schrift.

Eine belegte Stunde bietet zusätzlich zur Bearbeitung das Anlegen eines weiteren Termins. Die Rückfrage zum Entfernen einer Stimme nennt bei offener Wahl Name und Zeile.

Kalendertermine sind als Aktionen mit Zielbezug ausgezeichnet. Eingabetaste und Leertaste öffnen die Auswahl.

Bei geänderter Wahl oder entferntem Zeitfenster lässt sich die frühere Buchung als eigener Termin behalten. Ältere widersprüchliche Sicherungen sind vergleichbar. Die Rückmeldung zählt nur bleibende Änderungen.

## Browser testen

Wähle oben **Browser testen**. Der Test prüft die Speicherung und die Komprimierung für Abstimmungslinks. Für die Terminabstimmung siehst du auch, ob dein Browser Nachrichten lokal übertragen kann.

Der WebRTC-Test verbindet zwei Endpunkte im selben Browser. Prüfe die Verbindung mit anderen Geräten und Netzwerken vor der gemeinsamen Sitzung separat.

**Bestanden** bedeutet, dass ein kurzer Funktionstest gelungen ist. Bei Einschränkungen findest du neben dem Ergebnis einen Hinweis. Nach einer Änderung der Einstellungen kannst du **Erneut testen** wählen. Die Speicherprobe nutzt eine eigene temporäre Datenbank.

Mit Node.js und Playwright lässt sich der Dialog in Chromium und WebKit über `node tests/browser-check.cjs` prüfen.

## Lokal öffnen

Die Datei `index.html` herunterladen und direkt in einem aktuellen Browser öffnen. Für den Start wird kein Server benötigt. Die Browserdaten hängen vom Profil und vom Speicherort ab. Dateistart und Website können getrennte Bestände haben. Vor einem Browserwechsel wichtige Daten separat sichern.

## Zusammenarbeit

Lokale Tabs und WebRTC sind getrennte Übertragungswege. Für WebRTC werden Verbindungsdaten manuell mit der Gegenstelle ausgetauscht. Je nach Netz sind ICE-Dienste erforderlich. Inhalte von Freigabelinks und Verbindungsdaten nur an die vorgesehenen Personen weitergeben. Das gemeinsame Website-Hosting bietet keine Isolation nach Unterverzeichnis.

## WebMCP nutzen

Wähle oben **WebMCP**. Dort siehst du, ob dein Browser die Werkzeuge dieser App registriert hat. WebMCP ist eine experimentelle Schnittstelle für KI-Assistenten. Die App funktioniert auch ohne sie.

1. Öffne diese Seite in einem Browser mit WebMCP und nutze einen kompatiblen Assistenten für den aktuellen Tab.
2. Wähle **Beispiel kopieren**, schließe die Hilfe und füge den Text beim Assistenten ein. Je nach Anbieter können Anfragen und Ergebnisse verarbeitet werden.
3. Falls **Hier testen** angezeigt wird, kannst du die Leseabfrage direkt im Browser ohne KI-Assistenten ausführen. Die Schaltfläche ruft nur das registrierte Werkzeug dieser Seite auf.

- **Termine und Vorschläge zählen** (`get_poll_summary`) – „Wie viele Termine und wie viele Zeitvorschläge für die Abstimmung gibt es?“ Die Abfrage liefert zwei Zahlen. Termindetails, Namen und Stimmen sind nicht enthalten.

[WebMCP in Chrome testen](https://developer.chrome.com/docs/ai/webmcp?hl=de#local_webmcp) · [WebMCP-Spezifikation](https://webmachinelearning.github.io/webmcp/)

Mit Node.js und Playwright prüft `node tests/webmcp-help.cjs` die Hilfe in Chromium und WebKit. Der Test simuliert die WebMCP-Schnittstellen und die Zwischenablage.

## Prüfung und Lizenz

Siehe [lokale Tests](docs/TESTS.md) und [Lizenz](LICENSE).

## Nach einem Tab-Absturz

Öffne dieselbe Seite im selben Browserprofil. Bei einer lokalen HTML-Datei verwende den bisherigen Speicherort. Wenn beim Absturz ein Speichervorgang ausstand, prüft die App die letzte Zwischenkopie. Passt sie zum gespeicherten Ausgangsstand, übernimmt die App die Änderung automatisch.

Sind inzwischen andere Änderungen gespeichert, bleibt der aktuelle Stand erhalten. Klicke **Zwischenstand als JSON sichern** und vergleiche die Datei mit dem aktuellen Inhalt, bevor du etwas verwirfst. **Hinweis schließen** blendet die Meldung vorübergehend aus. **Zwischenstand verwerfen** löscht die betreffende Kopie erst nach Bestätigung.

Diese Hilfe gilt für Änderungen, die in den Speichervorgang gelangt sind. Offene Dialogentwürfe können verloren gehen. Die Zwischenkopie liegt vorübergehend im lokalen Browserspeicher. Ist dieser voll oder gesperrt, beachte die Warnung. Ohne Web Locks kann nach einem Absturz eine Wartezeit von 30 Sekunden mit erneutem Öffnen nötig sein. Sichere wichtige Daten zusätzlich als Datei. Das Löschen der Browserdaten kann auch die Zwischenkopie entfernen.

## Quellen und Lizenzen

Über **Quellen & Lizenzen** findest du die Lizenztexte auch in der heruntergeladenen HTML-Datei. Das [Quellenverzeichnis](docs/QUELLEN.md) trennt eingebettete Bestandteile, Referenzen, Dienste und Prüfwerkzeuge. Die [Testanleitung](docs/TESTS.md) erklärt die Prüfungen zur Wiederherstellung und zur Offline-Ansicht.
