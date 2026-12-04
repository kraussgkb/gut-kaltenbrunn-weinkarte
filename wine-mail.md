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
Vercel-Proxy api/wine-mail.mjs; konkrete Rewrite in vercel.json. Backend-Quellen unter supabase/functions/wine-mail.
Gezielte Einbindungen in index.html, sommelier.html und sommelier.js. Vorhandene Suche, Filter, Größenauswahl, Rücknavigation, KI-Beratung und geschützter Social-Block bleiben erhalten.
WINEFUNDAY_LINK_PREVIEW_V1 und WINEFUNDAY_CATALOG_UX_V1 schützen.

## Prüfungen und Fortsetzung
Node: node --test tests/wine-mail.test.mjs tests/catalog-ux.test.cjs tests/sommelier-flavor-input.test.mjs tests/sommelier-session.test.mjs
Datenbank: tests/wine-mail-db.sql führt Testkontakte in einer vollständig zurückgerollten Transaktion aus; niemals echte Kontakte zum Test benutzen.
Zusätzlich: Syntaxprüfung, negative öffentliche API-/Zugriffstests, RLS-/Grant-Rückvergleich und Supabase-Sicherheitsprüfung. Bestehende projektfremde Advisor-Meldungen nicht im Rahmen dieser Änderung umstellen.
Bei SMTP-Störung keine Versandannahme behaupten; frontend zeigt konkrete Fehlermeldung. Bei uncertain/sending keine zweite Mail automatisch auslösen.
Veröffentlichung erst mit Vercel-Commit-/Deployment-Abgleich und Live-Prüfung bestätigen. Produktionsbeleg wird nach erfolgreicher Live-Prüfung separat erstellt.
