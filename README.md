# Virtuelles Bautechnik-Labor

Interaktive Statik- und Mechanik-Lernmodule für die Fachoberschule (FOS 12, Hessen). Die Anwendung besteht aus statischen HTML-, CSS- und JavaScript-Dateien und benötigt zur Laufzeit keine Internetverbindung.

## Module

- `index.html` – Startseite mit den acht Lernmodulen und den Projektwerkzeugen „Fahrradunterstand“ (Modul 9 und 10)
- `modul-1-kraefteaddition.html` – Kräfteaddition, Vektorzerlegung und schräge Last auf einer Fläche
- `modul-2-hebelgesetz.html` – Hebelgesetz, Drehmomente und interaktive Wippe
- `modul-3-lastannahme.html` – Lastannahme für Decken: Eigengewicht aus dem Schichtaufbau (bei Holzbalkendecken auch Dämmung oder Schüttung zwischen den Balken mit dem Gefachanteil (e − b) / e), Gründach und Dachgarten mit wassergesättigten Schichten nach FLL, Nutzlast und Trennwandzuschlag nach DIN EN 1991-1-1 mit NA, Umrechnung auf die Streckenlast eines Balkens bzw. 1-m-Deckenstreifens, Übergabe an Modul 4
- `modul-4-statik-einfeldtraeger.html` – Auflagerkräfte, Querkraft und Biegemoment für Einfeldträger mit Kragarmen, Einzel- und Streckenlasten (je bis zu 6, frei hinzufügen und löschen); Übungsmodus mit zufälligen Aufgaben im Stil der Abschlussprüfung, Selbstkontrolle und Rechenweg
- `modul-5-diagramme-zuordnen.html` – Quiz zum Zuordnen von Systemen und Schnittgrößendiagrammen
- `modul-6-spannungsnachweis.html` – Querschnittswerte und Biegespannungsnachweis, standardmäßig mit Bemessungswerten nach Eurocode (umschaltbar auf zulässige Spannungen)
- `modul-7-durchlauftraeger.html` – Selbstlernmodul Durchlaufträger: Schritt-für-Schritt-Anleitung mit Grafiken (Vergleich mit Einfeldträgern, statische Unbestimmtheit, Lastaufteilung, Zugseite und Bewehrung, Idee der Dreimomentengleichung) und Beiwert-Tabelle, Übung mit Selbstkontrolle und Rechner für Zwei- und Dreifeldträger mit eigenen Stützweiten und Lasten
- `modul-8-pruefungsaufgaben.html` – Prüfungsaufgaben: zufällige Aufgaben im Stil der Abschlussprüfung, komplett (Lastannahme einer Holzbalken- oder Stahlbetondecke, Bemessungswerte, Tragsystem und Stützweiten aus Grundriss und Schnitt, Auflagerkräfte, Schnittgrößen, V- und M-Verlauf) oder nur einzelne Teile; Grundriss und Schnitt A–A im selben Maßstab mit Maßen nach DIN 1356 (Einfeldträger, Kragarm links, rechts oder beidseitig als Balkon, tragende Innenwand mit Nachbarraum), daraus das statische System erkennen, l_eff aus lichter Weite und Wanddicken und l_K = ü + t/2 bestimmen; Balkon mit eigener Nutzlast (Kategorie Z); Aufgaben mit den Operatoren der Abschlussprüfung formuliert (Operatorenliste des Hessischen Kultusministeriums, Bautechnik, Stand August 2026) und mit deren Definition und Anforderungsbereich; Detail des Deckenaufbaus als Schnittzeichnung (Schichten mit Baustoff und Dicke, bei der Holzbalkendecke mit Balken, Gefachfüllung und Achsabstand e), Wichten wahlweise angegeben oder selbst nachzuschlagen wie in der Prüfung, Lösung und Lösungsweg je Teilaufgabe zum Aufdecken, Freikörperbild zu den Auflagerkräften, Hinweise auf typische Fehler, Aufgabencode zum Wiederholen derselben Aufgabe (z. B. im Plenum, auch als Adresse `?code=…`)
- `modul-9-pfette-stuetzen.html` – Projektwerkzeug Pfette und Stützen (Vorplanung des Fahrradunterstands): Dachform (Flach-, Pult- oder Satteldach), Eindeckung, Schneelastzone und Geländehöhe wählen, daraus g_k, q_k (Schnee nach DIN EN 1991-1-3 mit NA) und E_d = 1,35 · g_k + 1,5 · q_k; Pfettenquerschnitt b/h aus Biegung, Durchbiegung (L/300 oder L/200, wahlweise mit Kriechen) und Schub nach DIN EN 1995-1-1 vorbemessen, Stützen auf Knicken und Querdruck an der Pfette; Zeichnungen der Ansicht, der Querschnitte und der Ausnutzung über die Spannweite, Tabellen der Stützen und der Anlage, Varianten im Projektprotokoll vergleichen und exportieren; übergibt die Eingaben an Modul 10
- `modul-10-stuetze-wind.html` – Projektwerkzeug Stütze unter Wind: Windzone (Geschwindigkeitsdruck q_p nach DIN EN 1991-1-4 mit NA, vereinfacht), Wände (offen, Rückwand, Rück- und Seitenwände) und Windrichtung wählen; eingespannte Kragstütze mit Einspannmoment M_Ed, Interaktion Druck und Biegung mit Knicken und Kopfverschiebung (H/150 oder H/100) oder alternativ Stütze mit Strebe und Schwelle; räumliche Ansicht und Schnitt A–A mit Windlasten, Verformung und Momentenlinie, Tabellen der Lastfälle und Lastanteile, Projektprotokoll; übernimmt die Eingaben aus Modul 9 (`?von=9&…`)

## Projekt Fahrradunterstand

Modul 9 und 10 sind Werkzeuge für die Vorplanung im Projektunterricht: Die Schülerinnen und Schüler schätzen damit grob ab, welche Holzquerschnitte für Pfetten und Stützen eines Fahrradunterstands nötig sind, und vergleichen Varianten (Spannweite, Dachform, Eindeckung, Holzart, Aussteifung). Die Ergebnisse sind auf übliche Querschnitte gerundet und ersetzen keine Tragwerksplanung. Die Kennwerte stehen mit Quellen in `statik-core.js` (`HOLZ_VB`, `HOLZBAU_VB`, `SCHNEELASTZONEN`, `WINDZONEN_QP`, `WIND_DACH_CF`, `WAND_CPNET`, `WIND_VB`); vereinfachte oder noch zu prüfende Annahmen nennt jede Seite im Abschnitt „Annahmen“.

## Unterricht

Modul 4 bietet im **Lehrkraftmodus** vorgefertigte Unterrichtsszenarien, einen Reset auf die ursprünglichen Vorführwerte und eine Druckansicht für ein Arbeitsblatt. Ein optionaler Arbeitsauftrag kann ergänzt werden; Lösungen und Diagramm werden nur mit aktivierter Option mitgedruckt. Im Druckdialog kann das Blatt auch als PDF gespeichert werden.

## Handy und Tablet

Alle Module lassen sich per Finger bedienen. Auf Geräten mit Touch-Bedienung (Handy und Tablet) haben Schaltflächen, Eingabefelder, Auswahllisten und aufklappbare Abschnitte eine Mindesthöhe von etwa 44 px, Kontrollkästchen und Schieberegler sind vergrößert. Jede Beschriftung ist mit ihrem Eingabefeld verknüpft, ein Tippen auf die Beschriftung setzt also den Cursor ins Feld.

Alle Zeichnungen wachsen mit der Bildschirmbreite mit (`responsiveCanvas` in `labor.js`). Auf dem Handy werden sie nicht einfach verkleinert, sondern bekommen ein eigenes, schmales Layout: Die Beschriftung bleibt so groß wie der übrige Seitentext, Querschnitt und Spannungsverteilung in Modul 6 stehen untereinander, Beschriftungen in Modul 1 und 2 werden umgebrochen oder versetzt. Ab etwa 600 px Breite zeigen Modul 1, 2 und 6 die gewohnte Desktop-Zeichnung, nur passend skaliert. Kisten (Modul 2) und Lasten (Modul 4) lassen sich auf jeder Größe per Finger ziehen. Der Vollbild-Knopf ⛶ steht überall zur Verfügung, wo der Browser Vollbild für einzelne Elemente unterstützt (nicht auf dem iPhone). Der PNG-Export in Modul 4 hängt die Wertetabelle auf dem Handy einspaltig an.

## Barrierearmut

Im Diagrammquiz lassen sich Antwortkarten per Tastatur auswählen. Screenreader erhalten Textbeschreibungen der dargestellten Kurven; zu jedem Aufgabenteil gibt es aufklappbare, schrittweise Hinweise. Nach einer Antwort wird die Auswertung angesagt und erläutert typische Vorzeichen- und Lagefehler.

## Lokaler Fortschritt

In jedem Modul kann **Fortschritt speichern** aktiviert werden. Dann speichert das Labor die Eingaben und abgeschlossenen Übungsversuche lokal im Browser. Die Daten verlassen das Gerät nicht und enthalten nicht den optionalen Namen aus dem Protokoll-Export. Über **Daten löschen** lässt sich der gespeicherte Stand des jeweiligen Moduls entfernen; das Abwählen der Speicheroption pausiert weitere Schreibvorgänge. In Modul 9 und 10 gehören auch die gemerkten Varianten des Projektprotokolls dazu; ohne Speicheroption bleiben sie bis zum Neuladen der Seite erhalten.

Seit Labor 3.0 ist die Lastannahme Modul 3, die bisherigen Module 3 bis 6 sind zu 4 bis 7 geworden. Ein in Labor 2.x gespeicherter Stand wird beim ersten Öffnen einer Seite einmalig zur neuen Modulnummer umgezogen.

Der lokale Browser-Speicher ist an Browserprofil und Seitenadresse gebunden. Bei `file://`-Adressen hängt seine Verfügbarkeit vom Browser ab. Falls Speichern dort nicht funktioniert und Python installiert ist, im Ausgabeordner `python -m http.server 8000` starten und `http://localhost:8000` öffnen. Das Labor selbst benötigt weiterhin keine Netzwerkverbindung.

## Tests und Stylesheet bauen

Für Entwicklung werden Node.js und npm benötigt. Im Projektordner ausführen:

```sh
npm ci
npm test
npm run build:css
npm run cache
```

Die Tests prüfen den gemeinsamen Statik-Rechenkern gegen bekannte Tabellenwerte, einschließlich der Kraftzerlegung schräger Lasten, Eingabegrenzen, Quiz-Punktestand und Momentenübergabe von Modul 4 an Modul 6. `npm run cache` setzt nach Änderungen an `labor.js`, `labor.css`, `statik-core.js` oder `tailwind.min.css` die `?v=…`-Angaben in allen Seiten auf eine Prüfsumme des Dateiinhalts (Cache-Schutz, besonders wichtig für die Handynutzung über GitHub Pages); `npm test` meldet, wenn das vergessen wurde. Jede Modulseite zeigt außerdem eine Fehlermeldung, falls ein Skript nicht geladen werden kann, statt einfach leere Zeichnungen. `npm run build:css` erzeugt `tailwind.min.css` aus den Klassen in den HTML- und JavaScript-Dateien. Die erzeugte Datei nicht von Hand bearbeiten.

## Offline-Paket erstellen

1. Vor der Weitergabe die Tests und den CSS-Build wie oben ausführen.
2. Einen neuen Ausgabeordner anlegen und diese Dateien unverändert nebeneinander hineinkopieren:
   - `index.html`
   - `modul-1-kraefteaddition.html`
   - `modul-2-hebelgesetz.html`
   - `modul-3-lastannahme.html`
   - `modul-4-statik-einfeldtraeger.html`
   - `modul-5-diagramme-zuordnen.html`
   - `modul-6-spannungsnachweis.html`
   - `modul-7-durchlauftraeger.html`
   - `modul-8-pruefungsaufgaben.html`
   - `modul-9-pfette-stuetzen.html`
   - `modul-10-stuetze-wind.html`
   - `tailwind.min.css`
   - `labor.css` und `labor.js`
   - `statik-core.js`
   - `qrcode.js` (QR-Code in Modul 8)
   - `version.js`
3. Den Ausgabeordner als ZIP komprimieren. `node_modules`, Git-Dateien, `src`, `tests`, `tools` und Build-Konfigurationen werden für den Unterricht nicht benötigt.
4. Das ZIP testweise entpacken und `index.html` sowie jedes Modul öffnen. Prüfen, dass alle Seiten und Styles geladen werden und die gewünschten Browser lokale Fortschritte speichern können.

Optional können die Weiterleitungsseiten `modul-3-statik-einfeldtraeger.html`, `modul-4-diagramme-zuordnen.html`, `modul-5-spannungsnachweis.html` und `modul-6-durchlauftraeger.html` mitkopiert werden. Sie leiten alte Lesezeichen aus Labor 2.x auf die neuen Modulnummern weiter.

Alle oben aufgeführten Laufzeitdateien müssen im selben Verzeichnis liegen. Nach Änderungen an `labor.css`, `labor.js`, `statik-core.js`, `tailwind.min.css` oder `qrcode.js` `npm run cache` ausführen, damit Browser keine veralteten Dateien aus dem Cache laden. Bei Änderungen an Tailwind-Klassen `npm run build:css` ausführen und `tailwind.min.css` mit ins Paket aufnehmen.

## Roadmap

Geplante Erweiterungen stehen in `ROADMAP.md`.

## Versionen

Jedes Modul zeigt neben dem Modul-Badge seine Versionsnummer und das Datum der letzten Aktualisierung, die Startseite zusätzlich an jeder Kachel und in der Fußzeile die Gesamtversion des Labors. Alle Angaben stehen nur in `version.js`.

Bei einer Aktualisierung:

1. In `version.js` beim geänderten Modul `version` erhöhen und `stand` auf das aktuelle Datum setzen (Format `JJJJ-MM-TT`).
2. Die Gesamtversion `LABOR_VERSION.version` und ihr `stand` ebenfalls anpassen.
3. In allen HTML-Dateien `version.js?v=…` auf die neue Gesamtversion setzen. `npm test` prüft, dass keine Seite vergessen wurde.

Schema: kleine Verbesserungen und Fehlerbehebungen erhöhen die Unterversion (1.8 → 1.9), große Umbauten oder neue Teilbereiche die Hauptversion (1.9 → 2.0).

## Gemeinsame Bausteine

Aufbau, Formeln je Modul, Vorzeichen, Build, Tests, bekannte Grenzen und Regeln für Änderungen stehen in der technischen Dokumentation `TECHNIK.md`.

- `labor.css` und `labor.js` – Modulfarben, Präsentationsmodus, Vollbild für Zeichnungen, mitwachsende Zeichenflächen, Touch-Bedienung, Zahlenformatierung, Farben und Schraffuren der Schichten im Deckenschnitt (`schichtFlaeche`, Modul 3 und 8), Protokoll-Export (mit eigenen Überschriften, z. B. als Projektprotokoll in Modul 9 und 10), lokales Speichern des Lernfortschritts, tiefgestellte Indizes im Canvas mit hellem Umriss (`fillTextSub`) und das Layout der Projektwerkzeuge (`vb-…`, auf dem Handy mit mitlaufender Ergebnisleiste)
- `statik-core.js` – gemeinsamer Rechenkern: Kräfteaddition für Modul 1, Hebelgesetz und Übungsaufgaben für Modul 2, Einfeldträger mit Feld- und Stützmomenten für Modul 4 und 5, Querschnittswerte, Biegespannung, Eurocode-Kennwerte (`WERKSTOFFE_EC`, `KMOD`, `bemessungsfestigkeit`), Nachweis mit gerundeten Werten und Übungsmomente (`spannungsnachweis`, `uebungsmomentSpannung`) für Modul 6, Durchlaufträger für Modul 7 (Durchlaufträger über die Dreimomentengleichung, Übungsaufgaben, Feldmoment bei V = 0 und Rechenweg mit Zahlen `rechenwegEinfeldtraeger` für Modul 4), Lastannahme für Modul 3 (Baustoff-, Nutzlast- und Trennwandtabellen, `berechneDeckenlast`), Prüfungsaufgaben für Modul 8 (Zufall aus einem Startwert, Aufgabencode mit Prüfzeichen, wirksame Stützweite `wirksameStuetzweite`, Tragsituation aus Grundriss und Schnitt `erzeugeTragsituation`, `erzeugePruefungsaufgabe`), Holzbau-Vorbemessung für Modul 9 (Schneelast `schneelastBoden`, Knickbeiwert `knickbeiwertHolz`, `bemessePfette`, `bemesseStuetzeVertikal`) und Modul 10 (Windlasten `windSystem`, `windLasten`, `windHorizontal`, Nachweis `windNachweis`, `windWahl`) sowie getestete Validierungs-, Quiz- und Übergabehelfer
- `src/tailwind.css`, `tailwind.config.js`, `package.json` und `package-lock.json` – CSS-Build-Konfiguration für die Entwicklung
- `version.js` – Versionsnummern und Aktualisierungsdatum aller Module und der Startseite
- `tests/statik-core.test.js` – automatisierte Tests des Statik-Rechenkerns (einschließlich Biegelinie und Momentennullpunkten für die Grafiken in Modul 7)
- `tests/holzbau.test.js` – Handrechnungen zur Holzbau-Vorbemessung in Modul 9 und 10 (Schneelast, Knickbeiwert, Pfette, Stütze, Windlasten, Kragstütze und Strebe)
- `tests/labor.test.js` – Tests der Zahlenformatierung `fmt()` (Dezimalkomma, kaufmännische Rundung, keine „−0“)
- `tests/version.test.js` – prüft Versionsangaben und den Cache-Schutz von `version.js`
- `tests/cache.test.js` und `tools/cache-version.js` – Cache-Schutz der übrigen CSS- und JS-Dateien über Prüfsummen, Fehlermeldung bei Ladefehlern, keine Syntax, die ältere Handy-Browser ablehnen

## Einheitliche Konventionen

- Kräfte in kN, Momente in kNm, Streckenlasten in kN/m und Längen in m
- Zahlen werden mit deutschem Dezimalkomma und Einheiten mit Leerzeichen dargestellt, zum Beispiel `2,5 kN`
- Zahlen werden kaufmännisch gerundet (`fmt()` in `labor.js`: 9,375 → 9,38, auch bei negativen Werten und binären Rundungsresten)
- Winkel: In Modul 1 zählen sie wie in der Mathematik gegen den Uhrzeigersinn ab der positiven x-Achse (0° rechts, 90° oben); den Wirkungswinkel φ bestimmt der Rechenweg über den Hilfswinkel φ′ und den Quadranten. In Modul 4 wird der Winkel schräger Einzelkräfte dagegen im Uhrzeigersinn von der Trägerachse aus gemessen: 0° nach rechts, 90° nach unten, 180° nach links und 270° nach oben. Beide Module weisen auf den Unterschied hin
- In Modul 3 werden Schichtdicken in cm eingegeben und für die Rechnung in m umgerechnet; Wichten in kN/m³, Flächenlasten in kN/m², Streckenlasten in kN/m. Lastwerte als Richtwerte nach DIN EN 1991-1-1 mit NA, Gründachschichten wassergesättigt nach den FLL-Dachbegrünungsrichtlinien; dünne Lagen (Vlies, Abdichtung, Bewuchs) als Flächenlast in kN/m². Jede Wichte und Flächenlast lässt sich ändern. Die Schneelast ist nicht enthalten
- Bemessungswerte nach Eurocode wie in der Abschlussprüfung: Modul 3 zeigt erst die charakteristischen Werte g_k und q_k, dann g_d = 1,35 · g_k, q_d = 1,5 · q_k und E_d = g_d + q_d
- Modul 3 übergibt die Bemessungswerte g_d und q_d als Streckenlasten q₁ und q₂ an Modul 4 (`?g=…&q=…&L=…&gk=…&qk=…&bem=1`); Modul 4 kennzeichnet die Ergebnisse dann mit dem Index Ed (A_Ed,V, B_Ed,V, V_Ed, M_Ed). Modul 4 übergibt |M| an Modul 6 (`?M=…`, bei Bemessungswerten zusätzlich `&Ed=1`). Modul 6 rechnet standardmäßig mit Bemessungswerten nach Eurocode (σ_Ed = M_Ed / W ≤ f_d, f_m,d = k_mod · f_m,k / γ_M für Holz, f_y,d = f_y,k / γ_M0 für Stahl) und lässt sich auf zulässige Spannungen (altes Verfahren) umschalten; passt das übergebene Moment nicht zum Verfahren, erscheint ein Hinweis
- Die Querkraft heißt in allen Modulen V (wie in der Abschlussprüfung)
- In den Diagrammen werden positive Querkräfte und Momente nach unten aufgetragen, negative nach oben (M auf der Zugseite) – so liegt „plus“ bei V und M immer auf derselben Seite. Die Vorzeichenregel bleibt: V positiv, wenn die Summe der Kräfte links vom Schnitt nach oben zeigt
- Wirksame Stützweite in Modul 8: l_eff = l_n + t₁/2 + t₂/2 (die Auflagerkraft wirkt in der Mitte der Auflagertiefe t; nach DIN EN 1992-1-1, 5.3.2.2, gilt a = min(h/2; t/2), in den Aufgaben „Nur wirksame Stützweite“ ist immer t ≤ h; aus Grundriss und Schnitt zählt die ganze Wanddicke, auch bei t > h – Absprache vom 12.12.2026). Umschaltbar auf die vereinfachte Regel l_eff = 1,05 · l_n, die in manchen Musterlösungen steht. Kragarm (Balkon): l_K = ü + t/2 ab Wandmitte, ü = Überstand ab Außenkante Wand (vgl. DIN EN 1992-1-1, 5.3.2.2: Kragarm l_eff = l_n + a). Lasten liegen voll auf Feld und Kragarm (keine feldweise ungünstige Anordnung); der Balkon hat vereinfacht dasselbe g_k wie die Decke
- In Modul 2 werden Massen in kg eingegeben und die Gewichtskraft mit `F = m · g` berechnet
- In Modul 6 werden Querschnittsmaße in cm, Querschnittswerte in cm³ und cm⁴ und Spannungen in N/mm² angegeben, wie in den Bautabellen
- In jeder Übung mit Selbstkontrolle steht die Rundungstoleranz direkt über dem Prüfen-Knopf (Modul 1: 3 %, mindestens 1,5 kN bzw. 1,5°; Modul 2: 3 %, mindestens 0,15 m; Modul 3, 4, 6, 7 und 8: 2 %, mindestens 0,05 – alle über `pruefeWert()`)
- Hinweistexte nutzen deutsche Anführungszeichen („…“) und den Halbgeviertstrich (–)
