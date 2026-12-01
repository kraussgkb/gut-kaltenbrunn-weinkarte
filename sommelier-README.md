# Digitaler Sommelier
Stand 01.12.2026. Einstieg in der Entdeckeransicht und klassischen Restaurant-Weinkarte, Ziel /sommelier.html.
- Weinart, maximales Restaurantbudget pro Flasche, optionaler Freitext zu Stil, Rebsorte, Gericht oder Lieblingswein.
- Bis zu drei Artikel aus dem frisch gelesenen öffentlichen wines.json, nur active=true, positiver lesbarer Restaurantpreis, niemals über Budget.
- Bestehende assessment-Stilwerte und Weintexte dienen zur Gewichtung. Lieblingsweine werden ausschließlich im vorhandenen Katalog erkannt; außerhalb des Katalogs keine erfundene Identität.
- Konkrete Rebsorten werden bevorzugt, wenn im gewählten Budget verfügbar. Bei unklarer Beschreibung transparent Weinart-/Budgetauswahl. Ohne Treffer keine automatische Budgeterhöhung.
- Verfügbarkeit folgt dem Aktivstatus der Restaurantkarte; keine Behauptung über physische Lagerflaschen. Keine privaten Bestands- oder Einkaufsdaten.
- Browserbasierte Katalogempfehlung, kein generativer KI-Dienst, keine externen Modellaufrufe und keine neuen Kosten oder Schlüssel.
- Eingaben werden nicht übertragen oder persistent gespeichert. Kein Formular-POST.
- Alte Browser ohne benötigte ES-Module/AbortSignal.timeout sind nicht separat getestet.
Geprüft: Preisauswertung, harte Budgetgrenze, aktive Artikel, Weinarten, Referenzwein, unbekannte Texte, Nulltreffer, 30 Szenarien des veröffentlichten Katalogs mit 494 Artikeln; JS-Syntax und lokaler HTTP-Abruf.
Browsertest am 01.12.2026 durch gesperrten Mac und fehlenden Browserzugang blockiert. Visuelle Prüfung offen.
Die gesondert vorbereitete „Letzte Flasche“-Kennzeichnung gehört nicht zu diesem Release.
