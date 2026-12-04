# WINEFUNDAY Weinpost · 04.12.2026
Marker: WINEFUNDAY_WINE_MAIL_V1. Vom Eigentümer freigegeben: Weinauswahl per E-Mail, freiwilliges separates Newsletter-Opt-in, private Kontaktverwaltung und Export bestätigter Adressen.

## Betreiber
WINEFUNDAY · Dominik Krauß · Kaltenbrunn 1 · 83703 Gmund.
Vom Eigentümer im Chat am 04.12.2026 bestätigt. Bestehender geprüfter Absender service@winefunday.com.

## Ablauf
- Detailseite: aktuellen Wein senden. Sommelier: die aktuell gezeigte Auswahl einschließlich optionaler Zusatzempfehlung (maximal vier Artikel) senden.
- Frontend übergibt ausschließlich E-Mail-Adresse, Artikel-IDs, Quelle, Anfrage-ID, optionale ausdrückliche Newsletter-Zustimmung und den exakt angezeigten Einwilligungstext. Keine Sommelier-Freitexte, keine Personalisierung aus Besuchshistorien.
- Preise, Bilder und Artikellinks werden serverseitig aus der aktuellen öffentlichen Weinkarte gebildet. Keine Preis- oder Bildänderungen im Weinmaster.
- Mail mit Text- und HTML-Version; nur eigene Originalbilder, keine Tracking-Pixel oder personenbezogenen Weiterleitungslinks.
- Newsletter-Checkbox bleibt unmarkiert. Eine neue Anmeldung ist erst nach ausdrücklichem Klick auf der Bestätigungsseite aktiv. Bestätigungslink 48 Stunden gültig; GET oder Mail-Scanner aktivieren nichts. Einmalige Zusendung ohne Opt-in ist möglich.
- Bestehendes bestätigtes Abo wird durch eine weitere Einmalanfrage nicht verändert. Abmeldung sperrt weitere Newsletter und entwertet ausstehende Bestätigungen.
- Stabile Anfrage-ID, atomarer Claim, feste Message-ID, keine automatische Wiederholung bei unklarem SMTP-Ausgang. SMTP-Annahme ist kein Beleg für Eingang im Postfach.
- Limits: fünf Minuten zwischen Anfragen derselben Adresse, maximal drei pro Stunde und sechs pro Tag; zusätzlich pseudonymisierte IP-Begrenzung und ein globales Tageslimit.
- Keine automatische Newsletter-Kampagne oder Nachricht an bestehende Kontakte wird durch diese Änderung ausgelöst.

## Zugriff und Datenbank
Projekt ohyrmkopbjgevgzucila (EU Irland). Neue Tabellen wine_mail_settings, wine_mail_contacts, wine_mail_requests, wine_mail_tokens, wine_mail_consent_events, wine_mail_limits. RLS an; keine Rechte für PUBLIC, anon oder authenticated. Nur service_role im Backend.
Neue Edge Function wine-mail. verify_jwt=false, da öffentliche Anforderung und gesonderte eigene Authentifizierung: signierter Formularnachweis, gehashte zufällige Bestätigungs-/Abmeldetokens und bestehende HttpOnly-Weinkeller-Sitzung für den Eigentümer.
Kontaktverwaltung: /wein-kontakte.html. Owner-API /weinkeller/wine-mail-api empfängt die bestehende Cookie-Path=/weinkeller-Sitzung. Autorisierung erfolgt über den vorhandenen /weinkeller/api/session-Endpunkt einschließlich seiner Sperr-/Team-Prüfung, danach zusätzlich feste Freigabe nur für d.krauss@kaefer-gut-kaltenbrunn.de und role=admin. Andere Administratoren erhalten keinen Zugang.
CSV-Export enthält ausschließlich aktuell bestätigte Newsletterkontakte, mit Status und Zeitpunkten, UTF-8-BOM und Schutz vor Tabellenformeln. Keine Kontaktadressen in URLs, Logs, Git oder Analysedaten.

## Bestehende Mailverbindung
SMTP wird ausschließlich im Cloud-Arbeitsspeicher über die vorhandene service_role-RPC gkb_reservation_mail_credentials und den bestehenden authentifizierten Bestell-Backend-Endpunkt /api/bridge/cloud-config bezogen. Keine SMTP-Geheimnisse in neuen Dateien oder Umgebungsvariablen. Keine Änderungen an Bestell- oder Reservierungsfunktionen.
Nodemailer fest auf 9.0.1, wie bei der vorhandenen Anbindung. TLS Port 465, Zertifikatsprüfung bleibt aktiv.

## Aufbewahrung
Einzelaufträge, reine Einmal-Kontakte und abgemeldete Kontakte: interne Ablaufzeit 29 Tage plus tägliche Bereinigung (Puffer für die zugesagten höchstens 30 Tage).
Bestätigte Newsletterkontakte bleiben bis Widerruf gespeichert. Bestätigungslinks 48 Stunden. Getrennte Nachweise enthalten pseudonymisierte E-Mail-Zuordnung statt Klartextadresse und laufen nach höchstens drei Jahren ab. Limits werden nach höchstens zwei Tagen entfernt.
Ein enger pg_cron-Job wine-mail-retention-v1 um 03:17 UTC löscht ausschließlich diese neuen Weinpost-Daten. Er ist keine Versandkampagne und keine neue Codex-Automation.
Schemaquelle: Synchronisierung/wine-mail-setup.sql. Bereits über Migrationen eingerichtet; nicht noch einmal blind gegen dieselbe Datenbank ausführen.

## Dateien
Frontend: wine-mail-form.js, wine-mail.css, wine-mail-actions.js, wine-mail-admin.js, weinpost.html, wein-kontakte.html, weinpost-datenschutz.html.
Vercel-Proxy api/wine-mail.mjs; Fallback-Rewrite in vercel.json. Produktion: projektweite exakte Vercel-Route /weinkeller/wine-mail-api → https://ohyrmkopbjgevgzucila.supabase.co/functions/v1/wine-mail VOR der bestehenden allgemeinen Weinkeller-Route. Die Projektregeln haben Vorrang vor vercel.json. Konkrete Konfiguration unter deployment/wine-mail-project-route.json. Die sechs bestehenden Weiterleitungen wurden unverändert rückverglichen; die gemeinsame Weinkeller-Edge-Function wurde nicht geändert. Backend-Quellen unter supabase/functions/wine-mail.
Gezielte Einbindungen in index.html, sommelier.html und sommelier.js. Vorhandene Suche, Filter, Größenauswahl, Rücknavigation, KI-Beratung und geschützter Social-Block bleiben erhalten.
WINEFUNDAY_LINK_PREVIEW_V1 und WINEFUNDAY_CATALOG_UX_V1 schützen.

## Prüfungen und Fortsetzung
Node: node --test tests/wine-mail.test.mjs tests/catalog-ux.test.cjs tests/sommelier-flavor-input.test.mjs tests/sommelier-session.test.mjs
Datenbank: tests/wine-mail-db.sql führt Testkontakte in einer vollständig zurückgerollten Transaktion aus; niemals echte Kontakte zum Test benutzen.
Zusätzlich: Syntaxprüfung, negative öffentliche API-/Zugriffstests, RLS-/Grant-Rückvergleich und Supabase-Sicherheitsprüfung. Bestehende projektfremde Advisor-Meldungen nicht im Rahmen dieser Änderung umstellen.
Bei SMTP-Störung keine Versandannahme behaupten; frontend zeigt konkrete Fehlermeldung. Bei uncertain/sending keine zweite Mail automatisch auslösen.
Veröffentlichung erst mit Vercel-Commit-/Deployment-Abgleich und Live-Prüfung bestätigen. Produktionsbeleg wird nach erfolgreicher Live-Prüfung separat erstellt.


## Produktionsbeleg 04.12.2026 · Europe/Berlin
- Code-Release e9b9a0fe5b1992dad6c0deb2fc026f3b145490cd; Deployment dpl_GjqbfgW9rbTY6aBhwbPxzahUnNPH READY auf www.winefunday.de.
- Supabase wine-mail Version 1 ACTIVE. readiness: storageReady=true, mailReady=true, operatorReady=true, available=true. SMTP verify authentifiziert nur; versendet keine E-Mail.
- Projektweiter Routing-Fix: Version 1b46b332-11ea-4823-9e78-787c0d9ca572; Route 1c27a304-58e1-4e60-a09c-00f89c0825a1 vor aa84c319-b1f4-4a39-8a33-e57d6790158c. Alle sechs bestehenden Regeln bytegleich in den fachlichen Feldern.
- Negativer Live-Zugriff /weinkeller/wine-mail-api: HTTP 401 login_required, Cache-Control no-store. Browser zeigt reguläre vorhandene Anmeldung. Positiver Live-Owner-Zugriff in dieser Sitzung nicht geprüft; Eigentümerprüfung und Rollenfälle automatisiert mit Fixtures getestet.
- 24 Node-Prüfungen bestanden. DB-Test vollständig zurückgerollt; keine Testkontakte übrig, keine neuen wine_mail-Sicherheitsbefunde.
- Live-Detailformular sichtbar, Newsletter-Checkbox unmarkiert, kein horizontaler Überlauf. Keine produktiven Wein-/Bild-/Preisänderungen.
- Echtversand noch nicht durchgeführt: automatische Freigabeprüfung verlangt zusätzliche ausdrückliche Zustimmung für Empfänger und Testinhalt. Nicht über andere Ausführungswege umgehen. Kein Newsletter-Opt-in für den Eigentümer angelegt.

- Live-Sommelier: drei Empfehlungen plus Zusatzempfehlung und E-Mail-Formular vollständig angezeigt; Newsletter unmarkiert, kein horizontaler Überlauf. Keine Adresse eingegeben und kein Versand ausgelöst.


## Eigentümerkorrektur: zentrale Merkliste · 04.12.2026
Die direkte E-Mail-Box am Wein und unter Sommelier-Empfehlungen wird durch das Herz ersetzt. Versand ausschließlich gesammelt in /merkliste.html. Backendquelle wishlist, bis zu 100 Artikel; separate Newsletter-Zustimmung unverändert. Siehe wishlist.md für Datenhaltung, Dateiliste, Prüfungen und Copilot-Fortsetzung. Frühere Beschreibung direkter Formularaufrufe ist dadurch überholt.


## Instagram in der Weinauswahl-E-Mail · 04.12.2026
Eigentümerauftrag: zentraler Instagram-Link mit passendem Text in jeder angeforderten Weinauswahl und Merkliste. Unter den Weinartikeln erscheint ein mittig gesetzter, heller Abschnitt mit „Noch mehr Weininspiration?“, dem Text „Entdecken Sie Geschichten, Empfehlungen und besondere Weinmomente im WINEFUNDAY Social Club.“ und dem grünen Button „Auf Instagram entdecken“. Direktziel: https://www.instagram.com/winefundaysocialclub/; Profilname darunter, derselbe Direktlink auch in der Textfassung. Keine Weiterleitung, Kampagnenparameter, externen Trackingbilder oder automatische Newsletter-Anmeldung.
Nur core.mjs, der Template-Test und diese Dokumentation geändert. Bestehende Authentifizierung, Datenbank-/Versandlogik, Einwilligungsversion und Bilder bleiben unverändert. Die gesonderte Freistellung der Flaschenbilder wartet weiterhin auf die ausdrückliche Auswahl des Bearbeitungswegs; der verworfene Bildwerkzeug-Entwurf wird nicht verwendet. HTML-Vorschau und Versand-Tests ausschließlich lokal/simuliert; kein echter E-Mail-Test ohne die noch ausstehende separate Versandfreigabe.
Die HTML-Fassung enthält explizite UTF-8- und Viewport-Angaben für korrekte Darstellung in der Vorschau und auf mobilen Geräten.
