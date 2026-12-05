# Digitaler Sommelier – Betriebsstand 03.12.2026
## Veröffentlichung und Ziel
Eigentümerauftrag: „Dann mach alles fertig und geb Bescheid wann ich ihn testen kann“.
Restaurant-Weinkarte: https://www.winefunday.de/sommelier.html.
Weinart, Budget pro Flasche und freie Beschreibung/Lieblingswein; sichtbarer Arbeitsstatus; bis drei passende Budgetweine und ein begründeter Zusatzwein höchstens 15 % bzw. 20 EUR darüber.
## Auswahl und Darstellung
Direkte OpenAI Responses API, Modell gpt-5.4-mini-2026-03-17, strict JSON Schema, reasoning none, max. 2400 Ausgabetokens, store:false. Kein AI Gateway; Schlüssel gehört zur API-Organisation mit vom Eigentümer bestätigtem Pro-Guthaben.
Modell erhält nur Gästeeingabe und öffentliche Kandidaten aus https://www.winefunday.de/wines.json. Aktivstatus, positive Restaurantpreise und Kategorie werden serverseitig geprüft. Keine privaten Bestände oder Einkaufspreise.
Die IDs der Budgetweine und des Zusatzweins sind getrennte verbindliche Enum-Mengen im Antwortschema. Nach Modellantwort werden aktuelle Preise/Status erneut geladen und validiert. Ungültige Antworten werden nicht veröffentlicht. Modellpreisangaben werden nie übernommen.
Zusatzempfehlung standardmäßig nur 0,75 l; andere Formate nur bei ausdrücklichem Formatwunsch. Größere Flasche allein ist kein Qualitätsargument. Empfehlungen nennen belegte aromatische Gründe; kein ungeprüftes „Primäraroma“. Einleitung bleibt neutral, um widersprüchliche Zusammenfassungen zu vermeiden.
Nur Wein, Weinservice, alkoholfreie Alternativen und passende Speisen. Konservativer lokaler und serverseitiger Themenfilter plus Modellanweisung; keine allgemeine Assistenz oder externen Werkzeuge. Unbekannte Formulierungen können im lokalen Filter abgewiesen werden; keine absolute semantische Garantie.
Client nutzt textContent und sichere HTTPS-Bilder, keinen Modell-HTML-Code. Tatsächlicher Wartestatus, reduzierte Bewegung, Doppelklickschutz. Bei KI-Fehlern klar bezeichnete lokale Katalogauswahl; bei Quota-Limit Hinweis und keine weitere KI-Anfrage.
## Zentraler Kosten-/Anfragenschutz
Servermodul lib/sommelier-quota.mjs und private Supabase-Tabellen sommelier_private.settings/requests. Keine Rechte auf Wein-/Bestandsdaten. RPC public.sommelier_quota ist SECURITY INVOKER; internes SECURITY DEFINER im nicht exponierten Schema validiert einen dedizierten Servertoken. Tabellenrechte für anon/authenticated entzogen, RLS ohne öffentliche Policies ist beabsichtigt.
Atomare Reservierung vor jedem bezahlten Aufruf, UTC-Tag höchstens 1 USD, UTC-Monat 9 USD. 6 Anfragen/IP/Minute, 20 insgesamt/Minute, maximal 8 offene Reservierungen innerhalb 90 Sekunden. Konservative Kostenreservierung aus UTF8-Bytes und maximaler Ausgabe; bestätigte API-Nutzung wird abgerechnet. Bei Timeout oder unbekannter Abrechnung bleibt Reservierung erhalten. Quota-Ausfall sperrt KI-Aufruf.
IP nur täglich wechselnder HMAC; kein Wunschtext in Quota-Datenbank. Bereinigung älter 45 Tage bei Folgerequests.
Zusätzlich vom Eigentümer eingerichtetes OpenAI-Schlüssellimit 10 USD/Monat, mit möglicher Überschreitung durch laufende Anfragen. Keine automatische Aufladung oder zusätzliche Zahlung eingerichtet. API-Abrechnungseinstellungen bestimmen die Nutzung vorhandener Guthaben.
## Konfiguration
Nur Production: OPENAI_API_KEY (Secret), SOMMELIER_QUOTA_TOKEN (Secret), SOMMELIER_SUPABASE_KEY (Secret/publishable API credential), SOMMELIER_MODEL=gpt-5.4-mini-2026-03-17, SOMMELIER_AI_ENABLED=true.
Ohne vollständige Konfiguration keine bezahlten Modellaufrufe. Secrets nie in Browser/Git/Chat. Abschalten: SOMMELIER_AI_ENABLED=false und neu deployen; Auswahl fällt auf Kataloglogik zurück.
Schema-Vorlage Synchronisierung/sommelier_quota_setup.sql enthält einen Platzhalter für den Credential-Hash; nicht blind erneut ausführen.
## Prüfungen
Lokale API-/Oberflächentests: Arbeitsstatus, 4 Karten, Budget/IDs/Kategorie/Aktivstatus, Preisänderung, Quota-Ausfall/Limit, Herkunft und Themenfilter. SQL-Test mit Rollback: Reservierung, Tagesbudget, Abrechnung, IP-Limit, falscher Token, fehlende öffentliche Tabellenrechte.
Echte veröffentlichte KI-Tests: Kirsch-Rotwein bei 100 EUR und mineralischer Weißwein ohne kräftiges Holz zu Fisch bei 70 EUR; jeweils 3 Budgetweine und ein Zusatzvorschlag. Die Quota-Reservierungen wurden tatsächlich abgerechnet.
Direkte visuelle Browserprüfung auf dem Mac war durch dessen Sperrbildschirm blockiert. Oberflächenzustände wurden zusätzlich mit DOM-Simulation geprüft; Sichtprüfung auf einem verfügbaren Gerät gesondert möglich.

## Rückkehr aus Weinprofilen – 03.12.2026
Die aktuelle Auswahl mit Formularwerten, Gründen, bis drei Budgetweinen, Zusatzwein und Scrollposition wird tabbezogen in sessionStorage gespeichert. Beim Zurückgehen oder Neuladen wird sie ohne neue KI-Anfrage wiederhergestellt. Preise und Aktivstatus werden mit dem frisch geladenen Katalog abgeglichen; inaktive oder nicht mehr zum Budget passende Artikel werden ausgefiltert. Bei blockiertem/defektem Browserspeicher bleibt die normale Beratung nutzbar. Es gibt keine zusätzliche serverseitige Speicherung der Gästeeingaben.
Regressionstest: node tests/sommelier-session.test.mjs (Navigation und Neuladen simuliert, zweimalige Rückkehr, aktuelle Preise/Aktivstatus, defekte Speicherdaten, keine neuen POST-Anfragen).

## Geschmackswünsche ohne Wein-Schlüsselwort – 03.12.2026
Ein positiver Wortkatalog hatte „Gerne nach Himbeeren“ fälschlich als fachfremd blockiert. Der gemeinsame Browser-/Server-Vorfilter blockiert nun nur explizite sachfremde Anfragen und Rollenwechsel. Freie sensorische Beschreibungen werden an die weiterhin ausschließlich auf Wein beschränkte Modellprüfung gegeben. wine_related=false wird serverseitig unverändert durch eine feste Wein-Hinweisantwort ersetzt. Ablehnungen werden direkt am Formular sichtbar und nicht als alte Ablehnung aus der Sitzung wiederhergestellt. Gute gespeicherte Empfehlungen bleiben erhalten.

## Bestellherkunft – 05.12.2026
WINEFUNDAY_SOMMELIER_ORDER_SOURCE_V1: Der bestehende Link von einer Sommelier-Empfehlung zum Weinprofil (`from=sommelier`) wird beim direkten Bestellen zur Bestell-App weitergegeben. Erst die erfolgreich gespeicherte Bestellung erhält `order_source=sommelier`; neue normale Gastbestellungen `weinkarte`, bestätigte Mitarbeiterbestellungen weiter `service`. Frühere Werte `gast`/`unbekannt` werden nicht rückwirkend geraten oder umgeschrieben. Die Mitarbeiter-App zeigt die Herkunft in den Bestelldetails und die Anzahl der Sommelier-Bestellungen/Flaschen im ausgewählten Zeitraum; die Weinkeller-Historie kennzeichnet diese Bestellung ebenfalls. Keine zusätzliche Besucherkennung, kein Cookie und keine Speicherung des Beratungswunschs. Ein weitergeleiteter expliziter Empfehlungslink behält die Herkunft; die Kennzeichnung ist eine Navigationseigenschaft und kein Identitäts- oder Manipulationsnachweis.
