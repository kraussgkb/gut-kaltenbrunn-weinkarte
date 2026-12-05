# Weinkarten-Verbesserungen · 04.12.2026
Marker: WINEFUNDAY_CATALOG_UX_V1. Vom Eigentümer für winefunday.de freigegeben.

## Copilot-Übergabe
Diese Änderungen sind Bestandteil des freigegebenen Quellstands und dürfen nicht aus einem älteren Prompt zurückgesetzt werden.
- index.html bindet catalog-ux.js und catalog-ux.css ein; beide Dateien werden für die Liste und Details benötigt.
- Bestehende Filter laufen vor der Gruppierung. Nur gleiche Namen, Produzenten, Jahrgänge, Kategorien, Länder, Regionen und Rebsorten werden bei eindeutig unterschiedlichen Volumina zusammengefasst. Fehlende Identität, unbekannte Volumina und doppelte Größen bleiben einzelne Artikel.
- Bevorzugte Standardgröße: 0,75 l, sofern im gefilterten Ergebnis vorhanden. Größenauswahl bewahrt die exakte Artikel-ID, den zugehörigen Preis und die bestehende Originalbild-Zuordnung.
- Auswahl, Suchbegriff, Filter, eingeklappte Filteransicht und Listenposition werden mit dem bestehenden Sitzungsspeicher erhalten. Bei Rücknavigation auch nach pageshow wiederherstellen und bei eigener Benutzerinteraktion abbrechen.
- Geschmacksvorschau nur aus taste oder dem vorhandenen Gaumen-Text; keine erfundenen Aromen, Preise oder Verfügbarkeiten.
- Details: Größe im Preisbereich einmal anzeigen; Sensorik als Auge/Nase/Gaumen/Finale aus dem vorhandenen Text; vollständiger Weinguttext mit aufklappbarem Rest; Artikelnummer weiter unten.
- Kurzer Suchplatzhalter; bisherige Suche einschließlich Artikelnummer und Rebsorten unverändert.
- Mobile Karten dürfen keine festen Texthöhen oder abgeschnittenen Titel bekommen. Nach-oben-Pfeil und Suchlupe müssen beim Herunterscrollen zuverlässig erreichbar sein. Keine pauschale Kollisionsausblendung wegen Kartentexten; beide Knöpfe getrennt und mit Abstand positionieren.
- Primärfarbe bleibt #004438, bestehende goldene Sekundäraktionen und Fokusmarkierungen bleiben erhalten.
- Rebsortenlinks, Originalbilder, Logos, Wasserzeichen, Bewertungen, Daten, bestehender Instagram-Dialog und geschützter Social-Block bleiben unverändert.
- WINEFUNDAY_LINK_PREVIEW_V1 und dessen Metadaten/Bild bleiben erhalten.

## Prüfung
Mit dem vorhandenen Node: node --test tests/catalog-ux.test.cjs
Zusätzlich Syntaxprüfung aller Inline-Skripte und Browserprüfung der Liste, Größenwechsel, exakten Artikelsuche, Detailseite, Textaufklappung, Rebsortenlinks, Filter und Rücknavigation.
Am 04.12.2026 lokal geprüft: 465 aktive Artikel mit Preis, vollständig erhalten in 422 Karten; 35 Gruppen mit mehreren Größen. Browserprüfung auf 320/390 px und Desktop; kein horizontaler Überlauf. Keine Bewertungsabgabe, Bestellung oder Veröffentlichung auf Instagram im Test.
Die Veröffentlichung ist nach Prüfung des Git-Commits, Vercel-Deployments und des öffentlichen Ergebnisses zu bestätigen. wines.json, analytics.js, insight.js und Bilddateien sind nicht Bestandteil dieser Änderung.


## Länderfilter und Suche · 05.12.2026
Marker: WINEFUNDAY_WINE_SEARCH_V1. Eigentümerauftrag anhand der mobilen Weinkarte.
- wine-search.js ist die gemeinsame, reine Suchlogik für die Entdeckeransicht und die klassische Weinkarte. In beiden HTML-Dateien vor dem jeweils aufrufenden Skript laden; bei Änderungen die Versionsparameter mitführen.
- Länderwerte mit/ohne Flagge und bekannte Schreibvarianten erhalten denselben sichtbaren Filterwert mit Flagge. Italien, Österreich und Spanien erscheinen jeweils einmal. Vergleiche und wiederhergestellte alte Länderfilter verwenden dieselbe Normalisierung. Keine Quelldaten, Artikel, Preise oder Verfügbarkeiten ändern oder ausblenden.
- Die öffentliche wines.json kommt über die bestehende Projektweiterleitung aus dem Weinmaster. Die statische Repository-Datei ist kein Ersatz für diesen Live-Datenstand. Weiterleitung und Datenquelle unverändert lassen.
- Suche über Name, offiziellen Namen, Produzent, Jahrgang, Artikelnummer, Rebsorten, Land, Region, Ort und Kategorie. Alle Suchwörter müssen passen, unabhängig von Reihenfolge, Großschreibung, Akzenten, Umlaut-Umschrift und Apostrophen.
- Die Fehlertoleranz gilt allgemein für alle Wein- und Produzentennamen. Keine Sonderfall-Aliasliste für Gaia/Gaja. Genaue Treffer stehen in Ergebnissen und Vorschlägen vor ähnlichen Treffern. Vorschläge verwenden unveränderte Namen und Produzenten aus dem Weinmaster; Suchfehler dürfen keine Schreibvarianten in den Quelldaten erzeugen.
- Ein eingefügter, fehlender oder falscher Buchstabe bzw. benachbarter Buchstabendreher ist bei Wörtern ab drei Buchstaben zulässig; ab acht Buchstaben sind höchstens zwei solche Änderungen zulässig. Das gilt auch für zusammengeschriebene zusammengesetzte Namen. Keine Fehlertoleranz für Jahre, Zahlen oder Artikelnummern; vollständige Artikelnummern finden ausschließlich den exakten Artikel.
- Ähnliche Suchvorschläge tragen den Hinweis „Ähnlicher Treffer · meinten Sie?“. Haben die Ergebnisse ausschließlich unscharfe Treffer, weisen beide Weinkarten darauf hin. Identische Namen/Produzenten/Jahrgänge werden in Vorschlägen einmal angeboten, auch bei mehreren Formaten. Ausgewählte Vorschläge übernehmen die hinterlegte Schreibweise in die Suche.
- Vorschläge und Ergebnisliste verwenden dieselben aktiven Filter einschließlich Kategorie und Sommelier-Auswahl. Ein Filterwechsel schließt alte Vorschläge. Keine trefferfremden Vorschläge aus anderen Ländern oder Kategorien anzeigen.
- Aktive Kategorie-, Länder-, Regionen-, Produzenten- und Rebsortenfilter gelten weiter. Rückwege, Sitzungsspeicher, Gruppierung von Flaschengrößen, Merkliste, Bilder und geschützte Social-/Analytics-Blöcke erhalten.
- Prüfung: node --test tests/wine-search.test.cjs tests/catalog-ux.test.cjs. Der Suchtest verwendet die bestehende index.html-Logik in einer isolierten DOM-Testumgebung ohne Browser- oder Netzwerkzugriff. Zusätzlich gegen den öffentlichen Live-Katalog prüfen, da dieser aktueller als die statische Repository-Datei sein kann.

Am 05.12.2026 geprüft: 22 Tests gegen den aktuellen Repository-Stand sowie 14 Such-/Listen-Tests gegen den öffentlichen Live-Katalog mit 500 aktiven Artikeln. Systematische Einfüge-, Lösch-, Ersetzungs- und Buchstabendreher-Prüfungen an je einem Wein- und Produzentenwort jedes Artikels (1.000 geprüfte Felder). Zusätzlich verschiedene kurze und lange Namen, genaue Artikelnummern/Jahre, Rangfolge, unveränderte Daten, Vorschlagsauswahl, Filterwechsel und Rückwege mit der echten index.html-Logik geprüft. Sechs eindeutige Länder mit Flaggen; Gaia/Gaja findet alle 18 vorhandenen Gaja-Artikel durch dieselbe allgemeine Fehlertoleranz. Keine Browserbedienung während der noch offenen manuellen Browserübernahme; die Prüfung erfolgte mit echter Listenlogik in der isolierten Testumgebung.


## Verbindliche Namensschreibweisen · 05.12.2026
Gaja ist der Produzent. Gaia & Rey ist der offizielle Weinname; beide Schreibungen sind deshalb in unterschiedlichen Feldern korrekt. „Gaia“ als Eingabe für den Produzenten ist ausschließlich eine tolerierte Suchanfrage und keine zweite Produzentenschreibweise. Suchlogik darf weder Daten noch angezeigte Namen umbenennen. Herstellerbeleg: https://wilsondaniels.com/wine/gaja/gaia-rey-langhe-dop/; Weingut: https://www.gaja.com/.

493 der 500 veröffentlichten Artikel enthalten bereits einen offiziellen Namen im Weinmaster (officialName oder official_name). Beide Feldformen werden durchsucht. Der gesamte Katalog wurde auf leere Namen/Produzenten, offensichtliche Zeichenfehler, Schreibvarianten und nahe Buchstabenabweichungen zum hinterlegten offiziellen Namen geprüft. Das ist keine unabhängige Hersteller- oder Etikettenbestätigung jedes einzelnen Datensatzes.

Drei konkrete Korrekturen wurden über die bestehende, revisionsgesicherte cellar_save-Funktion einschließlich Änderungsverlauf gespeichert und in der öffentlichen wines.json zurückgelesen:
- RÖ504-1-22: OP Eximium → Opus Eximium.
- RÖ504-2-20: OP Eximium, Magnum → Opus Eximium, Magnum.
- WI525-1-25: Gaja Ca' Marcanda → Gaja – Ca’Marcanda, entsprechend der bereits verwendeten Produzentenform des Promis.
Quellen: https://www.gesellmann.at/en/shop/wines/opus-eximium und https://wilsondaniels.com/content/celebrating-30-years-of-camarcanda-and-our-italian-women-winemakers.
Je ein bestehender Master-Änderungsauftrag ist angelegt; dessen Excel-/Copilot-Abschluss steht noch auf pending. Für diese drei Änderungsaufträge wurde keine externe E-Mail versendet. Artikel-IDs und alle anderen Felder wurden zurückverglichen und sind unverändert.

Offen: RF201-1-89, Chambertin-Clos de Bèze 1989. Der bisherige Eintrag „Domaine Clos de Bèze“ ist als Produzent nicht eindeutig belegt; Bild und Quellenbeleg fehlen. Der Eigentümer prüft das Etikett nächste Woche. Auf seinen ausdrücklichen Wunsch wurde am 05.12.2026 um 15:37 Europe/Berlin eine einmalige E-Mail-Erinnerung an seine bestätigte Geschäftsadresse versendet und vom SMTP-Server angenommen. Kein neuer Automationsauftrag. Keinen Produzenten raten und die Zuordnung nicht aus anderen Jahrgängen oder Nachbarartikeln übernehmen.


## Abhängiger Regionenfilter · 05.12.2026
Eigentümerauftrag: Bei ausgewähltem Land nur die zugehörigen Weinregionen anbieten.
Marker: WINEFUNDAY_COUNTRY_REGIONS_V1 in index.html. options(key, source=catalog) kann eine gefilterte Datengrundlage erhalten. syncRegions aktualisiert die verfügbaren Regionen vor jedem Listenabgleich anhand des ausgewählten Landes. Länder mit und ohne Flaggen werden über die gemeinsame Normalisierung verglichen. Die bestehende Zusammenfassung von Côtes de Provence zu Provence gilt weiterhin.
Eine vorhandene Region bleibt erhalten, solange sie zum Land gehört. Bei einem Wechsel zu einem unpassenden Land wird ausschließlich die Region zurückgesetzt. Suchtext und andere Filter bleiben bestehen. Ohne Land erscheinen alle Regionen. Auch Entfernen des Länderchips, Filter zurücksetzen und Wiederherstellen der Liste nach einem Detailbesuch führen denselben Abgleich aus; gültige Kombinationen bleiben gespeichert, ungültige alte Länder-/Regionenpaare werden bereinigt. Keine Katalog-, Preis- oder Bilddaten geändert.
Prüfung: echte index.html-Handler für alle sechs Länder, unpassenden Länderwechsel, Suchtext-/Filtererhalt, Länderchip entfernen, vollständigen Reset und passende/unpassende gespeicherte Filterkombinationen. Zusätzlich bestehende Such- und Gruppierungstests gegen statischen und öffentlichen Katalog ausführen. Browserprüfung bleibt bis zur Rückgabe der ausstehenden manuellen Übernahme offen.


## Kleineres Merkliste-Symbol auf Weinkarten · 05.12.2026
Eigentümerwunsch anhand der mobilen Weinliste. Marker WINEFUNDAY_WISHLIST_COMPACT_CARD_V1 in wishlist.css: sichtbarer Kreis 36 statt 44 px, Weinglas-Herz 19 statt 23 px. Die tatsächliche Buttonfläche bleibt 44 × 44 px. Ein um 4 px eingerücktes Pseudoelement zeichnet den kleineren Kreis; ausgewählter Zustand und Tastaturfokus bleiben erhalten. Die Änderung ist auf direkte Merkliste-Buttons in .wine-card begrenzt. Detailseite, Merkliste-Navigation, Merkliste-Seite und Sommelier-Empfehlungen behalten ihre Größen. index.html lädt die CSS-Datei mit aktualisierter Versionskennung. Keine JavaScript-, Wein-, Bild- oder Suchänderung. Keine zusätzliche Browserprüfung während der noch ausstehenden manuellen Übernahme.


## Nach-oben-Pfeil und schnelle Suchlupe · 05.12.2026
Eigentümerauftrag: die kleinen Schnellzugriffe in der Entdeckeransicht wieder bereitstellen. Marker WINEFUNDAY_QUICK_NAV_V1. Die frühere elementsFromPoint-Prüfung in installToTop blendete den Pfeil auch über normalen Kartentexten aus; diese pauschale Ausblendung ist aufgehoben. Ab 360 px Scrollposition erscheinen der vorhandene kleine Pfeil rechts unten und eine separate kleine Lupe mit Abstand links daneben. Bei einem offenen nativen Dialog bleiben beide verborgen. Auf Detailseiten ohne q-Suchfeld bleibt die Lupe verborgen. Am Seitenanfang werden beide ausgeblendet. Scroll-, Resize-, pageshow- und VisualViewport-Ereignisse aktualisieren den Zustand.
Die Lupe scrollt sofort zum vorhandenen Suchfeld und fokussiert es innerhalb des ursprünglichen Klicks, damit die mobile Tastatur geöffnet werden kann. Suchtext und Filter werden nicht gelöscht. Der Pfeil scrollt nach oben und berücksichtigt reduzierte Bewegung. Beschriftungen, deaktivierter Zustand versteckter Knöpfe und Fokusmarkierungen bleiben erhalten. Klassische Weinkarte und ihre bereits vorhandenen Such-/Nach-oben-Knöpfe bleiben unverändert. Daten, Gruppierung, Merkliste und Länder-/Regionenfilter bleiben erhalten. Die drei betroffenen UI-Dateien haben aktualisierte Versionskennungen. Interaktionsprüfung erfolgt in isolierter DOM-Testumgebung; Browserprüfung erst nach Rückgabe der ausstehenden manuellen Übernahme.


## Größenwechsel ohne erneutes Öffnen · 05.12.2026
Eigentümermeldung: Nach Auswahl einer Flaschengröße öffnet sich die native Größenauswahl erneut. Ursache im tatsächlichen index.html-change-Handler: Nach Ersetzen der Karte wird das neue select programmgesteuert fokussiert. Marker WINEFUNDAY_SIZE_PICKER_FOCUS_V1: Der Fokus geht stattdessen mit preventScroll auf den Detail-Link der aktualisierten Karte. Damit wird kein neuer Größenpicker fokussiert; Tastaturnutzer bleiben bei derselben Weinkarte und können die Größenauswahl per Tab erneut erreichen. Die Kartenerneuerung mit exakter Artikel-ID, Preis, Bild und anschließender Merkliste-Dekoration sowie selectedSizes im Sitzungsspeicher bleiben unverändert.
Gezielter Regressionstest mit den tatsächlichen index.html-Handlern und allen fünf Formaten der La-Cuvée-Gruppe: Der bisherige Stand fokussiert den Picker fünfmal und fällt durch; nach der Korrektur kein Picker-Fokus, genau eine Kartenaktualisierung pro Auswahl, richtige Artikelverknüpfung/Option/Preis und gespeicherte Größe. Eine echte mobile Browserprüfung bleibt bis zur Rückgabe der ausstehenden manuellen Übernahme offen.


## Letzte Flasche · Eigentümerfreigabe 05.12.2026
Die am 01.12. vorbereitete öffentliche Kennzeichnung wurde am 05.12. im Hauptchat ausdrücklich freigegeben. Marker WINEFUNDAY_LAST_BOTTLE_V1. Goldene Plakette „Letzte Flasche“ in Karten, Weinprofil, klassischer Weinkarte sowie Weinkeller-Service- und Admin-Liste/Detail. Die exakte Artikel-ID der ausgewählten Flaschengröße ist maßgeblich; keine Übertragung auf andere Formate oder Jahrgänge.
Der isolierte lesende Supabase-Endpunkt last-bottle gibt ausschließlich Artikel-IDs mit genau einer rechnerisch verbleibenden Flasche und checked_at aus. Der bestehende öffentliche Gastkatalog bestimmt die erlaubten aktiven Artikel mit Preis. Keine Rohbestände, Einkaufs-, Personen- oder Bestellinformationen veröffentlichen. Berechnung aus bestehendem cellar_stock: max(0, baseline - ordered) === 1; nur ohne vorhandenen Zähler auf last_inventory_stock zurückgreifen. Unbekannte, ungültige oder negative Werte ergeben keinen Hinweis. Bestehende weinkeller-Function, Authentifizierung, Datenbankrechte und Bestandsdaten werden nicht geändert.
Beim Öffnen, bei Rückkehr zum Fenster und alle 60 Sekunden auf einer sichtbaren Seite frisch prüfen; bei Fehler Plaketten ausblenden. Dynamisch neu gerenderte Karten und Größenwechsel verwenden denselben aktuellen ID-Satz. Fokus, Filter und Listenposition erhalten. Der öffentliche Dienst verwendet keine Browser- oder Benutzergeheimnisse; sein vorhandener Service-Zugang bleibt serverseitig. CORS auf die freigegebenen App-Origins begrenzt, nur GET. Kein Push oder Testauftrag.

Verifikation am 05.12.2026: 31 vorhandene Such-/Karten-/Navigationsprüfungen einschließlich artikeltreuem Bestands-Badge beim Größenwechsel bestanden; isolierte API-/Darstellungstests sowie 14 Rechengrenzfälle bestanden. Öffentliche Function last-bottle v1 live mit 48 zulässigen Artikel-IDs geprüft, alle im aktuellen öffentlichen Katalog mit 500 Artikeln; RI132-1-19 enthalten. Nur Artikel-IDs und checked_at im Ergebnis. Schreibmethode POST 405, fremder Origin 403. Weinkeller-Frontend dpl_N3ayGMgcerFVshpk4aAhqKHubbws aus den 49 vollständigen Quelldateien des vorherigen Standes bereitgestellt; 45 Dateien einschließlich vercel.json unverändert über ihre exakten Prüfsummen erhalten. Neue Version nur in den beiden JS-Dateien und deren HTML-Einbindung. Keine Änderung der bestehenden weinkeller-Function v60. Visuelle Browserprüfung wegen ausstehender manueller Übernahme noch offen.
