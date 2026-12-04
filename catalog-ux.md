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
- Mobile Karten dürfen keine festen Texthöhen oder abgeschnittenen Titel bekommen. Nach-oben-Button darf Flaggen, Preise, Auswahl oder andere Bedienelemente nicht überdecken.
- Primärfarbe bleibt #004438, bestehende goldene Sekundäraktionen und Fokusmarkierungen bleiben erhalten.
- Rebsortenlinks, Originalbilder, Logos, Wasserzeichen, Bewertungen, Daten, bestehender Instagram-Dialog und geschützter Social-Block bleiben unverändert.
- WINEFUNDAY_LINK_PREVIEW_V1 und dessen Metadaten/Bild bleiben erhalten.

## Prüfung
Mit dem vorhandenen Node: node --test tests/catalog-ux.test.cjs
Zusätzlich Syntaxprüfung aller Inline-Skripte und Browserprüfung der Liste, Größenwechsel, exakten Artikelsuche, Detailseite, Textaufklappung, Rebsortenlinks, Filter und Rücknavigation.
Am 04.12.2026 lokal geprüft: 465 aktive Artikel mit Preis, vollständig erhalten in 422 Karten; 35 Gruppen mit mehreren Größen. Browserprüfung auf 320/390 px und Desktop; kein horizontaler Überlauf. Keine Bewertungsabgabe, Bestellung oder Veröffentlichung auf Instagram im Test.
Die Veröffentlichung ist nach Prüfung des Git-Commits, Vercel-Deployments und des öffentlichen Ergebnisses zu bestätigen. wines.json, analytics.js, insight.js und Bilddateien sind nicht Bestandteil dieser Änderung.
