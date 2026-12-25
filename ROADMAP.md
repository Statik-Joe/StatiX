# Roadmap – Virtuelles Bautechnik-Labor

Geplante Erweiterungen in der Reihenfolge, in der sie umgesetzt werden sollen. Erledigte Punkte werden abgehakt und mit der Version vermerkt, in der sie erschienen sind (siehe `version.js`).

## Fundament: Befunde aus der Prüfung vom 10.11.2026

To-do-Liste der Code-Prüfung (Rechenkern, Einheitlichkeit, Handy). Reihenfolge nach Schweregrad; Nummern wie in der Befundliste. Neue Funktionen kommen hier nicht hinzu.

### Hoch

- [x] **1 · Modul 7 / Rechenkern: Einzellast genau auf dem rechten Feldauflager (a = L) ging verloren** – Zweifeldträger 5 + 5 m, F = 20 kN auf B: Soll B = 20 kN, Ist 0 kN. Die Last wird jetzt dem Auflager zugerechnet; Tests für a = 0, a = L und Summe = Gesamtlast – Modul 7 Version 1.4 / Labor 3.7
- [x] **2 · Modul 6: Übergebenes Moment aus Modul 4 wurde bei aktivem „Fortschritt speichern“ überschrieben** – Übergabe wird jetzt nach dem Wiederherstellen angewendet – Modul 6 Version 1.11 / Labor 3.7
- [x] **3 · Modul 2: falsches „Perfektes Gleichgewicht“** – feste Schwelle 0,005 kNm durch den Vergleich m₁ · l₁ = m₂ · l₂ ersetzt (`hebelVergleich` in `statik-core.js`, getestet für alle Reglerstellungen) – Modul 2 Version 1.10 / Labor 3.7

### Mittel

- [x] **4 · Modul 2, Übung:** Wippe kippte trotz „Richtig!“ – Aufgaben liegen jetzt samt Lösung auf dem Raster der Regler (`erzeugeHebelAufgabe`, Massen in 5-kg-Schritten); dabei behoben: Nach dem Prüfen zeigte die Wippe den Stand von vor der Antwort – Modul 2 Version 1.11 / Labor 3.8
- [x] **5 · Modul 4:** Feldmoment (bei V = 0) und Stützmomente M_A, M_B mit Vorzeichen im Ergebnis, im Rechenweg, in der Zeichnung, im Druckblatt und im PNG-Export (`momenteEinfeldtraeger`); an Modul 6 geht weiter das betragsgrößte Moment – Modul 4 Version 1.18 / Labor 3.8
- [x] **6 · Modul 4:** roher Formelcode im Rechenweg durch F<sub>v</sub> = F · sin(α) ersetzt – Labor 3.8
- [x] **7 · Modul 1 und 2:** „Prüfen“ nach dem Prüfen gesperrt bis zur nächsten Aufgabe; dabei behoben: In Modul 1 zeigte die Lösung nach „Neue Aufgabe“ im Übungsmodus nur „?“ – Labor 3.8
- [x] **8 · Modul 1:** Winkel φ modulo 360° geprüft (`winkelAbstand`); bei F_R < 1,5 kN wird φ nicht gewertet – Modul 1 Version 1.12 / Labor 3.8
- [x] **9 · Modul 1, 2, 6:** Rechnungen im Rechenkern (`addiereKraefte`, `zerlegeSchraegeLast`, `hebelMomente`, `querschnittswerte`, `biegespannung`) mit Referenzfällen getestet – Labor 3.8
- [x] **10 · Handy (GitHub Pages):** `?.` entfernt; Cache-Schutz über Prüfsummen (`npm run cache`, von `npm test` geprüft), damit keine neue Seite mit alter Skriptdatei läuft; sichtbare Fehlermeldung statt leerer Zeichnung; Test gegen `?.`/`??` – alle Module / Labor 3.8
- [x] **11 · Modul 6:** Nachweis mit Bemessungswerten nach Eurocode als Standard (σ_Ed ≤ f_d; C24, GL24h, S235, S355; k_mod nach Lasteinwirkungsdauer; f_d als zusätzliches Prüffeld in der Übung), umschaltbar auf zulässige Spannungen; Kennwerte mit Normquelle im Rechenkern – *Werte bitte im Tabellenbuch gegenprüfen* – Modul 6 Version 1.13 / Labor 3.9

### Niedrig

- [x] **12 · Modul 4, Übung:** Aufgaben „zwei Einzellasten“ mit V = 0 zwischen den Lasten werden verworfen (x₀ nicht eindeutig), Test mit 300 Aufgaben – Modul 4 Version 1.21 / Labor 3.13
- [x] **13 · Modul 6:** Nachweis mit den angezeigten, auf 2 Stellen gerundeten Werten („14,77 ≤ 14,77“ ist erfüllt), Ausnutzungsgrad passend dazu (`spannungsnachweis`); Übungsaufgaben mit 97–103 % Ausnutzung werden verworfen (`uebungsmomentSpannung`) – Modul 6 Version 1.14 / Labor 3.13
- [x] **14 · alle Module:** Toleranzen vereinheitlicht, alle Übungen prüfen mit `pruefeWert()` – Standard 2 %, mindestens 0,05 (bestätigt am 09.12.2026; Modul 3 bisher mindestens 0,02); Ausnahmen bleiben (Absprache 25.12.2026): Modul 1 3 %, mindestens 1,5 kN bzw. 1,5° (Ablesen aus der Zeichnung), Modul 2 3 %, mindestens 0,15 m (0,1-m-Raster). Dabei behoben: Ein leeres Feld galt in `pruefeWert()` als 0 – Modul 1 Version 1.14, Modul 2 Version 1.13, Modul 3 Version 1.7, Modul 6 Version 1.15, Modul 7 Version 1.9 / Labor 5.2
- [x] **15 · Modul 1 und 4:** unterschiedliche Winkeldefinition in README und in beiden Modulen erklärt; Modul 1 bestimmt φ im Rechenweg über Hilfswinkel und Quadrant (`winkelAusKomponenten`) – Modul 1 Version 1.13, Modul 4 Version 1.21 / Labor 3.13
- [x] **16 · Modul 4 und 5:** alte Bezeichnungen bereinigt (V(x) statt Q(x) in Teil B und im Protokoll, PNG-Dateiname `modul4_…`) – Modul 5 Version 1.14 / Labor 3.13
- [x] **17 · Modul 5:** V-Linie am rechten Ende (Kragarmspitze oder Auflager B) senkrecht zur Nulllinie geschlossen – Modul 5 Version 1.14 / Labor 3.13
- [x] **18 · Modul 7:** Übungsprotokoll wird bei „Fortschritt speichern“ mitgesichert; „Prüfen“ bis zur nächsten Aufgabe gesperrt – Modul 7 Version 1.7 / Labor 3.13
- [x] **19 · Modul 2 / `fmt()`:** `fmt()` rundet kaufmännisch, auch bei negativen Werten und binären Rundungsresten (−9,375 → −9,38), Tests in `tests/labor.test.js`; Modul 2 zeigt die Gewichtskraft ohne Rundungssprung (490,5 N = 0,4905 kN) – Modul 2 Version 1.12 / Labor 3.13
- [x] **20 · Modul 4:** Anfang einer Streckenlast beim Ziehen nicht über ihr Ende hinaus (und Ende nicht vor den Anfang) – Modul 4 Version 1.19 / Labor 3.10

### Danach

- [x] **Testsuite** um Referenzfälle ergänzt: Einfeldträger-Sonderfälle (Teilstreckenlasten, Last über dem Auflager, zwei symmetrische Lasten, Überlagerung), Modul 1/2/6 (Quadranten, Gleichgewicht, zulässige Spannungen, k_mod ständig), Übergabekette Modul 3 → 4 → 6 mit Prüfung 2026 B. Die Übergaben stehen dafür jetzt im Rechenkern (`linkModul4AusModul3`, `leseLastenAusModul3`, `linkModul6AusModul4`, `leseMomentAusModul4`) – Modul 4 Version 1.23 / Labor 5.2
- [x] **Technische Dokumentation** in `TECHNIK.md` (Aufbau, genutzte Rechenkern-Funktionen je Modul, Übergaben, Formeln je Modul, Vorzeichen und Einheiten, Toleranzen, Build und Cache, Tests, bekannte Grenzen, Regeln für künftige Änderungen); veraltete Kommentare im Rechenkern berichtigt – Labor 5.2

## Geplant

Reihenfolge nach Absprache vom 09.12.2026: Prüfungsrelevantes zuerst.

- [x] **1 · Übungsaufgabengenerator im Stil der Abschlussprüfung** – neues Modul 8 „Prüfungsaufgaben“: Auswahl aus sechs Teilen (komplette Aufgabe, nur Lastannahme g_k, q_k → g_d, q_d, E_d, nur wirksame Stützweite l_eff, nur Auflagerkräfte, nur Schnittgrößen V, x₀, M einschließlich Kragarm und Einzellasten, V- und M-Verlauf skizzieren mit Selbsteinschätzung); Holzbalkendecke oder Stahlbetondecke auf Unterzug; l_eff = l_n + t₁/2 + t₂/2, umschaltbar auf 1,05 · l_n (Absprache 09.12.2026); Teilaufgaben mit den Operatoren der Abschlussprüfung (ermitteln, berechnen/bestimmen, freimachen, zeichnerisch darstellen, skizzieren) samt Definition und Anforderungsbereich aus der Operatorenliste des HMKB (Stand August 2026, ZAP 2027; mit der Fassung von August 2024 abgeglichen – die verwendeten Operatoren sind unverändert); Lösung und Lösungsweg je Teilaufgabe zum Aufdecken, Freikörperbild zu den Auflagerkräften, erste Hinweise auf typische Fehler (andere l_eff-Regel, Dicke in cm, Vorzeichen, A und B vertauscht, Trennwandzuschlag vergessen), Protokoll; Aufgabencode mit Prüfzeichen (auch als `?code=…`), Rechnung getestet im Rechenkern (`erzeugePruefungsaufgabe`). Alte Prüfungen als Vorlage stehen aus Datenschutzgründen nicht zur Verfügung; Punkte je Teilaufgabe und Zeitvorgabe noch offen – Modul 8 Version 1.0 / Labor 4.0
- [x] **2 · Gleiche Aufgabe für die ganze Klasse** – Knopf „📱 Für die Klasse“ in Modul 8: QR-Code, großer Aufgabencode und Link `?code=…` zum Kopieren, aktualisiert sich bei jeder neuen Aufgabe. Der QR-Code entsteht ohne Internet im Browser (`qrcode.js`, qrcode-generator 1.4.4, MIT). Online zeigt der Link auf dieselbe Seite, offline auf die Fassung bei GitHub Pages (`PAGES_ADRESSE` in `statik-core.js` – *Adresse bitte bestätigen*); offline lässt sich der Code eintippen – Modul 8 Version 1.4 / Labor 5.2
- [ ] **3 · Formelsammlung zum Ausdrucken** – Vorzeichen, Einheiten, Bemessungswerte, Auflagerkräfte, Schnittgrößen, Querschnittswerte und Tabellenbeiwerte, genau so, wie die Module rechnen
- [ ] **4 · Selbstlernpfad: Schnittgrößen von Hand berechnen** – Schritt für Schritt wie in Modul 7: Freischneiden, Auflagerkräfte aus ΣM = 0 und ΣF_z = 0, Querkraft- und Momentenverlauf (V und M) an Schnittstellen bestimmen, max M bei V = 0, Kontrolle; mit Grafiken und Übungen zur Selbstkontrolle (baut auf dem Rechenweg mit Zahlen aus Modul 4 auf)
- [ ] **5 · Typische Fehler gezielt zurückmelden** – statt nur ❌ ein Hinweis wie „A und B vertauscht?“, „N statt kN?“, „Vorzeichen?“ oder „q · L statt q · L² / 8?“ in allen Übungen (Modul 3 erkennt schon „Dicke in cm statt m“)
- [ ] **Zusammengesetzte Querschnitte** – Schwerpunkt, Trägheitsmoment I und Widerstandsmoment W für T- und U-Profile
- [ ] **Schwierigkeitsstufen in Modul 5** – von leicht bis schwer

### Optional (nicht prüfungsrelevant)

- [ ] **Schneelast für Dächer (Modul 3)** – s = μ · s_k nach DIN EN 1991-1-3 mit NA: Schneelastzone, Geländehöhe, Formbeiwert für Flachdach; Übergabe als zusätzliche Streckenlast an Modul 4 (die Rechnung gibt es seit Labor 5.0 im Rechenkern: `schneelastBoden`, genutzt in Modul 9)
- [ ] **Bemessung (Modul 6)** – W_erf = M_Ed / f_d berechnen (bzw. M / σ_zul im alten Verfahren) und ein passendes Profil aus einer Tabelle wählen (Holzbalken b × h, IPE/HEA)

### Projekt Fahrradunterstand (Modul 9 und 10): Befunde aus der Prüfung des Rechenkerns vom 21.12.2026

- [x] **k_mod je Lastkombination** – bisher nur 1,35 G + 1,5 S mit k_mod = 0,9. Jetzt zusätzlich „nur Eigengewicht“ 1,35 G mit k_mod = 0,6 (ständig, DIN EN 1995-1-1, 3.1.3(2)): Pfette (Biegung, Schub), Innenstütze (Knicken, Querdruck) und in Modul 10 als LK 4. Bei schwerem Dach (Gründach) maßgebend; Beispiel intensives Gründach, C24 12 cm, L = 3,00 m: vorher 12/20 als ausreichend angezeigt, nötig 12/22. Rechenweg zeigt den Vergleich E_d / k_mod – Modul 9 Version 1.1, Modul 10 Version 1.1 / Labor 5.1
- [x] **Modul 10, LK 3 (Dach im Sog)** – die waagerechte Dachkraft quer wurde mit c_f,Druck gerechnet; jetzt mit |c_f,Sog| · sin α (Pult- und Flachdach). Beispiel Pultdach 20°, offen: 4,3 statt richtig 6,7 kN für die ganze Anlage. Kopfverschiebung mit dem ungünstigeren Windfall – Modul 10 Version 1.1 / Labor 5.1
- [ ] **Weitere Kombinationen mit Sog** – z. B. 1,35 G + 0,75 S + 1,5 W_Sog (Druck mit großem Moment); nach Abschätzung meist nicht maßgebend, weil σ_m überwiegt – bei Bedarf ergänzen
- [x] **Rückwand wie freistehende Wand** – statt c_p,net = 1,3 jetzt DIN EN 1991-1-4, 7.4.1, Tabelle 7.9: Bereiche A bis D ab dem freien Ende, je nach l/h bzw. mit Seitenwänden als Ecken, jede Stütze für den ungünstigsten Streifen; Lattung wie φ = 0,8 (statt × 0,7). Im Referenzfall (14 m, h = 2,40 m) Wandlast je Stütze 3,15 statt 2,28 kN/m – *Tabellenwerte bitte im Tabellenbuch gegenprüfen* – Modul 10 Version 1.2 / Labor 5.2
- [x] **Satteldach** – c_f nach Tabelle 7.7 statt wie Pultdach (unter 5° wie bei 5°) – *Werte bitte gegenprüfen* – Modul 10 Version 1.2 / Labor 5.2

### Projekt Fahrradunterstand (Modul 9 und 10): im Tabellenbuch prüfen

- [x] **Rissbeiwert k_cr beim Schubnachweis** – jetzt nach DIN EN 1995-1-1/NA: 2,0 / f_v,k für Vollholz (C24: 0,50) und 2,5 / f_v,k für BSH (GL24h: 0,71), statt 0,67 (Absprache 25.12.2026; *Wert im Tabellenbuch bestätigen*) – Modul 9 Version 1.2 / Labor 5.2
- [ ] **Zugfestigkeit f_t,0,k von C24** – 14 N/mm² (DIN EN 338 ältere Fassung) oder 14,5 N/mm² (Fassung 2016); wirkt nur beim abhebenden Wind in Modul 10
- [ ] **Wichte des Holzes** – Eigengewicht der Pfetten mit 5,0 kN/m³ auf der sicheren Seite, Modul 3 nutzt 4,2 kN/m³ (C24) bzw. 3,7 kN/m³ (GL24h)
- [ ] **Vereinfachte Windbeiwerte** – Stütze c_f = 2,0, Lattung mit Lücken wie φ = 0,8, Versperrung „mit Wand“ als φ = 1; Satteldach ohne waagerechten Anteil aus c_f; Werte der Tabellen 7.7 (Satteldach) und 7.9 (Wände) gegenprüfen
- [ ] **Schnee- und Windzone des Schulstandorts** als Voreinstellung (zurzeit Schneelastzone 2, 300 m ü. NN, Windzone 1)
- [ ] **Eigengewichte der Eindeckungen** – Richtwerte (Trapezblech 0,10, Doppelstegplatten 0,05, Gründach extensiv 1,50, intensiv 4,00 kN/m²) mit Herstellerangaben vergleichen

## Später

- [ ] **Fachwerke** – Stabkräfte mit Knotenpunktverfahren oder Ritterschnitt, Zug und Druck farbig markiert

## Erledigt

- [x] **Projekt Fahrradunterstand: Modul 9 „Pfette und Stützen“ und Modul 10 „Stütze unter Wind“** – die beiden eigenständigen Vorplanungswerkzeuge im Stil des Labors eingebunden, mit eigenem Abschnitt auf der Startseite. Rechnung in den gemeinsamen Rechenkern verlegt (`bemessePfette`, `bemesseStuetzeVertikal`, `windNachweis` u. a.) und mit Handrechnungen getestet; Ergebnisse in 3000 bzw. 600 Fällen identisch mit den bisherigen Werkzeugen. Schreibweise wie in der Abschlussprüfung (g_k, q_k, g_d, q_d, E_d, M_Ed, V_Ed, N_Ed, Knicklänge l_k), Rechenweg mit eingesetzten Zahlen, auf dem Handy mitlaufende Ergebnisleiste, Projektprotokoll mit Varianten zum Vergleichen und Exportieren, Übergabe der Eingaben von Modul 9 an Modul 10, lokales Speichern nur mit „Fortschritt speichern“. Offene Kennwerte siehe oben – Modul 9 und 10 Version 1.0 / Labor 5.0

- [x] **Querkraft positiv nach unten** – V wird wie M mit positiven Werten nach unten aufgetragen, damit „plus“ in beiden Diagrammen auf derselben Seite liegt (Absprache 12.12.2026); in Modul 4, 5, 7 und 8 (Lösung „V- und M-Verlauf“); Modul 5 ohne den Schalter für die andere V-Konvention, dafür ein kurzer Hinweis über den Aufgaben – Modul 4 Version 1.22, Modul 5 Version 1.15, Modul 7 Version 1.8, Modul 8 Version 1.3 / Labor 4.3
- [x] **Modul 8: Grundriss und Schnitt, Kragarme** – neuer Teil „Tragsystem aus Grundriss und Schnitt“ und komplette Aufgabe mit Grundriss (Erdgeschoss, Wände geschnitten, Pos. 1 und Balkon gestrichelt, Spannrichtung, Schnittlinie A–A, Maßketten nach DIN 1356 mit Maßen nach DIN 4172) und Schnitt A–A im selben Maßstab: Einfeldträger, Kragarm links, rechts oder an beiden Enden (Balkon), teils mit tragender Innenwand und Nachbarraum (Pos. 2 spannt quer). Daraus das statische System wählen (Lösung mit Skizze), l_eff = l_n + t₁/2 + t₂/2 mit den Wanddicken (auch bei t > h) bzw. 1,05 · l_n und l_K = ü + t/2 (Absprache 12.12.2026); die Kragarmlängen werden immer abgefragt (ohne Kragarm 0), damit die Felder das System nicht verraten. Komplette Aufgabe mit Balkon: q_k,Balkon = 4,0 kN/m² (Kategorie Z), q_d,Balkon und E_d,Balkon, Auflagerkräfte, x₀, M_Ed,F und Stützmomente, Freikörperbild und Verläufe mit E_d und E_d,Balkon; Hinweise auf typische Fehler (nur l_n, nur ü, ganze Wanddicke, Raum- statt Balkonnutzlast, Kragarm übersehen). Handrechnungen als Referenztests im Rechenkern. Ältere Aufgabencodes (Labor 4.0/4.1) laden jetzt andere Aufgaben – Modul 8 Version 1.2 / Labor 4.2
- [x] **Modul 8: Detail des Deckenaufbaus** – bei „Komplette Aufgabe“ und „Nur Lastannahme“ steht über der Schichttabelle eine Detailzeichnung (Schnitt, nicht maßstäblich): Schichten von oben nach unten mit Baustoff und Dicke, Bruchlinien am Ausschnittrand; Holzbalkendecke mit zwei Balken (b/h), Schichten im Gefach und Achsabstand e. Auf dem Handy bei der Holzbalkendecke Beschriftung als Legende unter dem Schnitt. Farben und Schraffuren wie in Modul 3 (`schichtFlaeche` jetzt gemeinsam in `labor.js`). Dazu der Schalter „Wichten γ der Schichten“: in der Aufgabe angeben oder selbst nachschlagen wie in der Prüfung (dann ohne γ in Tabelle und Aufgabentext; Wichten-Tabelle unter „📖 Tabellen“, Hinweis „knapp daneben“ bei g_k, Vermerk im Protokoll; ändert nur die Anzeige, nicht den Aufgabencode) – Modul 8 Version 1.1, Modul 3 Version 1.6 / Labor 4.1
- [x] **Bedienung und Rechenwege (Durchsicht Dezember 2026)** – Modul 4: Ergebnisse oben neben der Zeichnung, Rechenweg mit eingesetzten Zahlen (Lasten, ΣM um A und B, Kontrolle ΣF<sub>z</sub>, V(x) und x₀, Feldmoment aus den Anteilen, Stützmomente), Werte an der V- und M-Linie (Sprünge, Knicke, unter den Lasten) ohne Überlappung, Lehrkraftwerkzeuge eingeklappt, Arbeitsblatt ohne Lösung mit leeren Achsen und Hilfslinien zum Selbsteinzeichnen; Modul 1: Rechenweg mit eingesetzten Werten; Modul 1, 2, 3, 6 und 7: einheitlicher Übungsablauf („Neue Aufgabe“ startet die Übung, „Prüfen“ bis zur nächsten Aufgabe gesperrt); Startseite und Modul 3 beschreiben Modul 6 mit dem Eurocode-Nachweis – Labor 3.13
- [x] **Modul 4: Sonde verdeckt die Linien nicht mehr** – statt des schwebenden Fensters an der Maus stehen x, V und M als kleine Schilder über den Diagrammen (in der Titelzeile, auf dem Handy eine Zeile darunter); der Hinweis zum Zusammenhang V ↔ M steht unter der Zeichnung; verlässt die Maus die Zeichnung, verschwindet die Sonde – Modul 4 Version 1.20 / Labor 3.12
- [x] **Modul 7, Schritt 6 ausgebaut** – Handrechnung am Beispiel aus Schritt 4: Querkraft an den markanten Stellen (Sprung = Auflagerkraft), x₀ und max M_F aus V = 0, Kontrolle von M_B mit dem Schnitt links von B, Momentennullpunkt, Flächenregel V ↔ M, Merkkasten „maßgebendes Moment“ und Selbstkontrolle mit Lösung; Zahlen per Test gegen den Rechenkern geprüft – Modul 7 Version 1.6 / Labor 3.11
- [x] **Modul 4: Lasten hinzufügen und löschen** – Streckenlasten q₁, q₂, … und Einzellasten F₁, F₂, … frei hinzufügen (je bis zu 6) und mit ✕ löschen, die übrigen werden neu durchnummeriert; Unterrichtsszenarien, Übung, Übernahme aus Modul 3, Druckblatt und „Fortschritt speichern“ arbeiten mit der Lastliste – Modul 4 Version 1.19 / Labor 3.10
- [x] **Momentenlinie der Kachel Modul 4 korrigiert** – exakte Parabeln für Gleichstreckenlast: Feldmoment, steiler Anstieg zum Stützmoment über B, Knick am Auflager, waagerechtes Auslaufen am freien Kragarmende – Labor 3.6
- [x] **Isometrische Grafiken auf der Startseite** – jede Modulkachel zeigt das Thema als isometrisches Bauteil in der Modulfarbe (Modul 4 mit Kragarm und Momentenlinie über Feld und Kragarm); reines SVG, offline und auf jeder Bildschirmgröße scharf. Modul 4: Eingabespalte auf dem Desktop so hoch wie die Zeichnung – Labor 3.5
- [x] **Übungsmodus in Modul 4** – zufällige Träger im Stil der Abschlussprüfung (Gleichlast, mit Einzellast, mit Kragarm links oder rechts, zwei Einzellasten) mit Bemessungslasten; A_Ed,V, B_Ed,V, x₀ (V = 0) und M_Ed,F selbst berechnen; Ergebnisse, Verläufe und Rechenweg bleiben bis zum Prüfen verborgen, danach Rechenweg mit Zahlen Schritt für Schritt; Protokoll-Export – Modul 4 Version 1.16 / Labor 3.4
- [x] **Bemessungswerte nach Eurocode wie in der Abschlussprüfung** – Modul 3 zeigt erst g_k und q_k, dann g_d, q_d und E_d, übt die Bemessungswerte und übergibt sie an Modul 4; Modul 4 mit Index Ed (Schalter „Lasten sind Bemessungswerte“); Querkraft heißt in allen Modulen V; Modul 6 warnt bei übergebenem M_Ed; Baustoffe aus der Prüfung 2026 ergänzt bzw. angepasst (Fertigparkett, XPS, Kalkgipsputz, Kunststoffboden, Siebdruckplatte, Stahlträger IPE als Balken) – Labor 3.3
- [x] **Modul 3: Gründach** – Gründach- und Flachdachschichten (Substrat und Drainage wassergesättigt nach FLL, Vliese, Abdichtung, Bewuchs als Flächenlast), Vorlagen „Gründach extensiv“ und „Dachgarten“, Nutzlastkategorie H (nicht begehbares Dach), Hinweis auf die Schneelast, Exkurs im Selbstlernpfad, Gründach-Aufgaben in der Übung – Modul 3 Version 1.2 / Labor 3.2
- [x] **Modul 3: Dämmung und Schüttung zwischen den Balken** – Lage je Schicht wählbar (über, zwischen, unter den Balken); Schichten im Gefach zählen mit (e − b) / e, Prüfung gegen die Balkenhöhe, Vorlagen, Übung und Selbstlernpfad ergänzt – Modul 3 Version 1.1 / Labor 3.1
- [x] **Neues Modul 3: Lastannahme für Decken** – Selbstlernpfad mit Grafiken (Deckenschnitt, g = d · γ, Einzugsbreite), Rechner für Stahlbeton- und Holzbalkendecken mit Schichtaufbau, Nutzlast nach Kategorie und Trennwandzuschlag, Übung mit Selbstkontrolle und Protokoll, Übergabe von g_k und q_k an Modul 4. Die bisherigen Module 3–6 sind zu 4–7 geworden; alte Adressen leiten weiter, gespeicherter Fortschritt wird übernommen – Labor 3.0

> Hinweis: Die Einträge unten verwenden bereits die Modulnummern ab Labor 3.0.

- [x] **Mitwachsende Zeichnungen in Modul 1, 2 und 4 bis 6** – eigenes Handy-Layout mit normal großer Schrift, Ziehen per Finger in Modul 2 und 4, PNG-Export in Modul 4 auch auf dem Handy; Kasten „SchnittGrip Pro“ in Modul 4 entfernt – Labor 2.2
- [x] **Grafiken im Selbstlernpfad (Modul 7)** – Vergleich Einfeld-/Zweifeldträger, Unbekannte und fehlende Verformungsbedingung, Lastfall-Skizzen in der Beiwert-Tabelle, Beispielsystem, Lastaufteilung, Null-Stellen, Zugseite und Bewehrung, Idee der Dreimomentengleichung – Modul 7 Version 1.1 / Labor 2.1
- [x] **Handy und Tablet** – Touch-Mindestgrößen auf allen Geräten mit Fingerbedienung, mitwachsende Zeichnungen in Modul 7, Hinweis zum Querformat bei festen Zeichnungen, kein verschachteltes Scrollen in Modul 4 auf dem Tablet – Labor 2.1
- [x] **Einheitlichkeit geprüft** – Beschriftungen mit Eingabefeldern verknüpft, Rundungstoleranz in jeder Übung angegeben, Anführungszeichen vereinheitlicht – Labor 2.1
- [x] **Durchlaufträger mit 3 oder 4 Auflagern (Modul 7)** – Selbstlernmodul mit Schritt-für-Schritt-Anleitung, Beiwert-Tabelle, Übung mit Selbstkontrolle und Rechner für eigene Stützweiten und Lasten – Modul 7 Version 1.0 / Labor 2.0
- [x] Einheitlicher Aufbau aller Module (Einheiten kN/kNm, Dezimalkomma, gemeinsame Kopfzeile) – 1.x
- [x] Modul 6 Spannungsnachweis mit Erfolgskontrolle und Übernahme von M_max aus Modul 4 – 1.x
- [x] Gemeinsamer, getesteter Rechenkern für Modul 4 und 5 – 1.x
- [x] Touch-Bedienung, Präsentationsmodus und Vollbild – 1.x
- [x] Lernfortschritt lokal speichern, Lehrkraftmodus mit Druckansicht in Modul 4 – 1.x
- [x] Versionsnummer und Aktualisierungsdatum in jedem Modul – 1.8
