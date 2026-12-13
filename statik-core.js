// ==========================================================================
// Gemeinsamer Rechenkern für Einfeldträger mit optionalen Kragarmen.
// Wird von Modul 4 (Schnittgrößen) und Modul 5 (Diagramme zuordnen) genutzt,
// damit beide Module garantiert gleich rechnen. Getestet in tests/statik-core.test.js
// (npm test) gegen Tabellenwerte wie M = F·L/4 und M = q·L²/8.
//
// Koordinaten: x in m, Auflager A (Festlager) bei x = 0, Auflager B (Loslager) bei x = L.
// Kragarme liegen bei x < 0 (links) bzw. x > L (rechts).
// Lasten wirken nach unten und sind positiv: Einzellasten F [kN], Streckenlasten q [kN/m].
// Vorzeichen der Schnittgrößen (Schnittufer links): Q positiv, wenn die Summe links
// nach oben zeigt; M positiv bei Zug an der Unterseite (Feldmoment).
// ==========================================================================

// system = { L, pointLoads: [{ F, x }], udls: [{ q, start, end }] }
// Liefert Auflagerkräfte A, B, Gesamtlast und die Funktion schnitt(x) -> { Q, M }.
// Winkel werden von der Trägerachse aus gemessen: 0° nach rechts, 90° nach unten.
function zerlegeKraft(F, alpha) {
    const radians = (alpha * Math.PI) / 180;
    return {
        horizontal: F * Math.cos(radians),
        vertical: F * Math.sin(radians)
    };
}

function istImWertebereich(value, min, max) {
    if (typeof value === 'string' && value.trim() === '') return false;
    const number = Number(value);
    return Number.isFinite(number) && number >= min && number <= max;
}

function momentParameterwert(value) {
    if (value === null || value === undefined || (typeof value === 'string' && value.trim() === '')) return null;
    const moment = Number(value);
    if (!Number.isFinite(moment) || moment < 0) return null;
    return Math.round(moment * 100) / 100;
}

function erhoeheQuizPunktestand(punkte, versuche, richtig) {
    return {
        punkte: punkte + (richtig ? 1 : 0),
        versuche: versuche + 1
    };
}

// ==========================================================================
// Kräfteaddition (Modul 1)
// ==========================================================================
// Zwei Kräfte F₁, F₂ [kN] mit Winkeln α₁, α₂ [°], gemessen gegen den Uhrzeigersinn von der positiven
// x-Achse (0° nach rechts, 90° nach oben – wie im Mathematikunterricht; anders als in Modul 4).
// Liefert die Komponenten, die Resultierende F_R und ihren Winkel φ im Bereich 0° ≤ φ < 360°.
function addiereKraefte(F1, alpha1, F2, alpha2) {
    const rad = Math.PI / 180;
    const f1x = F1 * Math.cos(alpha1 * rad), f1y = F1 * Math.sin(alpha1 * rad);
    const f2x = F2 * Math.cos(alpha2 * rad), f2y = F2 * Math.sin(alpha2 * rad);
    const frx = f1x + f2x, fry = f1y + f2y;
    let ang = Math.atan2(fry, frx) / rad;
    if (ang < 0) ang += 360;
    return { f1x, f1y, f2x, f2y, frx, fry, fr: Math.hypot(frx, fry), ang };
}

// Wirkungswinkel φ (0° … 360°, gegen den Uhrzeigersinn ab der positiven x-Achse) so, wie man ihn von Hand
// bestimmt: Hilfswinkel φ′ = arctan(|F_y| / |F_x|) zur x-Achse, dann je nach Quadrant
// I: φ = φ′, II: φ = 180° − φ′, III: φ = 180° + φ′, IV: φ = 360° − φ′.
// Rückgabe { hilfswinkel, quadrant (1 … 4), phi } oder null, wenn F_x = F_y = 0 (keine Richtung).
function winkelAusKomponenten(fx, fy) {
    if (Math.hypot(fx, fy) < 1e-12) return null;
    const h = Math.atan2(Math.abs(fy), Math.abs(fx)) * 180 / Math.PI;
    if (fx >= 0 && fy >= 0) return { hilfswinkel: h, quadrant: 1, phi: h };
    if (fx < 0 && fy >= 0) return { hilfswinkel: h, quadrant: 2, phi: 180 - h };
    if (fx < 0) return { hilfswinkel: h, quadrant: 3, phi: 180 + h };
    return { hilfswinkel: h, quadrant: 4, phi: 360 - h };
}

// Schräge Last F [kN] auf einer waagerechten Fläche, β [°] = Winkel zur Flächennormalen (Senkrechten).
// F_y = F · cos β (senkrecht auf die Fläche), F_x = F · sin β (waagerecht)
function zerlegeSchraegeLast(F, beta) {
    const b = beta * Math.PI / 180;
    return { Fy: F * Math.cos(b), Fx: F * Math.sin(b) };
}

// Kleinster Abstand zweier Winkel in Grad (359,5° und 0° liegen 0,5° auseinander, −30° und 330° 0°)
function winkelAbstand(a, b) {
    const d = (((a - b) % 360) + 360) % 360;
    return Math.min(d, 360 - d);
}

// ==========================================================================
// Hebelgesetz (Modul 2)
// ==========================================================================
const ERDBESCHLEUNIGUNG = 9.81;   // m/s²

// Gewichtskräfte F = m · g (m in kg → F in kN) und Drehmomente M = F · l [kNm]
function hebelMomente(m1, l1, m2, l2) {
    const F1 = m1 * ERDBESCHLEUNIGUNG / 1000, F2 = m2 * ERDBESCHLEUNIGUNG / 1000;
    return { F1, F2, M1: F1 * l1, M2: F2 * l2 };
}

// Hebelgesetz (Modul 2): Gleichgewicht, wenn m₁ · l₁ = m₂ · l₂ (g kürzt sich heraus).
// Verglichen wird relativ (nur Rechenungenauigkeit des Computers wird toleriert), nicht mit einer
// festen Schwelle in kNm – sonst gelten kleine Massen mit verschiedenen Hebelarmen fälschlich als
// ausgeglichen (5 kg · 0,5 m gegen 5 kg · 0,6 m).
// Rückgabe: 0 = Gleichgewicht, +1 = Seite 2 überwiegt (m₂ · l₂ größer), −1 = Seite 1 überwiegt.
function hebelVergleich(m1, l1, m2, l2) {
    const p1 = m1 * l1, p2 = m2 * l2;
    if (Math.abs(p2 - p1) <= 1e-9 * Math.max(Math.abs(p1), Math.abs(p2), 1e-12)) return 0;
    return p2 > p1 ? 1 : -1;
}

// Übungsaufgabe Modul 2: gegeben m₁, l₁, m₂ – gesucht l₂. Alle Werte liegen auf dem Raster der Regler
// (Massen 10 … 100 kg in 5-kg-Schritten, Hebelarme 0,5 … 5,0 m in 0,1-m-Schritten), auch die Lösung l₂.
// Dann steht die Wippe mit der richtigen Antwort exakt im Gleichgewicht. Gerechnet wird ganzzahlig
// in 5 kg und 0,1 m, damit keine Rundung entsteht. rnd: Zufallsfunktion wie Math.random.
function erzeugeHebelAufgabe(rnd = Math.random) {
    const ganz = (min, max) => min + Math.floor(rnd() * (max - min + 1));
    for (let versuch = 0; versuch < 1000; versuch++) {
        const a = ganz(2, 20), b = ganz(2, 20);   // m₁ = 5a, m₂ = 5b
        const i = ganz(5, 50);                    // l₁ = i / 10
        if (a === b || (a * i) % b !== 0) continue;
        const j = (a * i) / b;                    // l₂ = j / 10 aus a · i = b · j
        if (j < 5 || j > 50) continue;
        return { m1: 5 * a, l1: i / 10, m2: 5 * b, l2: j / 10 };
    }
    return { m1: 50, l1: 3, m2: 30, l2: 5 };
}

// ==========================================================================
// Querschnittswerte und Biegespannung (Modul 6) – Maße in cm
// ==========================================================================
// typ 'rechteck' { b, h }, 'kreis' { d }, 'iprofil' { b, h, s, t } (s = Stegdicke, t = Flanschdicke).
// Liefert I [cm⁴], e [cm] (Randabstand von der Schwerachse) und W = I / e [cm³].
function querschnittswerte(typ, m) {
    let I, e;
    if (typ === 'rechteck') {
        I = m.b * m.h ** 3 / 12; e = m.h / 2;
    } else if (typ === 'kreis') {
        I = Math.PI * m.d ** 4 / 64; e = m.d / 2;
    } else {
        const hi = m.h - 2 * m.t;   // lichte Höhe zwischen den Flanschen
        I = (m.b * m.h ** 3 - (m.b - m.s) * hi ** 3) / 12; e = m.h / 2;
    }
    return { I, e, W: e > 0 ? I / e : 0 };
}

// σ [N/mm²] = M / W mit M in kNm und W in cm³: 1 kNm = 10⁶ Nmm, 1 cm³ = 10³ mm³ → σ = 1000 · M / W
function biegespannung(M, W) {
    return W > 0 ? 1000 * M / W : 0;
}

// Nachweis σ ≤ Grenzwert (f_d bzw. σ_zul) mit den angezeigten, auf 2 Nachkommastellen gerundeten Werten,
// wie beim Rechnen von Hand: „14,77 N/mm² ≤ 14,77 N/mm²“ ist erfüllt. So passen Vergleich, Ausnutzungsgrad
// und Ergebnis immer zusammen. Ausnutzung in % aus den gerundeten Werten.
function spannungsnachweis(sigma, grenz) {
    const r2 = v => Math.sign(v) * Math.round(Math.abs(v) * 100 * (1 + 1e-12)) / 100;   // wie fmt(v, 2) in labor.js
    const sigmaR = r2(sigma);
    const grenzR = r2(grenz);
    return {
        sigma: sigmaR,
        grenz: grenzR,
        erfuellt: sigmaR <= grenzR,
        ausnutzung: grenzR > 0 ? sigmaR / grenzR * 100 : 0
    };
}

// Übungsmoment für Modul 6 [kNm, auf 0,5 kNm gerundet]: Ausnutzung zufällig zwischen etwa 40 % und 160 %,
// der Nachweis ist also mal erfüllt, mal nicht. Aufgaben mit 97 … 103 % Ausnutzung werden verworfen: Dort
// könnte schon die erlaubte Rundungstoleranz (2 %) bei σ oder f_d das Ergebnis des Nachweises umdrehen.
// rnd: Zufallsfunktion wie Math.random (für Tests austauschbar).
function uebungsmomentSpannung(W, grenz, rnd) {
    const zufall = rnd || Math.random;
    let M = 0.5;
    for (let versuch = 0; versuch < 100; versuch++) {
        M = Math.max(0.5, Math.round((0.4 + zufall() * 1.2) * grenz * W / 1000 * 2) / 2);
        const eta = spannungsnachweis(biegespannung(M, W), grenz).ausnutzung;
        if (eta < 97 || eta > 103) return M;
    }
    return M;
}

// Bemessung nach Eurocode (Modul 6, Standard wie in der Abschlussprüfung): σ_Ed = M_Ed / W ≤ f_d
//   Holz:  f_m,d = k_mod · f_m,k / γ_M   (DIN EN 1995-1-1, Gl. 2.17)
//   Stahl: f_y,d = f_y,k / γ_M0          (DIN EN 1993-1-1, 6.2.1(5), elastischer Nachweis mit W_el)
// Kennwerte (bitte im Tabellenbuch gegenprüfen, siehe ROADMAP Befund 11):
//   C24:   f_m,k = 24 N/mm²   (DIN EN 338, Tabelle 1)
//   GL24h: f_m,g,k = 24 N/mm² (DIN EN 14080, Tabelle 5)
//   γ_M = 1,3 für Vollholz und Brettschichtholz (DIN EN 1995-1-1/NA, Tabelle NA.2)
//   S235: f_y = 235 N/mm², S355: f_y = 355 N/mm² für t ≤ 40 mm (DIN EN 1993-1-1, Tabelle 3.1)
//   γ_M0 = 1,0 (DIN EN 1993-1-1/NA)
// Nicht berücksichtigt: Höhenbeiwert k_h (liegt auf der sicheren Seite), Kippen, Schub, Durchbiegung.
const WERKSTOFFE_EC = [
    { id: 'c24', name: 'Nadelholz C24', art: 'holz', fk: 24, gammaM: 1.3 },
    { id: 'gl24h', name: 'Brettschichtholz GL24h', art: 'holz', fk: 24, gammaM: 1.3 },
    { id: 's235', name: 'Baustahl S235', art: 'stahl', fk: 235, gammaM: 1.0 },
    { id: 's355', name: 'Baustahl S355', art: 'stahl', fk: 355, gammaM: 1.0 }
];

// Modifikationsbeiwert k_mod für Vollholz und Brettschichtholz, Nutzungsklasse 1 und 2 (DIN EN 1995-1-1, Tabelle 3.1).
// Klasse der Lasteinwirkungsdauer (KLED) nach DIN EN 1995-1-1/NA. Wirken mehrere Lasten zusammen (z. B. g + q),
// gilt k_mod der Last mit der kürzesten Dauer (DIN EN 1995-1-1, 3.1.3(2)).
const KMOD = [
    { id: 'staendig', name: 'ständig (nur Eigengewicht)', kmod: 0.6 },
    { id: 'lang', name: 'lang (z. B. Lagerflächen)', kmod: 0.7 },
    { id: 'mittel', name: 'mittel (z. B. Nutzlast in Wohn-, Büro- und Schulräumen)', kmod: 0.8 },
    { id: 'kurz', name: 'kurz (z. B. Schnee bis 1000 m ü. NN)', kmod: 0.9 },
    { id: 'sehrkurz', name: 'sehr kurz', kmod: 1.1 }
];

// Bemessungswert der Festigkeit f_d [N/mm²]; kmod nur für Holz
function bemessungsfestigkeit(werkstoff, kmod) {
    return werkstoff.art === 'holz' ? kmod * werkstoff.fk / werkstoff.gammaM : werkstoff.fk / werkstoff.gammaM;
}

function berechneTraeger(system) {
    const L = system.L;
    const pointLoads = system.pointLoads || [];
    // Streckenlasten ohne Länge (Ende ≤ Anfang) tragen nichts bei
    const udls = (system.udls || []).filter(u => u.end > u.start);

    // Auflagerkräfte aus Momentengleichgewicht: ΣM um B = 0 liefert A, ΣM um A = 0 liefert B
    let sumMB = 0, sumMA = 0, totalLoad = 0;
    pointLoads.forEach(p => {
        sumMB += p.F * (L - p.x);
        sumMA += p.F * p.x;
        totalLoad += p.F;
    });
    udls.forEach(u => {
        const R = u.q * (u.end - u.start);   // Resultierende der Streckenlast
        const xs = (u.start + u.end) / 2;    // Lage der Resultierenden (Schwerpunkt)
        sumMB += R * (L - xs);
        sumMA += R * xs;
        totalLoad += R;
    });
    const A = L > 0 ? sumMB / L : 0;
    const B = L > 0 ? sumMA / L : 0;

    // Schnittgrößen an der Stelle x: Summe aller Kräfte links vom Schnitt
    const eps = 1e-9;
    function schnitt(x) {
        let Q = 0, M = 0;
        if (x > eps) { Q += A; M += A * x; }
        if (x > L + eps) { Q += B; M += B * (x - L); }
        pointLoads.forEach(p => {
            if (p.x < x) { Q -= p.F; M -= p.F * (x - p.x); }
        });
        udls.forEach(u => {
            if (x > u.start) {
                const len = Math.min(x, u.end) - u.start;   // belasteter Anteil links vom Schnitt
                Q -= u.q * len;
                M -= u.q * len * (x - u.start - len / 2);
            }
        });
        return { Q, M };
    }

    // Stellen, an denen Q springt oder M knickt (Auflager, Einzellasten, Ränder der Streckenlasten)
    const kritischeStellen = [0, L];
    pointLoads.forEach(p => kritischeStellen.push(p.x));
    udls.forEach(u => kritischeStellen.push(u.start, u.end));

    return { A, B, totalLoad, schnitt, kritischeStellen };
}

// Betragsgrößtes Moment und größte Querkraft im Bereich [xmin, xmax] (Rasterschritt step).
// Liefert { maxM, xMaxM, maxQ } mit Vorzeichen; xMaxM ist die Stelle x₀ von |M|max.
// Zusätzlich zum Raster wird direkt links und rechts jeder kritischen Stelle ausgewertet,
// weil |Q|max meist unmittelbar neben einem Auflager oder einer Einzellast liegt.
function extremwerte(traeger, xmin, xmax, step = 0.01) {
    let maxM = 0, xMaxM = xmin, maxQ = 0;
    const n = Math.max(1, Math.round((xmax - xmin) / step));
    const stellen = [];
    for (let i = 0; i <= n; i++) stellen.push(xmin + (i / n) * (xmax - xmin));   // ohne aufsummierte Rundungsfehler
    const d = 1e-7;
    traeger.kritischeStellen.forEach(x => stellen.push(x - d, x, x + d));
    for (const x of stellen) {
        if (x < xmin || x > xmax) continue;
        const s = traeger.schnitt(x);
        if (Math.abs(s.M) > Math.abs(maxM)) { maxM = s.M; xMaxM = x; }
        if (Math.abs(s.Q) > Math.abs(maxQ)) { maxQ = s.Q; }
    }
    return { maxM, xMaxM, maxQ };
}

// Auswertungsstellen für Q- und M-Diagramme im Bereich [xmin, xmax]: gleichmäßiges Raster plus je ein
// Punkt direkt links und rechts jeder Sprungstelle (Auflager, Einzellasten, Ränder der Streckenlasten).
// So wird ein Querkraftsprung senkrecht gezeichnet und nicht als schräge Linie zum nächsten Rasterpunkt.
function diagrammStellen(traeger, xmin, xmax, step = 0.05) {
    const n = Math.max(1, Math.round((xmax - xmin) / step));
    const d = 1e-6 * Math.max(1, xmax - xmin);
    const stellen = [];
    for (let i = 0; i <= n; i++) stellen.push(i === n ? xmax : xmin + (i / n) * (xmax - xmin));   // Endpunkt exakt
    traeger.kritischeStellen.forEach(x => stellen.push(x - d, x + d));
    return stellen
        .filter(x => x >= xmin && x <= xmax)
        .sort((a, b) => a - b)
        .filter((x, i, arr) => i === 0 || x - arr[i - 1] > d / 2);
}

// ==========================================================================
// Durchlaufträger (Zwei- und Dreifeldträger, allgemein n Felder) – Modul 7
// ==========================================================================
// system = { spans: [L1, L2, …], loads: [{ q, F, a }, …] } mit je einem Eintrag pro Feld:
//   q = Gleichlast über das ganze Feld [kN/m], F = Einzellast [kN] im Abstand a [m] vom linken Auflager des Feldes.
// Gelenkige Lagerung an allen Auflagern, Endauflager momentenfrei, konstante Biegesteifigkeit EI.
// Die Stützmomente folgen aus der Dreimomentengleichung (Clapeyron); danach wird jedes Feld wie ein
// Einfeldträger mit den Stützmomenten als Randmomenten behandelt.
// Liefert Auflagerpositionen X, Stützmomente, Auflagerkräfte, schnitt(x) und kritische Stellen
// (kompatibel mit extremwerte() und diagrammStellen()).
function berechneDurchlauftraeger(system) {
    const spans = system.spans;
    const n = spans.length;
    const loads = spans.map((_, j) => {
        const l = (system.loads && system.loads[j]) || {};
        const F = l.F || 0;
        const a = Math.min(Math.max(l.a === undefined ? spans[j] / 2 : l.a, 0), spans[j]);
        return { q: l.q || 0, F, a };
    });

    // Belastungsglieder der Dreimomentengleichung je Feld (links bzw. rechts)
    const glied = loads.map((l, j) => {
        const L = spans[j], a = l.a, b = L - l.a;
        const qTerm = l.q * L * L * L / 4;
        return {
            links: qTerm + (L > 0 ? l.F * a * b * (L + b) / L : 0),
            rechts: qTerm + (L > 0 ? l.F * a * b * (L + a) / L : 0)
        };
    });

    // Gleichungssystem für die inneren Stützmomente M_1 … M_(n-1) aufstellen und lösen (Gauß)
    const m = n - 1;
    const K = Array.from({ length: m }, () => new Array(m).fill(0));
    const r = new Array(m).fill(0);
    for (let i = 1; i <= m; i++) {
        const Ll = spans[i - 1], Lr = spans[i];
        K[i - 1][i - 1] = 2 * (Ll + Lr);
        if (i - 2 >= 0) K[i - 1][i - 2] = Ll;
        if (i < m) K[i - 1][i] = Lr;
        r[i - 1] = -(glied[i - 1].rechts + glied[i].links);
    }
    for (let c = 0; c < m; c++) {
        let p = c;
        for (let z = c + 1; z < m; z++) if (Math.abs(K[z][c]) > Math.abs(K[p][c])) p = z;
        [K[c], K[p]] = [K[p], K[c]];
        [r[c], r[p]] = [r[p], r[c]];
        for (let z = c + 1; z < m; z++) {
            const f = K[z][c] / K[c][c];
            for (let s = c; s < m; s++) K[z][s] -= f * K[c][s];
            r[z] -= f * r[c];
        }
    }
    const innen = new Array(m).fill(0);
    for (let c = m - 1; c >= 0; c--) {
        let sum = r[c];
        for (let s = c + 1; s < m; s++) sum -= K[c][s] * innen[s];
        innen[c] = sum / K[c][c];
    }
    const stuetzmomente = [0, ...innen, 0];

    // Auflagerpositionen
    const X = [0];
    spans.forEach(L => X.push(X[X.length - 1] + L));
    const gesamtLaenge = X[n];

    // Schnittgrößen im Feld j an der lokalen Stelle x (0 ≤ x ≤ L), Lasten bei x genau auf a zählen erst rechts davon
    function feldSchnitt(j, x) {
        const L = spans[j], l = loads[j];
        const RA0 = l.q * L / 2 + (L > 0 ? l.F * (L - l.a) / L : 0);   // Einfeldträger ohne Stützmomente
        let Q = RA0 - l.q * x;
        let M = RA0 * x - l.q * x * x / 2;
        if (x > l.a) { Q -= l.F; M -= l.F * (x - l.a); }
        const Ml = stuetzmomente[j], Mr = stuetzmomente[j + 1];
        return { Q: Q + (Mr - Ml) / L, M: M + Ml * (1 - x / L) + Mr * x / L };
    }

    // Auflagerkräfte aus dem Querkraftsprung an jedem Auflager.
    // feldSchnitt zählt eine Einzellast erst rechts von ihrer Stelle (x > a). Steht sie genau auf dem
    // rechten Auflager des Feldes (a = L), ist sie am Feldende deshalb noch nicht abgezogen und würde
    // verloren gehen – sie wird hier dem Auflager zugerechnet. (Bei a = 0 steckt sie schon in Q(0).)
    const auflager = X.map((_, i) => {
        const rechts = i < n ? feldSchnitt(i, 0).Q : 0;
        let links = 0;
        if (i > 0) {
            const l = loads[i - 1], L = spans[i - 1];
            links = feldSchnitt(i - 1, L).Q - (l.a >= L ? l.F : 0);
        }
        return rechts - links;
    });

    const eps = 1e-9;
    function schnitt(x) {
        if (x <= eps || x > gesamtLaenge + eps) return { Q: 0, M: 0 };
        let j = 0;
        while (j < n - 1 && x > X[j + 1] + eps) j++;
        return feldSchnitt(j, Math.min(x - X[j], spans[j]));
    }

    const kritischeStellen = X.slice();
    loads.forEach((l, j) => { if (l.F) kritischeStellen.push(X[j] + l.a); });
    const totalLoad = loads.reduce((s, l, j) => s + l.q * spans[j] + l.F, 0);

    return { spans, loads, X, L: gesamtLaenge, stuetzmomente, auflager, totalLoad, schnitt, kritischeStellen };
}

// Größtes positives Feldmoment je Feld: [{ M, x }] mit x als globaler Stelle (M = 0, wenn das Feld nur negative Momente hat)
function feldmomente(dlt) {
    return dlt.spans.map((L, j) => {
        const x0 = dlt.X[j];
        const stellen = [];
        const n = 2000;
        for (let i = 0; i <= n; i++) stellen.push(x0 + (i / n) * L);
        const l = dlt.loads[j];
        if (l.F) stellen.push(x0 + l.a);
        let best = { M: 0, x: x0 + L / 2 };
        stellen.forEach(x => {
            const M = dlt.schnitt(Math.min(Math.max(x, x0 + 1e-7), x0 + L)).M;
            if (M > best.M) best = { M, x };
        });
        return best;
    });
}

// Biegelinie w(x) eines Durchlaufträgers, nach unten positiv, für EI = 1 (also w · EI).
// Zweifache Integration von w'' = −M/EI; die Randbedingungen w(0) = w(L) = 0 werden über eine
// lineare Korrektur erfüllt. Weil die Stützmomente aus der Verträglichkeit stammen, ist w auch an
// allen Zwischenauflagern null. Rückgabe: { xs, ws, M, max } mit max = größter Betrag von w.
function biegelinie(dlt, n = 300) {
    const dx = dlt.L / n;
    const xs = [], M = [];
    for (let i = 0; i <= n; i++) {
        xs.push(i * dx);
        M.push(dlt.schnitt(Math.min(Math.max(i * dx, 1e-7), dlt.L)).M);
    }
    const w = [0];
    let phi = 0;
    for (let i = 1; i <= n; i++) {
        const phiNeu = phi - (M[i - 1] + M[i]) / 2 * dx;
        w.push(w[i - 1] + (phi + phiNeu) / 2 * dx);
        phi = phiNeu;
    }
    const wEnde = w[n];
    const ws = w.map((v, i) => v - wEnde * xs[i] / dlt.L);
    return { xs, ws, M, max: Math.max(1e-12, ...ws.map(Math.abs)) };
}

// Momentennullpunkte: Stellen, an denen M innerhalb des Trägers das Vorzeichen wechselt
function momentenNullpunkte(dlt, n = 2000) {
    const punkte = [];
    let alt = null;
    for (let i = 1; i < n; i++) {
        const x = (i / n) * dlt.L;
        const M = dlt.schnitt(x).M;
        if (Math.abs(M) < 1e-9) continue;          // genau auf dem Nullpunkt: mit dem nächsten Wert vergleichen
        if (alt && Math.sign(M) !== Math.sign(alt.M)) {
            punkte.push(alt.x + (x - alt.x) * Math.abs(alt.M) / (Math.abs(alt.M) + Math.abs(M)));
        }
        alt = { x, M };
    }
    return punkte;
}

// ==========================================================================
// Lastannahme für Decken – Modul 3
// Richtwerte nach DIN EN 1991-1-1 (Anhang A, Tabelle 6.1DE) mit Nationalem Anhang bzw. Bautabellen.
// Fertigparkett 6,0, XPS 0,40, Kalkgipsputz 18, Kunststoffboden 15 kN/m³ und Siebdruckplatte 0,163 kN/m²
// wie in der Abschlussprüfung FOS Bautechnik 2026 (Hessen).
// Alle Wichten lassen sich im Modul ändern, damit mit der Tabelle aus dem Unterricht gerechnet werden kann.
// ==========================================================================
const LAST_BAUSTOFFE = [
    { id: 'stahlbeton', name: 'Stahlbeton', gamma: 25.0, gruppe: 'Tragende Bauteile' },
    { id: 'nadelholz', name: 'Nadelholz C24 (Balken, Dielung)', gamma: 4.2, gruppe: 'Tragende Bauteile' },
    { id: 'bsh', name: 'Brettschichtholz GL24h', gamma: 3.7, gruppe: 'Tragende Bauteile' },
    { id: 'zementestrich', name: 'Zementestrich', gamma: 22.0, gruppe: 'Estrich und Beläge' },
    { id: 'calciumsulfatestrich', name: 'Calciumsulfatestrich', gamma: 22.0, gruppe: 'Estrich und Beläge' },
    { id: 'gussasphalt', name: 'Gussasphaltestrich', gamma: 23.0, gruppe: 'Estrich und Beläge' },
    { id: 'fliesen', name: 'Keramische Fliesen', gamma: 22.0, gruppe: 'Estrich und Beläge' },
    { id: 'parkett', name: 'Fertigparkett', gamma: 6.0, gruppe: 'Estrich und Beläge' },
    { id: 'kunststoffboden', name: 'Kunststoffboden (Bodenbelag)', gamma: 15.0, gruppe: 'Estrich und Beläge' },
    { id: 'siebdruckplatte', name: 'Siebdruckplatte 2,4 cm (Birke, Kunstharz)', flaeche: 0.163, dicke: 2.4, gruppe: 'Estrich und Beläge' },
    { id: 'osb', name: 'OSB- bzw. Spanplatte', gamma: 7.0, gruppe: 'Estrich und Beläge' },
    { id: 'mineralwolle', name: 'Mineralwolle (Tritt- und Wärmedämmung)', gamma: 1.0, gruppe: 'Dämmung und Schüttung' },
    { id: 'eps', name: 'Polystyrol-Hartschaum (EPS)', gamma: 0.3, gruppe: 'Dämmung und Schüttung' },
    { id: 'xps', name: 'Polystyrol-Extruderschaum (XPS)', gamma: 0.4, gruppe: 'Dämmung und Schüttung' },
    { id: 'holzfaser', name: 'Holzfaser-Dämmplatte', gamma: 2.0, gruppe: 'Dämmung und Schüttung' },
    { id: 'sandkies', name: 'Sand, Kies (Schüttung, trocken)', gamma: 16.0, gruppe: 'Dämmung und Schüttung' },
    { id: 'kalkzementputz', name: 'Kalkzementputz', gamma: 20.0, gruppe: 'Putz und Bekleidung' },
    { id: 'kalkgipsputz', name: 'Kalkgipsputz', gamma: 18.0, gruppe: 'Putz und Bekleidung' },
    { id: 'gipskarton', name: 'Gipskartonplatte', gamma: 9.0, gruppe: 'Putz und Bekleidung' },
    // Gründach und Flachdach: Substrat und Drainage wassergesättigt (für die Statik maßgebend, FLL-Dachbegrünungsrichtlinien).
    // Dünne Lagen und Bewuchs als Flächenlast g in kN/m²; dicke = übliche Dicke in cm, nur für die Zeichnung.
    { id: 'vegetation-extensiv', name: 'Vegetation extensiv (Moos, Sedum, Kräuter)', flaeche: 0.10, dicke: 3, gruppe: 'Gründach und Flachdach' },
    { id: 'vegetation-rasen', name: 'Vegetation Rasen', flaeche: 0.05, dicke: 3, gruppe: 'Gründach und Flachdach' },
    { id: 'vegetation-straeucher', name: 'Vegetation Stauden und Sträucher bis 1,5 m', flaeche: 0.20, dicke: 5, gruppe: 'Gründach und Flachdach' },
    { id: 'substrat-extensiv', name: 'Extensivsubstrat (wassergesättigt)', gamma: 14.0, gruppe: 'Gründach und Flachdach' },
    { id: 'substrat-intensiv', name: 'Intensivsubstrat (wassergesättigt)', gamma: 16.0, gruppe: 'Gründach und Flachdach' },
    { id: 'filtervlies', name: 'Filtervlies', flaeche: 0.01, dicke: 0.3, gruppe: 'Gründach und Flachdach' },
    { id: 'drainage-kies', name: 'Drainageschicht Kies (wassergesättigt)', gamma: 18.0, gruppe: 'Gründach und Flachdach' },
    { id: 'drainage-blaehschiefer', name: 'Drainageschicht Blähschiefer (wassergesättigt)', gamma: 10.0, gruppe: 'Gründach und Flachdach' },
    { id: 'drainage-element', name: 'Drainageelement Kunststoff (gefüllt)', flaeche: 0.10, dicke: 2.5, gruppe: 'Gründach und Flachdach' },
    { id: 'schutzvlies', name: 'Schutz- und Speichervlies (wassergesättigt)', flaeche: 0.05, dicke: 0.5, gruppe: 'Gründach und Flachdach' },
    { id: 'abdichtung-bitumen', name: 'Abdichtung Bitumen (2-lagig, wurzelfest)', flaeche: 0.10, dicke: 1, gruppe: 'Gründach und Flachdach' },
    { id: 'dampfsperre', name: 'Dampfsperre', flaeche: 0.05, dicke: 0.5, gruppe: 'Gründach und Flachdach' },
    { id: 'eigen', name: 'Eigener Baustoff', gamma: 10.0, gruppe: 'Sonstiges' }
];

// Lotrechte Nutzlasten q_k in kN/m² (DIN EN 1991-1-1/NA, Tabelle 6.1DE, Auszug)
const NUTZLASTEN = [
    { kat: 'A1', name: 'Spitzböden (nicht für Wohnzwecke)', qk: 1.0 },
    { kat: 'A2', name: 'Wohn- und Aufenthaltsräume mit ausreichender Querverteilung', qk: 1.5 },
    { kat: 'A3', name: 'Wohn- und Aufenthaltsräume ohne ausreichende Querverteilung', qk: 2.0 },
    { kat: 'B1', name: 'Büroflächen, Flure in Bürogebäuden, Arztpraxen', qk: 2.0 },
    { kat: 'B2', name: 'Flure und Küchen in Krankenhäusern, Hotels, Altenheimen', qk: 3.0 },
    { kat: 'C1', name: 'Flächen mit Tischen (Klassenräume, Cafés, Restaurants)', qk: 3.0 },
    { kat: 'C2', name: 'Flächen mit fester Bestuhlung (Kirchen, Theater, Hörsäle)', qk: 4.0 },
    { kat: 'C3', name: 'Frei begehbare Flächen (Museen, Ausstellungen, Eingänge)', qk: 5.0 },
    { kat: 'D1', name: 'Verkaufsräume bis 50 m² in Wohn- und Bürogebäuden', qk: 2.0 },
    { kat: 'D2', name: 'Flächen in Einzelhandelsgeschäften und Warenhäusern', qk: 5.0 },
    { kat: 'T1', name: 'Treppen und Podeste in Wohngebäuden', qk: 3.0 },
    { kat: 'Z', name: 'Balkone, Dachterrassen, Laubengänge', qk: 4.0 },
    // Dächer (DIN EN 1991-1-1/NA, Tabelle 6.10DE): nicht begehbar, nur Wartung – keine Flächenlast, Einzellast Q_k = 1 kN,
    // nicht gleichzeitig mit Schnee. Ein Dachgarten, den man betritt, zählt als Dachterrasse (Kategorie Z).
    { kat: 'H', name: 'Nicht begehbare Dächer (nur Wartung)', qk: 0.0, dach: true }
];

// Zuschlag für leichte, unbelastete Trennwände (DIN EN 1991-1-1/NA, 6.3.1.2(8)); zählt zur Nutzlast
const TRENNWANDZUSCHLAEGE = [
    { id: 'keiner', name: 'kein Zuschlag (keine leichten Trennwände)', wert: 0 },
    { id: 'bis3', name: 'Trennwände bis 3 kN/m Wandlänge', wert: 0.8 },
    { id: 'bis5', name: 'Trennwände bis 5 kN/m Wandlänge', wert: 1.2 }
];

const TEILSICHERHEIT = { G: 1.35, Q: 1.5 };

// Deckenlast aus dem Schichtaufbau.
//   schichten: [{ name, d (Dicke in m), gamma (kN/m³), lage }]  – oder { name, g } mit fester Flächenlast in kN/m²
//   balken (nur Balkendecke): { b, h (m), gamma (kN/m³), e (Balkenabstand in m) }; bei Stahlträgern statt
//   b · h · γ das Eigengewicht g in kN/m aus der Profiltabelle (z. B. IPE 160: 0,158 kN/m)
//   nutzlast, trennwand: in kN/m²;  breite: Einzugsbreite in m (ohne Balken: 1-m-Deckenstreifen)
// Rückgabe: charakteristische Flächenlasten g_k, q_k in kN/m² und Streckenlasten in kN/m sowie die
// Bemessungswerte nach DIN EN 1990: g_d = 1,35 · g_k, q_d = 1,5 · q_k und E_d = g_d + q_d.
//   Holzbalkendecke: Schichten mit lage: 'zwischen' (z. B. Dämmung oder Schüttung im Gefach) liegen nur
//   zwischen den Balken. Ihr Gewicht wird deshalb mit dem Gefachanteil (e − b) / e abgemindert.
function berechneDeckenlast({ schichten = [], balken = null, nutzlast = 0, trennwand = 0, breite } = {}) {
    const gefachanteil = balken ? (balken.e - balken.b) / balken.e : 1;
    const liste = schichten.map(s => {
        const faktor = balken && s.lage === 'zwischen' ? gefachanteil : 1;
        const gVoll = s.g !== undefined ? s.g : s.d * s.gamma;
        return { ...s, faktor, g: gVoll * faktor };
    });
    const gSchichten = liste.reduce((summe, s) => summe + s.g, 0);
    const gBalkenStrecke = !balken ? 0
        : (balken.g !== undefined && balken.g !== null ? balken.g : balken.b * balken.h * balken.gamma);   // kN/m je Balken
    const einzugsbreite = balken ? balken.e : (breite || 1);
    const gBalkenFlaeche = balken ? gBalkenStrecke / balken.e : 0;                    // kN/m², über e verteilt
    const gk = gSchichten + gBalkenFlaeche;
    const qk = nutzlast + trennwand;
    const gStrecke = gSchichten * einzugsbreite + gBalkenStrecke;                       // = gk · e
    const qStrecke = qk * einzugsbreite;
    return {
        schichten: liste, gefachanteil, gSchichten, gBalkenStrecke, gBalkenFlaeche, gk, qk,
        einzugsbreite, gStrecke, qStrecke, gesamtStrecke: gStrecke + qStrecke,
        gdFlaeche: TEILSICHERHEIT.G * gk, qdFlaeche: TEILSICHERHEIT.Q * qk,
        EdFlaeche: TEILSICHERHEIT.G * gk + TEILSICHERHEIT.Q * qk,
        gdStrecke: TEILSICHERHEIT.G * gStrecke, qdStrecke: TEILSICHERHEIT.Q * qStrecke,
        EdStrecke: TEILSICHERHEIT.G * gStrecke + TEILSICHERHEIT.Q * qStrecke
    };
}

// ==========================================================================
// Übungsmodus Schnittgrößen (Modul 4) – Aufgaben im Stil der Abschlussprüfung
// ==========================================================================

// Größtes Feldmoment an der Stelle, an der die Querkraft V im Feld (0 < x < L) von + nach − wechselt.
// V ist zwischen den kritischen Stellen linear (Streckenlast) und springt an Einzellasten.
// Rückgabe { x0, M } oder null, wenn V im Feld keinen solchen Nulldurchgang hat.
function feldmomentBeiVNull(traeger, L) {
    const d = 1e-7;
    const stellen = [...new Set([0, L, ...traeger.kritischeStellen.filter(x => x > 0 && x < L)])].sort((a, b) => a - b);
    const V = x => traeger.schnitt(x).Q;
    let best = null;
    const nimm = x0 => {
        const M = traeger.schnitt(x0).M;
        if (!best || M > best.M) best = { x0, M };
    };
    for (let i = 0; i < stellen.length - 1; i++) {
        const a = stellen[i], b = stellen[i + 1];
        const va = V(a + d), vb = V(b - d);
        // Nulldurchgang im Abschnitt: V ist dort linear, die Gerade durch (a + d, va) und (b − d, vb)
        // liefert x₀ exakt (ohne den Versatz d wäre x₀ um etwa 10⁻⁷ m verschoben)
        if (va > 1e-9 && vb < -1e-9) nimm(a + d + va / (va - vb) * (b - a - 2 * d));
        if (i > 0 && V(a - d) > 1e-9 && va <= 1e-9) nimm(a);                          // Sprung über null an einer Einzellast
    }
    return best;
}

// Momente für die Ergebnisanzeige in Modul 4 (Einfeldträger mit optionalen Kragarmen):
//   feld:   Feldmoment an der Stelle x₀, an der V im Feld von + nach − wechselt (mit Vorzeichen), sonst null
//   MA, MB: Stützmomente über den Auflagern (nur ≠ 0, wenn ein Kragarm belastet ist; negativ = Zug oben)
//   maxAbs: betragsgrößtes Moment { M, x } über die ganze Trägerlänge (maßgebend für den Spannungsnachweis)
function momenteEinfeldtraeger(traeger, L, xmin, xmax) {
    const { maxM, xMaxM } = extremwerte(traeger, xmin, xmax, 0.01);
    const runde = M => (Math.abs(M) < 1e-9 ? 0 : M);
    return {
        feld: feldmomentBeiVNull(traeger, L),
        MA: runde(traeger.schnitt(0).M),
        MB: runde(traeger.schnitt(L).M),
        maxAbs: { M: maxM, x: xMaxM }
    };
}

// Rechenweg mit Zahlen für den Einfeldträger mit Kragarmen (Modul 4, freies Rechnen) – so, wie man ihn
// von Hand aufschreibt. system wie bei berechneTraeger: { L, pointLoads: [{ F, x }], udls: [{ q, start, end }] }
// mit den senkrechten Lastanteilen (nach unten positiv). Rückgabe:
//   lasten:  Resultierende { art: 'F' | 'q', index, R, xs, q?, l? } (index = Stelle in pointLoads bzw. udls)
//   A, B, summe: Auflagerkräfte aus ΣM um B (A · L = Σ R · (L − xs)) und ΣM um A (B · L = Σ R · xs), Lastsumme
//   feld:    null (V wechselt im Feld nicht von + nach −) oder { x0, M, art, … }:
//            art 'strecke': V(x) = Vs − qAbschnitt · (x − s) = 0 im Abschnitt s … e, vTerme = Anteile von V(s)
//            art 'sprung':  V springt an einer Einzellast bei x0 von Vlinks (> 0) auf Vrechts (≤ 0)
//            mTerme: Momentenanteile aller Kräfte links von x0 { art, index, R, arm, l?, beitrag }, M = Σ beitrag
//   MA, MB:  Stützmomente aus den Lasten auf dem linken bzw. rechten Kragarm { M, terme } (beitrag = −R · arm)
// Terme: art 'A' = Auflagerkraft A, 'F' = Einzellast, 'q' = (Teil einer) Streckenlast mit Länge l.
function rechenwegEinfeldtraeger(system) {
    const L = system.L;
    const pointLoads = system.pointLoads || [];
    const udls = (system.udls || [])
        .map((u, index) => Object.assign({}, u, { index }))
        .filter(u => u.end > u.start);
    const traeger = berechneTraeger({ L, pointLoads, udls });
    const A = traeger.A, B = traeger.B;
    const eps = 1e-9, d = 1e-7;

    const lasten = [];
    pointLoads.forEach((p, index) => lasten.push({ art: 'F', index, R: p.F, xs: p.x }));
    udls.forEach(u => {
        const l = u.end - u.start;
        lasten.push({ art: 'q', index: u.index, q: u.q, l, R: u.q * l, xs: (u.start + u.end) / 2 });
    });
    const summe = lasten.reduce((sum, last) => sum + last.R, 0);

    // Teil einer Streckenlast im Bereich von … bis (Länge l und Schwerpunkt xs), sonst null
    function teil(u, von, bis) {
        const a = Math.max(u.start, von), b = Math.min(u.end, bis);
        return b - a > eps ? { l: b - a, xs: (a + b) / 2 } : null;
    }

    // Momentenanteile aller Kräfte links von x (A nur im Feld rechts von A): M(x) = Σ beitrag
    function momentTerme(x) {
        const terme = [];
        if (x > eps) terme.push({ art: 'A', R: A, arm: x, beitrag: A * x });
        pointLoads.forEach((p, index) => {
            if (p.x < x - eps) terme.push({ art: 'F', index, R: p.F, arm: x - p.x, beitrag: -p.F * (x - p.x) });
        });
        udls.forEach(u => {
            const t = teil(u, -Infinity, x);
            if (t) terme.push({ art: 'q', index: u.index, q: u.q, l: t.l, R: u.q * t.l, arm: x - t.xs, beitrag: -u.q * t.l * (x - t.xs) });
        });
        return terme;
    }

    let feld = null;
    const fv = feldmomentBeiVNull(traeger, L);
    if (fv) {
        const V = x => traeger.schnitt(x).Q;
        const x0 = fv.x0;
        const Vlinks = V(x0 - d), Vrechts = V(x0 + d);
        const istStelle = traeger.kritischeStellen.some(x => Math.abs(x - x0) < 1e-6);
        feld = { x0, M: fv.M, mTerme: momentTerme(x0) };
        if (istStelle && Vlinks > eps && Vrechts <= eps && Vlinks - Vrechts > 1e-6) {
            Object.assign(feld, { art: 'sprung', Vlinks, Vrechts });
            // V = 0 auf einem ganzen Abschnitt (z. B. zwei gleich große Einzellasten): M ist dort konstant
            if (Math.abs(Vrechts) < 1e-6) {
                const weiter = traeger.kritischeStellen.filter(x => x > x0 + 1e-6 && x <= L).sort((a, b) => a - b)
                    .find(x => V(x + d) < -eps || x >= L);
                if (weiter !== undefined) feld.nullBis = weiter;
            }
        } else {
            // Abschnitt zwischen den kritischen Stellen, in dem V linear durch null geht
            const stellen = [...new Set([0, L, ...traeger.kritischeStellen.filter(x => x > 0 && x < L)])].sort((a, b) => a - b);
            let s = 0, e = L;
            stellen.forEach(x => {
                if (x <= x0 + eps && x > s) s = x;
                if (x > x0 + eps && x < e) e = x;
            });
            const mitte = (s + e) / 2;
            const qAbschnitt = udls.filter(u => u.start < mitte && u.end > mitte).reduce((sum, u) => sum + u.q, 0);
            // V rechts von s: A minus alle Lasten links von s (Einzellasten bei s eingeschlossen)
            const vTerme = [{ art: 'A', wert: A }];
            pointLoads.forEach((p, index) => { if (p.x <= s + eps) vTerme.push({ art: 'F', index, wert: p.F }); });
            udls.forEach(u => {
                const t = teil(u, -Infinity, s);
                if (t) vTerme.push({ art: 'q', index: u.index, q: u.q, l: t.l, wert: u.q * t.l });
            });
            // Mit den exakten Anteilen: V(s) = A − Σ Lasten links, x₀ = s + V(s) / q (ohne Rundungsrest)
            const Vs = vTerme.reduce((sum, t) => sum + (t.art === 'A' ? t.wert : -t.wert), 0);
            if (qAbschnitt > eps) {
                feld.x0 = s + Vs / qAbschnitt;
                feld.M = traeger.schnitt(feld.x0).M;
                feld.mTerme = momentTerme(feld.x0);
            }
            Object.assign(feld, { art: 'strecke', s, e, Vs, qAbschnitt, vTerme });
        }
    }

    // Stützmomente aus den Lasten auf den Kragarmen (Hebelarm vom Auflager aus gemessen)
    function stuetzmoment(innen, aussen, rechts) {
        const terme = [];
        pointLoads.forEach((p, index) => {
            const arm = rechts ? p.x - innen : innen - p.x;
            if (arm > eps) terme.push({ art: 'F', index, R: p.F, arm, beitrag: -p.F * arm });
        });
        udls.forEach(u => {
            const t = rechts ? teil(u, innen, aussen) : teil(u, aussen, innen);
            if (t) {
                const arm = rechts ? t.xs - innen : innen - t.xs;
                terme.push({ art: 'q', index: u.index, q: u.q, l: t.l, R: u.q * t.l, arm, beitrag: -u.q * t.l * arm });
            }
        });
        return { M: terme.reduce((sum, t) => sum + t.beitrag, 0), terme };
    }

    return {
        lasten, A, B, summe, feld,
        MA: stuetzmoment(0, -Infinity, false),
        MB: stuetzmoment(L, Infinity, true)
    };
}

// Eingabe prüfen: richtig, wenn höchstens 2 % (mindestens absTol) vom richtigen Wert entfernt
function pruefeWert(eingabe, soll, relTol = 0.02, absTol = 0.05) {
    const v = typeof eingabe === 'string' ? Number(eingabe.replace(',', '.')) : eingabe;
    if (typeof v !== 'number' || !Number.isFinite(v)) return false;
    return Math.abs(v - soll) <= Math.max(relTol * Math.abs(soll), absTol);
}

// Zufällige Übungsaufgabe. Lasten sind Bemessungswerte E_d (Streckenlast) bzw. F_d (Einzellast).
// rnd: Zufallsfunktion wie Math.random (für Tests austauschbar).
// Arten: 'gleichlast', 'gleichlast-einzellast', 'kragarm' (Kragarm links oder rechts, Gleichlast über alles),
//        'zwei-einzellasten'. Es werden nur Aufgaben erzeugt, bei denen V im Feld eindeutig durch null geht
//        (bei zwei Einzellasten ist V zwischen den Lasten mindestens 0,5 kN von null entfernt).
const TRAEGER_AUFGABENARTEN = ['gleichlast', 'gleichlast-einzellast', 'kragarm', 'zwei-einzellasten'];
function erzeugeTraegerAufgabe(rnd = Math.random, art) {
    const stufe = (min, max, schritt) => Math.round((min + rnd() * (max - min)) / schritt) * schritt;
    const r2 = x => Math.round(x * 100) / 100;
    for (let versuch = 0; versuch < 50; versuch++) {
        const typ = art || TRAEGER_AUFGABENARTEN[Math.floor(rnd() * TRAEGER_AUFGABENARTEN.length)];
        const L = r2(stufe(3, 8, 0.25));
        let L_kl = 0, L_kr = 0;
        const udls = [], pointLoads = [];
        const Ed = () => r2(stufe(5, 16, 0.05));
        const Fd = () => r2(stufe(10, 40, 0.5));
        const lage = () => r2(stufe(0.2 * L, 0.8 * L, 0.25));
        if (typ === 'gleichlast') {
            udls.push({ q: Ed(), start: 0, end: L });
        } else if (typ === 'gleichlast-einzellast') {
            udls.push({ q: Ed(), start: 0, end: L });
            pointLoads.push({ F: Fd(), x: lage() });
        } else if (typ === 'kragarm') {
            const k = r2(stufe(1, Math.min(2.5, 0.4 * L), 0.25));
            if (rnd() < 0.5) L_kl = k; else L_kr = k;
            udls.push({ q: Ed(), start: -L_kl, end: L + L_kr });
        } else {
            const x1 = r2(stufe(0.15 * L, 0.45 * L, 0.25)), x2 = r2(stufe(0.55 * L, 0.85 * L, 0.25));
            if (x2 - x1 < 0.25) continue;
            pointLoads.push({ F: Fd(), x: x1 }, { F: Fd(), x: x2 });
        }
        const traeger = berechneTraeger({ L, pointLoads, udls });
        const feld = feldmomentBeiVNull(traeger, L);
        if (!feld || feld.M <= 0 || traeger.A <= 0 || traeger.B <= 0) continue;
        // Zwei Einzellasten: Ist V zwischen den Lasten (fast) null, wäre x₀ nicht eindeutig – verwerfen
        if (typ === 'zwei-einzellasten' && Math.abs(traeger.A - pointLoads[0].F) < 0.5) continue;
        return { typ, L, L_kl, L_kr, udls, pointLoads, traeger, A: traeger.A, B: traeger.B, x0: feld.x0, MF: feld.M };
    }
    throw new Error('Keine passende Aufgabe gefunden.');
}

// ==========================================================================
// Prüfungsaufgaben (Modul 8): zufällige Aufgaben im Stil der Abschlussprüfung, wiederholbar über einen Code
// ==========================================================================

// Zufallszahlen aus einem Startwert (mulberry32): gleicher Startwert → gleiche Folge, also gleiche Aufgabe.
// Liefert eine Funktion wie Math.random (Werte 0 ≤ z < 1).
function zufallsgenerator(seed) {
    let a = seed >>> 0;
    return function () {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// Was geübt wird, aus welcher Decke die Last kommt und wie die wirksame Stützweite bestimmt wird
// Neue Teile nur hinten anhängen (die Reihenfolge steckt im Aufgabencode). 'grundriss' seit Labor 4.2:
// damit lesen ältere Codes (Labor 4.0/4.1) eine andere Aufgabe.
const PRUEFUNG_TEILE = ['komplett', 'lastannahme', 'leff', 'auflager', 'schnittgroessen', 'verlauf', 'grundriss'];
const PRUEFUNG_DECKEN = ['zufall', 'holz', 'beton'];
const PRUEFUNG_REGELN = ['auflager', 'faktor'];

// Aufgabencode: 5 Zeichen für Einstellungen und Startwert, 1 Prüfzeichen, angezeigt als „ABC-DEF“.
// Nur Zeichen, die sich nicht verwechseln lassen (ohne 0, 1, I, O). Ein Tippfehler in einem Zeichen
// fällt immer auf (ungerade Gewichte im Prüfzeichen).
const CODE_ZEICHEN = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const CODE_EINSTELLUNGEN = PRUEFUNG_TEILE.length * PRUEFUNG_DECKEN.length * PRUEFUNG_REGELN.length;   // 42
const CODE_STARTWERTE = Math.floor(Math.pow(32, 5) / CODE_EINSTELLUNGEN);                            // 798 915

function codePruefzeichen(werte) {
    return werte.reduce((summe, w, i) => summe + (2 * i + 1) * w, 0) % 32;
}

function aufgabencode({ teil, deckenart, regel, seed }) {
    const e = PRUEFUNG_TEILE.indexOf(teil) + PRUEFUNG_TEILE.length *
        (PRUEFUNG_DECKEN.indexOf(deckenart) + PRUEFUNG_DECKEN.length * PRUEFUNG_REGELN.indexOf(regel));
    let n = seed * CODE_EINSTELLUNGEN + e;
    const werte = [];
    for (let i = 0; i < 5; i++) { werte.unshift(n % 32); n = Math.floor(n / 32); }
    werte.push(codePruefzeichen(werte));
    const text = werte.map(w => CODE_ZEICHEN[w]).join('');
    return text.slice(0, 3) + '-' + text.slice(3);
}

// Liest einen eingetippten Code (Groß-/Kleinschreibung, Leerzeichen und Bindestriche egal).
// Rückgabe { teil, deckenart, regel, seed } oder null bei ungültigem Code.
function leseAufgabencode(eingabe) {
    const text = String(eingabe || '').toUpperCase().replace(/[\s\-–]/g, '');
    if (text.length !== 6) return null;
    const werte = text.split('').map(z => CODE_ZEICHEN.indexOf(z));
    if (werte.some(w => w < 0)) return null;
    if (codePruefzeichen(werte.slice(0, 5)) !== werte[5]) return null;
    const n = werte.slice(0, 5).reduce((summe, w) => summe * 32 + w, 0);
    const seed = Math.floor(n / CODE_EINSTELLUNGEN);
    let e = n % CODE_EINSTELLUNGEN;
    if (seed >= CODE_STARTWERTE) return null;
    const teil = PRUEFUNG_TEILE[e % PRUEFUNG_TEILE.length]; e = Math.floor(e / PRUEFUNG_TEILE.length);
    const deckenart = PRUEFUNG_DECKEN[e % PRUEFUNG_DECKEN.length]; e = Math.floor(e / PRUEFUNG_DECKEN.length);
    return { teil, deckenart, regel: PRUEFUNG_REGELN[e], seed };
}

// Wirksame Stützweite l_eff [m] aus der lichten Weite l_n und den Auflagertiefen t₁, t₂ [m]:
//   regel 'auflager': l_eff = l_n + a₁ + a₂ mit a = t / 2 (wie im Unterricht; nach DIN EN 1992-1-1, 5.3.2.2,
//                     gilt a = min(h / 2; t / 2) – die Aufgaben „Nur wirksame Stützweite“ haben deshalb immer t ≤ h.
//                     Aus Grundriss und Schnitt gilt t = Wanddicke, auch bei t > h: Absprache vom 12.12.2026)
//   regel 'faktor':   l_eff = 1,05 · l_n (vereinfacht, so in manchen Musterlösungen)
function wirksameStuetzweite(ln, t1, t2, regel) {
    if (regel === 'faktor') return { regel, ln, leff: 1.05 * ln };
    const a1 = t1 / 2, a2 = t2 / 2;
    return { regel: 'auflager', ln, t1, t2, a1, a2, leff: ln + a1 + a2 };
}

// Zufällige Decke wie in der Abschlussprüfung. art: 'holz' (Holzbalkendecke, Last je Balken) oder 'beton'
// (Stahlbetondecke auf einem Unterzug, Last je Unterzug über die Einzugsbreite, ohne Eigengewicht des Unterzugs).
// Schichten von oben nach unten mit Dicke d in cm; lage 'zwischen' = im Gefach zwischen den Balken.
// Rückgabe mit der Lastannahme aus berechneDeckenlast (Dicken dort in m).
// optionen.breiteMax: größte Einzugsbreite des Unterzugs in m (Standard 5; im Grundriss 3,5, damit der Raum
// mit der Tiefe 2 · b noch gut auf den Bildschirm passt). Verbraucht gleich viele Zufallszahlen.
function erzeugeDeckenaufgabe(rnd, art, optionen) {
    const breiteMax = optionen && optionen.breiteMax ? optionen.breiteMax : 5;
    const stufe = (min, max, schritt) => Math.round((min + rnd() * (max - min)) / schritt) * schritt;
    const wahl = liste => liste[Math.floor(rnd() * liste.length)];
    const r2 = x => Math.round(x * 100) / 100;
    const baustoff = id => LAST_BAUSTOFFE.find(b => b.id === id);
    const schicht = (id, d, lage) => ({ id, name: baustoff(id).name, d: r2(d), gamma: baustoff(id).gamma, lage: lage || 'oben' });
    const holz = art === 'holz';
    const schichten = [];
    let balken = null, unterzug = null, breite = 1, nutzungen;
    if (holz) {
        balken = { b: wahl([8, 10, 12, 14]), h: wahl([18, 20, 22, 24, 26]), e: wahl([50, 62.5, 70, 80]), gamma: 4.2 };
        schichten.push(schicht('nadelholz', stufe(2.2, 3.2, 0.2)));
        schichten.push(wahl([schicht('holzfaser', stufe(2, 4, 1)), schicht('mineralwolle', stufe(2, 4, 1))]));
        if (rnd() < 0.5) schichten.push(schicht('osb', wahl([1.8, 2.2, 2.5])));
        if (rnd() < 0.7) {
            schichten.push(wahl([
                schicht('mineralwolle', stufe(8, Math.min(16, balken.h - 2), 2), 'zwischen'),
                schicht('holzfaser', stufe(8, Math.min(16, balken.h - 2), 2), 'zwischen'),
                schicht('sandkies', stufe(4, 8, 1), 'zwischen')
            ]));
        }
        schichten.push(wahl([schicht('gipskarton', 1.25, 'unten'), schicht('kalkzementputz', stufe(1.5, 2, 0.5), 'unten')]));
        nutzungen = ['A2', 'A3', 'B1'];
    } else {
        const belag = wahl(['fliesen', 'parkett', null]);
        if (belag) schichten.push(schicht(belag, belag === 'fliesen' ? 1 : stufe(1, 2, 0.5)));
        schichten.push(schicht(wahl(['zementestrich', 'calciumsulfatestrich']), stufe(4, 7, 0.5)));
        schichten.push(schicht(wahl(['mineralwolle', 'eps']), stufe(2, 5, 1)));
        schichten.push(schicht('stahlbeton', stufe(16, 26, 2)));
        if (rnd() < 0.6) schichten.push(schicht('kalkzementputz', stufe(1, 2, 0.5)));
        breite = r2(stufe(2.5, breiteMax, 0.25));
        unterzug = { b: wahl([24, 30]), h: wahl([40, 45, 50, 55, 60]) };
        nutzungen = ['A2', 'A3', 'B1', 'C1', 'D1'];
    }
    const kat = wahl(nutzungen), wandId = wahl(['keiner', 'bis3', 'bis5']);
    const nutzung = NUTZLASTEN.find(n => n.kat === kat);
    const trennwand = TRENNWANDZUSCHLAEGE.find(t => t.id === wandId);
    const last = berechneDeckenlast({
        schichten: schichten.map(s => ({ name: s.name, d: s.d / 100, gamma: s.gamma, lage: holz ? s.lage : 'oben' })),
        balken: holz ? { b: balken.b / 100, h: balken.h / 100, gamma: balken.gamma, e: balken.e / 100 } : null,
        nutzlast: nutzung.qk,
        trennwand: trennwand.wert,
        breite: holz ? undefined : breite
    });
    return { typ: holz ? 'holz' : 'beton', schichten, balken, unterzug, breite, nutzung, trennwand, last };
}

// Lichte Weite und Auflagertiefen [m] für einen Holzbalken (Auflager auf Mauerwerk) bzw. einen Unterzug
// (auf Wänden). Die Auflagertiefe ist nie größer als die Bauteilhöhe h [cm] (siehe wirksameStuetzweite).
function erzeugeStuetzweite(rnd, art, h) {
    const stufe = (min, max, schritt) => Math.round((min + rnd() * (max - min)) / schritt) * schritt;
    const wahl = liste => liste[Math.floor(rnd() * liste.length)];
    const tiefen = (art === 'holz' ? [10, 12, 14, 15, 16, 18] : [17.5, 24, 30, 36.5]).filter(t => t <= h);
    const ln = Math.round(stufe(art === 'holz' ? 3 : 3.5, art === 'holz' ? 5.5 : 6.5, 0.05) * 100) / 100;
    const t1 = wahl(tiefen);
    const t2 = rnd() < 0.6 ? t1 : wahl(tiefen);
    return { ln, t1: t1 / 100, t2: t2 / 100 };
}

// Tragsituation aus Grundriss und Schnitt (Modul 8): ein Raum mit der Decke Pos. 1. Die Balken bzw. der Unterzug
// spannen in x-Richtung zwischen zwei Wänden quer dazu; Wände parallel zur Spannrichtung tragen nicht.
// Maße nach der Maßordnung im Hochbau (DIN 4172, Baurichtmaß 12,5 cm): lichte Weiten n · 12,5 cm + 1 cm (z. B. 4,01 m),
// Wanddicken 36,5 / 24 / 17,5 cm (n · 12,5 cm − 1 cm) und 30 cm, Balkonüberstand n · 12,5 cm (1,25 bis 2,00 m).
// Tragsysteme: TRAGSYSTEME. Ein Kragarm ist ein Balkon über eine Außenwand hinaus: Überstand ü ab Außenkante Wand,
// rechnerische Kragarmlänge l_K = ü + t / 2 ab Wandmitte (vgl. DIN EN 1992-1-1, 5.3.2.2: Kragarm l_eff = l_n + a;
// Absprache 12.12.2026). Feld: wirksameStuetzweite mit den Wanddicken als Auflagertiefen.
// optionen: { art: 'holz' | 'beton', regel, system (sonst zufällig), raumtiefe (lichte Tiefe in y in m, sonst zufällig) }
// Rückgabe: { system, segmente (von links nach rechts: { art: 'wand', t, aussen } oder { art: 'raum', l, pos }),
//            lager: [Index linke, rechte tragende Wand], ueberstand: { links, rechts } (0 = kein Balkon),
//            lK: { links, rechts }, ln, t1, t2, stuetzweite, tAussen, raumtiefe }
const TRAGSYSTEME = [
    { id: 'einfeld', name: 'Einfeldträger' },
    { id: 'kragarm-links', name: 'Einfeldträger mit Kragarm links' },
    { id: 'kragarm-rechts', name: 'Einfeldträger mit Kragarm rechts' },
    { id: 'kragarm-beide', name: 'Einfeldträger mit Kragarmen an beiden Enden' }
];

function erzeugeTragsituation(rnd, optionen) {
    const { art, regel } = optionen;
    const wahl = liste => liste[Math.floor(rnd() * liste.length)];
    // n · 12,5 cm + 1 cm in m, n ganzzahlig zwischen nMin und nMax
    const raster = (nMin, nMax) => Math.round(((nMin + Math.floor(rnd() * (nMax - nMin + 1))) * 12.5 + 1) * 10) / 1000;
    const holz = art === 'holz';
    const z = rnd();
    const system = optionen.system || (z < 0.3 ? 'einfeld' : z < 0.525 ? 'kragarm-links' : z < 0.75 ? 'kragarm-rechts' : 'kragarm-beide');
    const kragL = system === 'kragarm-links' || system === 'kragarm-beide';
    const kragR = system === 'kragarm-rechts' || system === 'kragarm-beide';
    const tA = wahl([0.365, 0.3, 0.24]);                       // Außenwände (alle gleich dick)
    const tI = wahl([0.24, 0.175]);                            // tragende Innenwand
    const ln = holz ? raster(28, 40) : raster(32, 48);         // Holzbalken 3,51–5,01 m, Unterzug 4,01–6,01 m
    const raumtiefe = optionen.raumtiefe || (holz ? raster(28, 36) : raster(40, 56));
    // Innenwand als Auflager nur auf einer Seite ohne Kragarm; dahinter ein zweiter Raum
    let innen = null;
    if (system === 'einfeld') { if (rnd() < 0.5) innen = rnd() < 0.5 ? 'links' : 'rechts'; }
    else if (system !== 'kragarm-beide' && rnd() < 0.5) innen = kragL ? 'rechts' : 'links';
    const l2 = raster(20, 32);                                 // zweiter Raum 2,51–4,01 m
    const balkon = () => wahl([1.25, 1.5, 1.75, 2].filter(u => u <= 0.45 * ln));
    const ueberstand = { links: kragL ? balkon() : 0, rechts: kragR ? balkon() : 0 };
    const wand = (t, aussen) => ({ art: 'wand', t, aussen });
    let segmente, lager;
    if (innen === 'links') {
        segmente = [wand(tA, true), { art: 'raum', l: l2, pos: 2 }, wand(tI, false), { art: 'raum', l: ln, pos: 1 }, wand(tA, true)];
        lager = [2, 4];
    } else if (innen === 'rechts') {
        segmente = [wand(tA, true), { art: 'raum', l: ln, pos: 1 }, wand(tI, false), { art: 'raum', l: l2, pos: 2 }, wand(tA, true)];
        lager = [0, 2];
    } else {
        segmente = [wand(tA, true), { art: 'raum', l: ln, pos: 1 }, wand(tA, true)];
        lager = [0, 2];
    }
    const t1 = segmente[lager[0]].t, t2 = segmente[lager[1]].t;
    const stuetzweite = Object.assign(wirksameStuetzweite(ln, t1, t2, regel), { t1, t2 });
    const lK = {
        links: kragL ? ueberstand.links + tA / 2 : 0,
        rechts: kragR ? ueberstand.rechts + tA / 2 : 0
    };
    return { system, segmente, lager, ueberstand, lK, ln, t1, t2, stuetzweite, tAussen: tA, raumtiefe };
}

// Prüfungsaufgabe aus den Einstellungen { teil, deckenart, regel, seed } (siehe PRUEFUNG_TEILE …).
// Gleiche Einstellungen → gleiche Aufgabe (Code zum Teilen). Lasten des Trägers sind Bemessungswerte.
// Rückgabe: { teil, deckenart, regel, seed, code, decke?, bauteil?, tragsituation?, balkon?, stuetzweite?, system?, loesung }
//   tragsituation (Teile 'komplett' und 'grundriss'): aus erzeugeTragsituation, für Grundriss und Schnitt
//   balkon (komplette Aufgabe mit Kragarm): Nutzlast Kategorie Z; der Balkon hat vereinfacht denselben Aufbau
//            (also dasselbe g_k) wie die Decke. Die Lasten liegen voll auf Feld und Kragarm (keine feldweise Anordnung).
//   system:  { L, L_kl, L_kr, pointLoads, udls, typ } wie bei erzeugeTraegerAufgabe; udls mit art 'feld' oder 'balkon'
//   loesung: je nach Teil gk, qk, qkBalkon [kN/m²], gd, qd, Ed, qdBalkon, EdBalkon [kN/m], system (id aus TRAGSYSTEME),
//            leff, lKl, lKr [m], A, B, V (= |V|max) [kN], x0 [m], MF, MA, MB [kNm]
function erzeugePruefungsaufgabe(einstellungen) {
    const { teil, regel, seed } = einstellungen;
    const deckenart = einstellungen.deckenart || 'zufall';
    const rnd = zufallsgenerator(seed + 1);
    const art = deckenart === 'zufall' ? (rnd() < 0.5 ? 'holz' : 'beton') : deckenart;
    const aufgabe = { teil, deckenart, regel, seed, code: aufgabencode({ teil, deckenart, regel, seed }), art };
    const loesung = {};

    const traegerLoesung = system => {
        const traeger = berechneTraeger(system);
        const xmin = -(system.L_kl || 0), xmax = system.L + (system.L_kr || 0);
        const momente = momenteEinfeldtraeger(traeger, system.L, xmin, xmax);
        const ex = extremwerte(traeger, xmin, xmax, 0.01);
        Object.assign(loesung, { A: traeger.A, B: traeger.B, V: Math.abs(ex.maxQ) });
        if (momente.feld) Object.assign(loesung, { x0: momente.feld.x0, MF: momente.feld.M });
        if (system.L_kl > 0) loesung.MA = momente.MA;
        if (system.L_kr > 0) loesung.MB = momente.MB;
        return traeger;
    };

    if (teil === 'komplett' || teil === 'lastannahme') {
        const decke = erzeugeDeckenaufgabe(rnd, art, teil === 'komplett' ? { breiteMax: 3.5 } : undefined);
        aufgabe.decke = decke;
        Object.assign(loesung, { gk: decke.last.gk, qk: decke.last.qk, gd: decke.last.gdStrecke, qd: decke.last.qdStrecke });
    }
    if (teil === 'leff') {
        const h = art === 'holz'
            ? (aufgabe.decke ? aufgabe.decke.balken.h : [18, 20, 22, 24, 26][Math.floor(rnd() * 5)])
            : (aufgabe.decke ? aufgabe.decke.unterzug.h : [40, 45, 50, 55, 60][Math.floor(rnd() * 5)]);
        if (!aufgabe.decke) aufgabe.bauteil = art === 'holz'
            ? { art, b: [8, 10, 12, 14][Math.floor(rnd() * 4)], h }
            : { art, b: [24, 30][Math.floor(rnd() * 2)], h };
        const sw = erzeugeStuetzweite(rnd, art, h);
        aufgabe.stuetzweite = wirksameStuetzweite(sw.ln, sw.t1, sw.t2, regel);
        Object.assign(aufgabe.stuetzweite, { t1: sw.t1, t2: sw.t2 });
        loesung.leff = aufgabe.stuetzweite.leff;
    }
    // Tragsituation in loesung übernehmen: Tragsystem, l_eff und Kragarmlängen
    const tragsituationLoesung = ts => {
        aufgabe.tragsituation = ts;
        aufgabe.stuetzweite = ts.stuetzweite;
        Object.assign(loesung, { system: ts.system, leff: ts.stuetzweite.leff });
        if (ts.lK.links > 0) loesung.lKl = ts.lK.links;
        if (ts.lK.rechts > 0) loesung.lKr = ts.lK.rechts;
    };
    if (teil === 'grundriss') {
        const wahl = liste => liste[Math.floor(rnd() * liste.length)];
        aufgabe.bauteil = art === 'holz'
            ? { art, b: wahl([8, 10, 12, 14]), h: wahl([18, 20, 22, 24, 26]), e: wahl([50, 62.5, 70, 80]) }
            : { art, b: wahl([24, 30]), h: wahl([40, 45, 50, 55, 60]) };
        tragsituationLoesung(erzeugeTragsituation(rnd, { art, regel }));
    }
    if (teil === 'komplett') {
        const decke = aufgabe.decke;
        loesung.Ed = loesung.gd + loesung.qd;
        // Balkon: Nutzlast Kategorie Z, kein Trennwandzuschlag; g_d wie in der Decke
        const z = NUTZLASTEN.find(n => n.kat === 'Z');
        const e = decke.last.einzugsbreite;
        const qdBalkon = TEILSICHERHEIT.Q * z.qk * e;
        const EdBalkon = loesung.gd + qdBalkon;
        const raumtiefe = art === 'holz' ? undefined : 2 * decke.breite;   // Unterzug in Raummitte: b ≈ halbe Raumtiefe
        const systemFuer = ts => {
            const L = ts.stuetzweite.leff, L_kl = ts.lK.links, L_kr = ts.lK.rechts;
            const udls = [];
            if (L_kl > 0) udls.push({ q: EdBalkon, start: -L_kl, end: 0, art: 'balkon' });
            udls.push({ q: loesung.Ed, start: 0, end: L, art: 'feld' });
            if (L_kr > 0) udls.push({ q: EdBalkon, start: L, end: L + L_kr, art: 'balkon' });
            return { typ: ts.system === 'einfeld' ? 'gleichlast' : 'kragarm', L, L_kl, L_kr, pointLoads: [], udls };
        };
        // Nur Aufgaben mit A, B > 0 und einem Feldmoment > 0 bei V = 0 (sonst neu würfeln, zuletzt Einfeldträger)
        let ts = null, system = null;
        for (let versuch = 0; versuch < 30 && !system; versuch++) {
            const kandidat = erzeugeTragsituation(rnd, { art, regel, raumtiefe });
            const sys = systemFuer(kandidat);
            const tr = berechneTraeger(sys);
            const feld = feldmomentBeiVNull(tr, sys.L);
            if (tr.A > 0 && tr.B > 0 && feld && feld.M > 0) { ts = kandidat; system = sys; }
        }
        if (!system) {
            ts = erzeugeTragsituation(rnd, { art, regel, raumtiefe, system: 'einfeld' });
            system = systemFuer(ts);
        }
        tragsituationLoesung(ts);
        if (ts.system !== 'einfeld') {
            aufgabe.balkon = { nutzung: z, qk: z.qk, qd: qdBalkon, Ed: EdBalkon };
            Object.assign(loesung, { qkBalkon: z.qk, qdBalkon, EdBalkon });
        }
        aufgabe.system = system;
        aufgabe.traeger = traegerLoesung(system);
    }
    if (teil === 'auflager' || teil === 'schnittgroessen' || teil === 'verlauf') {
        const t = erzeugeTraegerAufgabe(rnd);
        aufgabe.system = { typ: t.typ, L: t.L, L_kl: t.L_kl, L_kr: t.L_kr, pointLoads: t.pointLoads, udls: t.udls };
        aufgabe.traeger = traegerLoesung(aufgabe.system);
    }
    aufgabe.loesung = loesung;
    return aufgabe;
}

// Für die automatischen Tests unter Node.js exportieren (im Browser ohne Wirkung)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        berechneTraeger,
        extremwerte,
        diagrammStellen,
        berechneDurchlauftraeger,
        feldmomente,
        biegelinie,
        momentenNullpunkte,
        berechneDeckenlast,
        feldmomentBeiVNull,
        rechenwegEinfeldtraeger,
        pruefeWert,
        erzeugeTraegerAufgabe,
        TRAEGER_AUFGABENARTEN,
        zufallsgenerator,
        PRUEFUNG_TEILE,
        PRUEFUNG_DECKEN,
        PRUEFUNG_REGELN,
        aufgabencode,
        leseAufgabencode,
        wirksameStuetzweite,
        erzeugeDeckenaufgabe,
        erzeugeTragsituation,
        TRAGSYSTEME,
        CODE_STARTWERTE,
        erzeugeStuetzweite,
        erzeugePruefungsaufgabe,
        LAST_BAUSTOFFE,
        NUTZLASTEN,
        TRENNWANDZUSCHLAEGE,
        TEILSICHERHEIT,
        zerlegeKraft,
        istImWertebereich,
        momentParameterwert,
        erhoeheQuizPunktestand,
        addiereKraefte,
        winkelAusKomponenten,
        zerlegeSchraegeLast,
        winkelAbstand,
        ERDBESCHLEUNIGUNG,
        hebelMomente,
        hebelVergleich,
        erzeugeHebelAufgabe,
        querschnittswerte,
        biegespannung,
        spannungsnachweis,
        uebungsmomentSpannung,
        WERKSTOFFE_EC,
        KMOD,
        bemessungsfestigkeit,
        momenteEinfeldtraeger
    };
}
