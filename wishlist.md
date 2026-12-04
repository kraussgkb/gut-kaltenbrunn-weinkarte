# WINEFUNDAY Merkliste · 04.12.2026
Marker WINEFUNDAY_WISHLIST_V1. Eigentümerauftrag: ein Weinglas mit herzförmiger Glasfront am Wein; eine zentrale Merkliste sammelt die markierten Artikel und bietet dort den E-Mail-Versand an. Kein E-Mail-Formular mehr auf einzelnen Weinprofilen oder unter Sommelier-Ergebnissen.

- Ein Weinglas mit herzförmiger Glasfront auf jeder Karte, am Titel des Weinprofils und bei jeder Sommelier-Empfehlung. Erneutes Antippen entfernt nur den exakten Artikel.
- Zentraler Link Merkliste mit Anzahl. /merkliste.html zeigt alle gemerkten Weine und genau ein gemeinsames Formular.
- Speicherung ausschließlich als {version:1,wineIds:[...]} unter winefunday.wishlist.v1 im lokalen Browser. Keine E-Mail-Adresse, Besucherkennung, Anmeldung oder Geräte-Fingerabdruck. Geräte/Browser bleiben getrennt. Andere Tabs desselben Browsers werden über storage aktualisiert. Gesperrter Speicher: transparente vorübergehende Auswahl im Seitenspeicher.
- IDs erhalten Jahrgang und Flaschengröße. Flaschengrößen wechseln niemals die bereits gemerkte ID. Keine Preise, Bilder oder Weinmaster-Daten ändern.
- Maximal 100 Artikel. Kein Abschneiden auf die bisherigen vier Sommelier-Empfehlungen. Server prüft aktuelle erlaubte Originalartikel, Preise und Verfügbarkeit. Nicht mehr verfügbare IDs bleiben in der Liste, werden gekennzeichnet und verhindern den Versand bis zur Entfernung. Fehler löschen keine Auswahl.
- Ursprüngliche Erstquellenbilder, keine leeren img-src, kein Durchprobieren von Dateiendungen. Nur ein expliziter Original-Bildpfad je gemerktem Artikel, Bilder laden verzögert.
- E-Mail ausschließlich nach ausdrücklichem Klick auf Meine Merkliste senden. Die Liste wird nach Versand nicht automatisch gelöscht. Während der Übertragung sind Listenänderungen gesperrt; keine automatischen Mehrfachsendungen.
- Vorhandene separate unmarkierte Newsletter-Option, Bestätigungslink, Abmeldung, private Eigentümerprüfung, Versandgrenzen, idempotente Anfrage-ID und Aufbewahrung bleiben erhalten.
- Backend wine-mail v2 ergänzt source=wishlist und bis zu 100 Artikel; wine/sommelier behalten vier als bisherige API-Obergrenze. Öffentliche Request-Größe 16 KiB, sonstige Sicherheitsprüfungen unverändert.
- Migration wine_mail_wishlist_source_and_full_selection ergänzt ausschließlich vorhandene Quellen-/Auswahl-Constraints und die Quellenvalidierung der invoker-RPC wine_mail_claim. Keine neue Tabelle, Rolle, Freigabe, Geheimnisse oder Versandautomation. RLS und private Grants bleiben bestehen.
- Quelle für Neuinstallation: Synchronisierung/wine-mail-setup.sql. Die bereits angewandte Migration nicht blind wiederholen.
- Bestehende Projektweiterleitung der privaten Kontakt-API unverändert erhalten; siehe deployment/wine-mail-project-route.json.

## Dateien
wishlist-store.mjs, wishlist.js, wishlist.css, merkliste.html. Gezielte Einbindung in index.html und sommelier.html; alte direkte Formularaufrufe aus sommelier.js und wine-mail-form.js entfernt. Geteiltes Formular weiterhin für E-Mail, Bestätigung und Newsletter. Angepasste Backend-Quellen unter supabase/functions/wine-mail; api/wine-mail.mjs und Datenschutzhinweis.

## Prüfungen
30 automatisierte Prüfungen einschließlich exakter Flaschengrößen/Jahrgänge, Persistenz nach Neuladen, getrennter Browser, mehrerer Tabs, beschädigtem/gesperrtem Speicher, maximaler Anzahl, gesamter E-Mail-Auswahl und vorhandener Sommelier-/Katalog-/Zugriffsschutztests.
Echter Datenbanktest mit sieben Artikeln und privaten Rechten in vollständig zurückgerollter Transaktion; kein Testkontakt bleibt gespeichert und kein Newsletter wird angemeldet.
Lokale Browserprüfung mit öffentlichem aktuellem 500er-Katalog; sieben Artikel und beide La-Cuvée-Größen bleiben nach Navigation/Neuladen erhalten. Nur simulierter Versand an reservierte example.invalid-Adresse; kein SMTP-Versand. Richtiger Payload source=wishlist, wineCount=7, newsletter=false, smtpUsed=false bestätigt.
Private Kontaktverwaltung und bestehende SMTP-Verbindung unverändert. Echter Testversand bleibt separat freigabepflichtig nach vorheriger automatischer Ablehnung; nicht über andere Wege umgehen.
Elf geschützte Dateien einschließlich Weindaten, Bildzuordnungen, Social und Sommelier-Kern unverändert rückverglichen.

## Copilot-Fortsetzung
Aktuelles main lesen und ausschließlich diese Merkliste weiterbearbeiten. WINEFUNDAY_WINE_MAIL_V1, WINEFUNDAY_CATALOG_UX_V1, WINEFUNDAY_LINK_PREVIEW_V1 und sämtliche Social-/Bildschutzregeln erhalten. Keine direkte E-Mail-Box am Wein wiederherstellen und keine Auswahl beim Größenwechsel zusammenführen. Keine Besucherprofile oder Newsletter-Zustimmungen aus dem Herz ableiten.


## Symbolkorrektur des Eigentümers · 04.12.2026
Das bisherige Herzsymbol ist durch ein stilisiertes Weinglas ersetzt: herzförmiger Kelch, Stiel und Fuß. Gemerkt = gefüllte herzförmige Glasfront; Stiel und Fuß bleiben als Kontur sichtbar. Alle Merkbuttons und der Merkliste-Link verwenden dieselbe SVG-Funktion wineGlassIcon. Bedienung, Datenhaltung und Versand bleiben unverändert. Sichtbare Hilfe- und Datenschutztexte sowie Asset-Versionen sind angepasst. Die bestehenden CSS-/Datenattributnamen sind aus Kompatibilitätsgründen erhalten.


## Abstand am Weinprofil · 04.12.2026
Die Kategorie-Markierung und die Titelzeile stehen wieder mit sichtbarem Abstand. Ursache: Beim Einfügen des Merkbuttons war der ursprüngliche obere h1-Abstand entfallen. Ausschließlich `.detail-summary .content>.tag+.wishlist-title` erhält 16px oberen Abstand; ohne Kategorie bleibt das Layout unverändert. Die CSS-Version in index.html ist aktualisiert. Wein-, Bild-, Filter- und Merklisten-Daten bleiben unverändert.


## Merkliste und Instagram in der Weinliste · 04.12.2026
Eigentümerkorrektur: Der zentrale Merkliste-Link steht in der Weinliste mittig unter dem Instagram-Link, unmittelbar vor Weinanzahl und Filter-zurücksetzen. Er sitzt nicht mehr oben in der Filterkarte. Kompakter grüner Button, mindestens 48px hoch und 208px breit, kontrastierender Zähler; Merkfunktion, Auswahl und Detail-/Sommelier-Navigation bleiben unverändert. Die Navigation wird bei Filteränderungen nicht dupliziert.
Nur der Instagram-Link unter Sommeliers Choice erhält Kamera-SVG, hellen Hintergrund, Beschriftung „Inspiration auf Instagram“, Profilname und externen Pfeil. Ziel, neuer Tab und rel-Schutz bleiben erhalten. Die geschützte Social-/Community-Sektion in insight.js/analytics.js ist unverändert. Versionsparameter in index.html aktualisiert.


## Gestaltung der Merkliste · 04.12.2026
Eigentümerauftrag: Logo freigestellt mittig, Merkliste ansprechender gestalten. Verwendet wird das bereits veröffentlichte transparente Original `hofladen/winefunday-original.png` (WINEFUNDAY Social Club, LA mit echter Alpha-Transparenz, 1254×1254). Quelle bleibt unverändert; die ältere rechteckige Wortmarke wird ausschließlich auf merkliste.html ersetzt.
Zentrierter Kopf mit Logo, zwei klaren Rückwegen, kurzer Einleitung und Auswahlzähler. Ruhige weiße Weinkarten auf warmem Hintergrund; Speicherhinweis sichtbar im Fußbereich. Der vorhandene Mailbereich wird nur innerhalb .wishlist-page gestaltet. Ab 920px stehen Auswahl und Mailbereich nebeneinander; mobil untereinander. Leere Auswahl erhält einen klaren Einstieg zurück zur Weinkarte.
Keine Änderung an wishlist.js, Auswahl-IDs, Browser-Speicherung, Weinbildern/-preisen, Versand, Newsletter-Einwilligung oder Datenschutzregeln. E-Mail-Eingabe und Newsletter bleiben freiwillig/getrennt; vorhandene Status-, Fehler- und Retry-IDs bleiben erhalten. Keine echte E-Mail-Prüfung ohne die weiterhin ausstehende separate Versandfreigabe. CSS außerhalb der Merkliste und sämtliche geschützten Social-/Katalog-/Detail-Änderungen erhalten.
