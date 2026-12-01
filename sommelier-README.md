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

Bestanden: test-api.mjs (Sperren, deaktivierter Nullverbrauch, IDs/Aktivstatus/Kategorie/Budget/Duplikate/frische Preise, 3+1, 429/Fehler) und test-ui.mjs (simuliertes DOM: laufender Wartestatus, Doppelklick, vier Karten/Mehrpreis, Themenabweisung). Tests ausschließlich mit simuliertem Modell. Echter Browserzugriff am 01.12.2026 erneut durch gesperrten Mac blockiert.
