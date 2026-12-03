# Digitaler Sommelier – 01.12.2026
## Stand
Oberfläche mit Weinart, Flaschenbudget, freier Weinfrage, echtem Ladezustand, Flaschenbildern, individuellen Gründen und abgesetzter Zusatzempfehlung.
Server: api/sommelier.mjs, direkte OpenAI Responses API (kein AI Gateway, damit das Guthaben der verknüpften OpenAI-Organisation genutzt werden kann). Keine neue SDK-/Frameworkabhängigkeit.
KEINE kostenpflichtige Aktivierung durchgeführt. Ohne alle drei Servervariablen SOMMELIER_AI_ENABLED=true, OPENAI_API_KEY und SOMMELIER_MODEL arbeitet die bestehende regelbasierte Katalogauswahl. GET /api/sommelier liefert dann mode=catalog; POST liefert 503 ohne externen KI-Aufruf.
## Regeln
Nur Wein, Weinservice, alkoholfreie Alternativen und passende Speisen. Lokaler Themenfilter plus identischer serverseitiger Vorfilter, danach Modellprüfung im strukturierten Antwortformat. Unbekannte Formulierungen können im lokalen Filter abgewiesen werden; dies ist keine absolute semantische Sicherheitsgarantie. Keine allgemeinen Assistenzaufträge.
Modell erhält nur Gästeeingabe und öffentliche Katalogdaten. Keine Schlüssel im Browser, kein Datenbank-/Excel-/Bestandsschreibzugriff, keine Werkzeuge/Websuche.
Kandidaten: active=true, nicht archiviert, positive Restaurantpreise, passende Kategorie, Budget inklusive Zusatzrahmen. Modell sieht alle Kandidaten dieser Grenzen, keine feste Top-3-Vorselektion. Daten nach Modellantwort erneut lesen; IDs, Duplikate, Preise, Kategorie und Aktivstatus validieren. Fehler -> klar bezeichnete lokale Auswahl.
Bis drei Budgetweine; vierter über Budget maximal 15 Prozent / 20 EUR. In KI-Auswahl besonderer Mehrwert zum Gastwunsch statt Pflichtvergleich der Kritikerwerte aller drei Weine. Preis allein ist keine Qualitätsbegründung. Kein Kandidat: ehrlicher Hinweis. In lokaler Auswahl bleibt die strengere bisherige Vergleichsregel bestehen.
Antwort und Gründe via textContent, keine Ausführung von Modell-HTML. Wartestatus zeigt Arbeitsfortschritt, keine internen Gedankengänge; reduzierte Bewegung wird respektiert.
## Aktivierung – erst nach bestätigtem Guthaben
1. OpenAI API-Organisation mit Pro-Guthaben verbinden und Guthaben tatsächlich prüfen. Keine automatische Aufladung und kein zusätzliches Guthaben ohne Eigentümerauftrag.
2. Eigenes API-Projekt und eingeschränkten Schlüssel direkt als Vercel-Serversecret OPENAI_API_KEY hinterlegen, nie in Chat, Git oder Frontend. Modell mit Responses und strict JSON Schema anhand aktueller OpenAI-Dokumentation wählen und SOMMELIER_MODEL setzen. Kein Modellname aus Vermutung.
3. Vor Freigabe nachhaltige projektweite Kosten-/Anfragesperre und Vercel Firewall/Rate Limit prüfen. Implementiertes 6-Anfragen/Minute/IP-Limit gilt nur pro Function-Instanz und ist KEINE globale Kostengrenze. Originprüfung ersetzt keinen Missbrauchsschutz.
4. Erst dann SOMMELIER_AI_ENABLED=true für die gewollte Umgebung und neu deployen; echte Ende-zu-Ende-Tests mit gegensätzlichen Wünschen, sachfremden Fragen/Prompt-Injection, Zusatzwein, Guthabenfehler und Zeitüberschreitung.
5. Ohne Guthaben kann die echte Modellqualität nicht geprüft werden. Keine Zusage, dass Kosten ausschließlich aus Pro-Guthaben beglichen werden: API-Organisation und deren Zahlungs-/Guthabeneinstellungen bestimmen dies.
## Prüfungen
Tests mit lokal simulierten API-Antworten prüfen positive und negative Pfade ohne echte Modellaufrufe. Browserprüfung gesondert dokumentieren. Budget und Mengen bleiben unverändert.

## Aktivierungsstand 03.12.2026
Eigentümerauftrag: „Dann mach alles fertig und geb Bescheid wann ich ihn testen kann“.
Modell fest: gpt-5.4-mini-2026-03-17, Responses mit strict JSON Schema, reasoning none, maximal 2400 Ausgabetokens.
Zusätzlicher zentraler Schutz: privates Supabase-Schema sommelier_private, keine Wein-/Bestandsrechte. Serversecret authentifiziert eng begrenzte RPC sommelier_quota; keine Gäste-Anmeldung erforderlich. IP nur als täglich wechselnder HMAC, kein Wunschtext in der Quota-Datenbank. Aufbewahrung höchstens 45 Tage (Bereinigung bei Anfragen).
Atomare Reservierung vor KI-Aufruf: höchstens 1 USD/UTC-Tag und 9 USD/UTC-Monat, 6 Aufrufe/IP/Minute, 20 insgesamt/Minute, höchstens 8 gleichzeitig innerhalb 90 Sekunden. Kosten in Mikro-USD konservativ aus UTF8-Bytes und maximaler Ausgabe reserviert, anhand bestätigter API-Nutzung abgerechnet. Timeout/Fehler behält Reservierung. Quota-Ausfall sperrt KI-Aufruf. Kein globaler In-Memory-Zähler als alleiniger Schutz.
Zusätzlich vom Eigentümer eingestelltes API-Schlüssellimit 10 USD/Monat, kann für laufende Anfragen überschritten werden. Keine automatische Aufladung eingerichtet oder verändert.
Server benötigt OPENAI_API_KEY, SOMMELIER_MODEL, SOMMELIER_AI_ENABLED=true, SOMMELIER_QUOTA_TOKEN und SOMMELIER_SUPABASE_KEY. Nur Production; keine Secrets in Browser/Git.
Quota-Schema-Einrichtung als Vorlage in Synchronisierung/sommelier_quota_setup.sql; vor Ausführung Hash durch sicheren individuellen Credential-Hash ersetzen. Bereits angelegtes Schema nicht erneut blind erzeugen.
