# Technische Dokumentation – Virtuelles Bautechnik-Labor

Für alle, die am Labor weiterarbeiten. Was die Module inhaltlich bieten, steht in `README.md`, was als Nächstes geplant ist, in `ROADMAP.md`, die Arbeitsregeln für Claude in `CLAUDE.md`. Stand: Labor 5.2 (25.12.2026).

## 1 Aufbau

Statische Seiten ohne Server und ohne Build-Schritt zur Laufzeit. Jede Seite lädt dieselben gemeinsamen Dateien:

| Datei | Aufgabe |
|---|---|
| `modul-N-….html` | eine Seite je Modul: Eingaben, Zeichnungen (Canvas), Rechenweg, Übung, Erfolgskontrolle |
| `statik-core.js` | **gemeinsamer Rechenkern** aller Module – jede Rechnung steht nur hier |
| `labor.js` | Darstellung: `fmt()` (Dezimalkomma, kaufmännisch gerundet), `fillTextSub()` (Indizes im Canvas), `drawSupport()` (Auflagersymbole), `schichtFlaeche()` (Schraffuren im Deckenschnitt), `responsiveCanvas()`, Präsentationsmodus, Vollbild, `exportProtocol()`, `initLearningProgress()` (lokaler Fortschritt) |
| `labor.css` | Modulfarben, Kopfzeile, Layout der Projektwerkzeuge (`vb-…`) |
| `qrcode.js` | QR-Code-Erzeugung für Modul 8 (qrcode-generator 1.4.4, MIT, unverändert übernommen) |
| `tailwind.min.css` | erzeugt aus `src/tailwind.css` (`npm run build:css`), nie von Hand bearbeiten |
| `version.js` | einzige Stelle für Versionen und Stand aller Module |
| `index.html` | Startseite mit Kacheln |
| `modul-3-statik-einfeldtraeger.html` u. a. | alte Adressen aus Labor 2.x, leiten nur weiter |

Jedes Modul hat `<body data-modul="N">`, eine Kopfzeile mit `.lab-back` und `.lab-badge`, einen Abschnitt „Rechenweg – …“ und eine Erfolgskontrolle mit `exportProtocol()`.

### Welches Modul nutzt welche Rechnung

| Modul | Funktionen aus `statik-core.js` |
|---|---|
| 1 Kräfteaddition | `addiereKraefte`, `winkelAusKomponenten`, `zerlegeSchraegeLast`, `winkelAbstand`, `pruefeWert` |
| 2 Hebelgesetz | `hebelMomente`, `hebelVergleich`, `erzeugeHebelAufgabe`, `pruefeWert` |
| 3 Lastannahme | `berechneDeckenlast` (Tabellen `LAST_BAUSTOFFE`, `NUTZLASTEN`, `TRENNWANDZUSCHLAEGE`, `TEILSICHERHEIT`), `linkModul4AusModul3`, `pruefeWert` |
| 4 Schnittgrößen | `berechneTraeger`, `zerlegeKraft`, `extremwerte`, `diagrammStellen`, `momenteEinfeldtraeger`, `feldmomentBeiVNull`, `rechenwegEinfeldtraeger`, `erzeugeTraegerAufgabe`, `leseLastenAusModul3`, `linkModul6AusModul4`, `pruefeWert` |
| 5 Diagramme zuordnen | `berechneTraeger`, `erhoeheQuizPunktestand` |
| 6 Spannungsnachweis | `querschnittswerte`, `biegespannung`, `spannungsnachweis`, `bemessungsfestigkeit` (`WERKSTOFFE_EC`, `KMOD`), `uebungsmomentSpannung`, `leseMomentAusModul4`, `pruefeWert` |
| 7 Durchlaufträger | `berechneDurchlauftraeger`, `feldmomente`, `biegelinie`, `momentenNullpunkte`, `diagrammStellen`, `pruefeWert` |
| 8 Prüfungsaufgaben | `erzeugePruefungsaufgabe` (mit `erzeugeDeckenaufgabe`, `erzeugeTragsituation`, `wirksameStuetzweite`), `aufgabencode`, `leseAufgabencode`, `klassenLink`, `zufallsgenerator`, `rechenwegEinfeldtraeger`, `diagrammStellen`, `pruefeWert` |
| 9 Pfette und Stützen | `schneelastBoden`, `bemessePfette`, `bemesseStuetzeVertikal`, `knickbeiwertHolz` (`HOLZ_VB`, `HOLZBAU_VB`, `DACHEINDECKUNGEN_VB`, `SCHNEELASTZONEN`) |
| 10 Stütze unter Wind | `windSystem`, `windMitHoehe`, `windLasten`, `windHorizontal`, `windNachweis`, `windMomentKragstuetze`, `windBeideRichtungen`, `windWahl` (`WINDZONEN_QP`, `WIND_DACH_CF`, `WAND_CPNET`, `WIND_LASTFAELLE`, `WIND_VB`) |

`statik-core.js` läuft im Browser (globale Funktionen) und in Node (`module.exports` am Dateiende, für die Tests). Neue Funktionen dort auch exportieren.

### Übergaben zwischen den Modulen

Über die Adresse, damit es offline und ohne Speicher funktioniert:

| von → nach | Adresse | Inhalt |
|---|---|---|
| 3 → 4 | `modul-4-…?g=…&q=…&L=…&gk=…&qk=…&bem=1` | g_d, q_d [kN/m] als q₁, q₂ über die ganze Stützweite; g_k, q_k nur zur Anzeige; `bem=1` = Bemessungswerte |
| 4 → 6 | `modul-6-…?M=…&Ed=1` | \|M\|max [kNm], 2 Nachkommastellen; `Ed=1` nur bei Bemessungswerten |
| 9 → 10 | `modul-10-…?von=9&…` | Eingaben des Fahrradunterstands |
| Modul 8 | `?code=…` | Aufgabencode (Einstellungen + Startwert, mit Prüfzeichen); Link und QR-Code für die Klasse aus `klassenLink` – online auf dieselbe Seite, offline auf `PAGES_ADRESSE` |

Ungültige Werte werden verworfen, die Seite startet dann normal. Modul 6 zeigt einen Hinweis, wenn das übergebene Moment nicht zum gewählten Verfahren passt (M_Ed bei zulässigen Spannungen oder charakteristisches M bei Eurocode).

## 2 Einheiten und Vorzeichen

- Kräfte kN, Momente kNm, Streckenlasten kN/m, Flächenlasten kN/m², Wichten kN/m³, Längen m. Modul 6: Querschnittsmaße cm, W in cm³, I in cm⁴, Spannungen N/mm². Modul 3: Schichtdicken in cm eingegeben, in m gerechnet. Modul 2: Massen in kg, F = m · g mit g = 9,81 m/s².
- Ausgabe immer mit `fmt()`: Dezimalkomma, Leerzeichen vor der Einheit („2,5 kN“), kaufmännisch gerundet (9,375 → 9,38).
- Einfeldträger: x in m, Festlager A bei x = 0, Loslager B bei x = L, Kragarme bei x < 0 und x > L. Lasten nach unten positiv.
- **Querkraft heißt V** (im Code weiterhin das Feld `Q`). V positiv, wenn die Summe der Kräfte links vom Schnitt nach oben zeigt. M positiv bei Zug unten.
- In den Diagrammen werden positive V und M **nach unten** aufgetragen (ab Labor 4.3). Querkraftsprünge senkrecht – Diagramme immer über `diagrammStellen()` auswerten (liefert an Sprüngen beide Werte).
- Winkel: Modul 1 mathematisch (gegen den Uhrzeigersinn ab +x, 0° rechts, 90° oben). Modul 4, schräge Einzellasten: von der Trägerachse im Uhrzeigersinn (0° rechts, 90° nach unten).

## 3 Formeln je Modul

**Modul 1** – F_x = F · cos α, F_y = F · sin α; F_R = √(ΣF_x² + ΣF_y²); φ über den Hilfswinkel φ′ = arctan(|F_y| / |F_x|) und den Quadranten (I: φ′, II: 180° − φ′, III: 180° + φ′, IV: 360° − φ′). Schräge Last auf Fläche: F_y = F · cos β, F_x = F · sin β.

**Modul 2** – F = m · g / 1000 [kN], M = F · l; Gleichgewicht bei m₁ · l₁ = m₂ · l₂ (relativer Vergleich, kein fester Schwellwert).

**Modul 3** – g_k = Σ d · γ (+ Flächenlasten); bei Holzbalkendecken zählt eine Gefachfüllung (Dämmung, Schüttung) nur mit dem Anteil (e − b) / e. Streckenlast des Balkens = Flächenlast · e + b · h · γ (bei Stahlträgern g aus der Profiltabelle). q_k = Nutzlast (Tabelle 6.1DE) + Trennwandzuschlag. Ohne Balken: 1-m-Deckenstreifen. g_d = 1,35 · g_k, q_d = 1,5 · q_k, E_d = g_d + q_d (DIN EN 1990).

**Modul 4 und 5** – Auflager aus ΣM um B bzw. A, Gleichgewicht ΣV. `schnitt(x)` liefert V und M aus allen Lasten links vom Schnitt. Feldmoment an der Stelle x₀, an der V von + nach − wechselt (auch als Sprung unter einer Einzellast); Stützmomente über den Auflagern bei belasteten Kragarmen. Ergebnisse mit Index Ed, wenn die Lasten Bemessungswerte sind.

**Modul 6** – I und W für Rechteck (b · h³ / 12), Kreis (π · d⁴ / 64) und I-Profil ((b · h³ − (b − s) · (h − 2t)³) / 12); σ = M / W. Eurocode (Standard): σ_Ed ≤ f_d mit f_m,d = k_mod · f_m,k / γ_M (Holz, γ_M = 1,3) bzw. f_y,d = f_y,k / γ_M0 (Stahl, γ_M0 = 1,0). Umschaltbar auf zulässige Spannungen (DIN 1052:1988, DIN 1050) mit charakteristischen Momenten. Verglichen werden die auf 2 Stellen gerundeten Werte (`spannungsnachweis`), damit „14,77 ≤ 14,77“ wie von Hand als erfüllt gilt.

**Modul 7** – Stützmomente aus der Dreimomentengleichung (Clapeyron) mit Belastungsgliedern für Gleichlast und Einzellast je Feld; danach jedes Feld als Einfeldträger mit Randmomenten. Biegelinie durch zweifache Integration von w″ = −M / EI bei konstantem EI. Beiwert-Tabellen (z. B. M_B = −0,125 · q · L²) werden im Test gegen die exakte Rechnung geprüft.

**Modul 8** – wie Modul 3 und 4, dazu wirksame Stützweite l_eff = l_n + t₁/2 + t₂/2 (umschaltbar auf 1,05 · l_n), Kragarm l_K = ü + t/2. Aufgaben entstehen aus einem Startwert (`zufallsgenerator`), der Aufgabencode enthält Einstellungen und Startwert.

**Modul 9** (Vorbemessung, keine geprüfte Statik) – g = (g_E + g_UK) / cos α, s = μ₁ · s_k (s_k nach DIN EN 1991-1-3/NA, Gl. NA.1–NA.3). Zwei Kombinationen: 1,35 G + 1,5 S mit k_mod = 0,9 und 1,35 G mit k_mod = 0,6, maßgebend ist das größere E_d / k_mod. Pfette: Biegung σ_m ≤ f_m,d, Schub τ = 1,5 · V_Ed / (k_cr · b · h) ≤ f_v,d mit k_cr nach NA (C24 0,50, GL24h 0,71), Durchbiegung w = 5 q L⁴ / (384 E I) ≤ L / 300 bzw. L / 200 (wahlweise mit k_def = 0,8 auf G). Stütze: k_c nach DIN EN 1995-1-1, 6.3.2, N_Ed = E_d · L + Eigengewicht der Stütze, λ ≤ 150. Querdruck in der Pfette über der Stütze (Pfettenstoß in Stützenmitte): A_Ed = E_d · L / 2 je Pfettenende auf b_wirk · l_ef mit l_ef = a/2 + 30 mm, σ_c,90 ≤ k_c,90 · f_c,90,d (DIN EN 1995-1-1, 6.1.5). Beide Nachweise auch für „nur G“.

**Modul 10** (Vorbemessung) – q_p je Windzone (vereinfacht), Dach c_f nach DIN EN 1991-1-4, Tabelle 7.6 (Pultdach) bzw. 7.7 (Satteldach), Wände c_p,net nach Tabelle 7.9 in den Bereichen A bis D ab dem freien Ende, je Stütze der ungünstigste Wandstreifen. Kragstütze: Einspannmoment M = P_h · H + Σ w · (z₂ − z₁) · (z₁ + z₂) / 2, Kopfverschiebung aus P_h · H³ / (3 EI) plus den Anteilen der Streckenlasten; Interaktion σ_c / (k_c · f_c,0,d) + σ_m / f_m,d ≤ 1 bzw. Zug + Biegung. Vier Lastfälle (`WIND_LASTFAELLE`): 1,35 G + 1,5 W + 0,75 S, 1,35 G + 1,5 S + 0,9 W, 1,0 G + 1,5 W (Sog, mit |c_f,Sog| auch waagerecht), 1,35 G allein (k_mod 0,6). Die Reihenfolge der Lastfälle nicht ändern – die Seite greift auf `lk[0]` und `lk[2]` zu.

Alle Kennwerte stehen mit Quelle als Kommentar direkt über ihrer Tabelle in `statik-core.js`.

## 4 Übungen und Toleranzen

Alle Übungen prüfen Eingaben mit `pruefeWert(eingabe, soll, relTol = 0,02, absTol = 0,05)`: richtig bei höchstens 2 % Abweichung, mindestens 0,05. Dezimalkomma ist erlaubt, ein leeres Feld ist falsch. Ausnahmen (Absprache 25.12.2026): Modul 1 mit 3 %, mindestens 1,5 kN bzw. 1,5° (Ablesen aus der Zeichnung; Winkel über `winkelAbstand`, 359,5° ≙ 0°), Modul 2 mit 3 %, mindestens 0,15 m (Raster 0,1 m). Die Toleranz steht in jeder Übung über dem Prüfen-Knopf.

Zufallsaufgaben werden verworfen, wenn sie nicht eindeutig sind (z. B. V = 0 zwischen zwei Lasten in Modul 4, Ausnutzung zwischen 97 % und 103 % in Modul 6).

## 5 Build, Cache und Versionen

```sh
npm ci              # einmalig, nur für Tailwind
npm test            # alle Tests (node --test)
npm run build:css   # nach neuen Tailwind-Klassen
npm run cache       # nach Änderungen an labor.js, labor.css, statik-core.js, tailwind.min.css, qrcode.js
```

- **Cache-Schutz:** `npm run cache` (`tools/cache-version.js`) setzt in allen Seiten `?v=` hinter den gemeinsamen Dateien auf eine Prüfsumme des Inhalts. `version.js?v=` ist die Gesamtversion. Ohne das mischt GitHub Pages am Handy neue Seiten mit alten Skripten → „Script error“ und leere Zeichnungen. `npm test` meldet einen vergessenen Lauf.
- **Ältere Handy-Browser:** kein `?.` und kein `??` in Skripten (Test in `tests/cache.test.js`).
- **Versionen:** nur in `version.js`. Bei jeder Änderung an einem Modul dessen Version und `stand` erhöhen und die Gesamtversion; ein neues Modul ist eine neue Hauptversion. Danach `version.js?v=` in allen Seiten anpassen (außer den Weiterleitungen).

## 6 Tests

| Datei | prüft |
|---|---|
| `tests/statik-core.test.js` | Rechenkern Modul 1–8: Tabellenwerte, Handrechnungen, Sonderfälle, Aufgaben der Abschlussprüfung 2026 A und B, Übergaben 3 → 4 → 6, Aufgabengeneratoren (Hunderte Zufallsaufgaben lösbar und im Gleichgewicht), `pruefeWert` |
| `tests/holzbau.test.js` | Modul 9 und 10 mit Handrechnungen: Schneelast, Knickbeiwert, Pfette, Stütze, k_mod-Kombinationen, Windlasten, Wandbeiwerte, Kragstütze, Strebe |
| `tests/labor.test.js` | `fmt()` |
| `tests/version.test.js` | Versionsangaben, `version.js?v=`, Weiterleitungen |
| `tests/cache.test.js` | Prüfsummen, Fehlermeldung bei Ladefehlern, verbotene Syntax |

Erwartete Werte in Tests immer von Hand herleiten (Formel oder Rechnung im Kommentar), nicht aus der Ausgabe des Programms abschreiben. Zusätzlich zu `npm test` die geänderten Seiten im Browser laden (Playwright mit Chromium), auf JavaScript-Fehler prüfen und Zeichnungen per Screenshot ansehen – die Seiten selbst haben keine automatischen Tests.

## 7 Bekannte Grenzen

- Einfeldträger: nur Einzellasten und konstante Streckenlasten (keine Dreieckslasten), konstantes EI; keine feldweise ungünstige Laststellung (Lasten wirken voll auf Feld und Kragarm).
- Durchlaufträger: je Feld eine Gleichlast und eine Einzellast; Lastfallkombinationen (feldweise Nutzlast) stellt man von Hand ein.
- Modul 3: ohne Schneelast; Wichten sind Richtwerte und änderbar.
- Modul 6: nur Biegespannung – kein Höhenbeiwert k_h (sichere Seite), kein Kippen, kein Schub, keine Durchbiegung.
- Modul 8: der Balkon hat vereinfacht dasselbe g_k wie die Decke.
- Modul 9 und 10 sind Vorbemessungen für den Projektunterricht und ersetzen keine Tragwerksplanung. Vereinfachungen und noch im Tabellenbuch zu prüfende Werte nennt jede Seite unter „Annahmen“ und die ROADMAP (u. a. Tabellen 7.7 und 7.9, f_t,0,k von C24, weitere Kombinationen mit Sog).
- Zeichnungen und Bedienung werden nicht automatisch getestet.

## 8 Regeln für künftige Änderungen

1. Neue Rechnungen in `statik-core.js` mit Test schreiben, nicht im Modul. Auch Übergaben und Prüflogik gehören in den Rechenkern.
2. Fachliche Kennwerte mit Quelle (Norm, Tabelle) als Kommentar; Unsicheres offen als „bitte im Tabellenbuch gegenprüfen“ kennzeichnen und in die ROADMAP aufnehmen.
3. Konventionen aus Abschnitt 2 einhalten (V statt Q in Texten, Index Ed, positive Werte nach unten, `fmt()`, `<sub>` bzw. `fillTextSub`).
4. Didaktische Entscheidungen (Einheiten, Rechenverfahren, Toleranzen) mit der Lehrkraft absprechen und mit Datum im Code oder in der ROADMAP vermerken.
5. Vor jedem Push: `npm run cache` (falls nötig), Versionen erhöhen, `npm test` grün, Browserprüfung.
6. Neues Modul: Kachel in `index.html`, Farbe in `labor.css`, Eintrag in `version.js` und `tests/version.test.js`, README (Modulliste und Offline-Paket), ROADMAP, diese Datei.
7. Alte Weiterleitungsseiten nicht löschen und nicht weiterentwickeln.
