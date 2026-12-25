// ==========================================================================
// Gemeinsamer Rechenkern aller Module (Übersicht: TECHNIK.md). Jede Rechnung steht nur hier, damit alle
// Module garantiert gleich rechnen. Getestet in tests/statik-core.test.js und tests/holzbau.test.js (npm test)
// gegen Handrechnungen, Tabellenwerte wie M = F·L/4 und M = q·L²/8 und Aufgaben der Abschlussprüfung.
//
// Einfeldträger mit optionalen Kragarmen (Modul 4, 5 und 8) –
// Koordinaten: x in m, Auflager A (Festlager) bei x = 0, Auflager B (Loslager) bei x = L.
// Kragarme liegen bei x < 0 (links) bzw. x > L (rechts).
// Lasten wirken nach unten und sind positiv: Einzellasten F [kN], Streckenlasten q [kN/m].
// Vorzeichen der Schnittgrößen (Schnittufer links): Q positiv, wenn die Summe links
// nach oben zeigt; M positiv bei Zug an der Unterseite (Feldmoment).
// ==========================================================================

// Schräge Einzelkraft in Modul 4 zerlegen. Winkel werden von der Trägerachse aus gemessen: 0° nach rechts,
// 90° nach unten (anders als in Modul 1, dort gegen den Uhrzeigersinn ab der x-Achse).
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

// system = { L, pointLoads: [{ F, x }], udls: [{ q, start, end }] }
// Liefert Auflagerkräfte A, B, Gesamtlast und die Funktion schnitt(x) -> { Q, M }.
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

// Eingabe prüfen: richtig, wenn höchstens 2 % (mindestens absTol) vom richtigen Wert entfernt.
// Standard in allen Übungen 2 %, mindestens 0,05 (Absprache 09.12.2026). Ausnahmen (Absprache 25.12.2026):
// Modul 1 3 %, mindestens 1,5 kN bzw. 1,5° (Ablesen aus der Zeichnung), Modul 2 3 %, mindestens 0,15 m (0,1-m-Raster).
// Leere Eingabe zählt als falsch (nicht als 0). Dezimalkomma ist erlaubt.
function pruefeWert(eingabe, soll, relTol = 0.02, absTol = 0.05) {
    if (eingabe === null || eingabe === undefined || (typeof eingabe === 'string' && eingabe.trim() === '')) return false;
    const v = typeof eingabe === 'string' ? Number(eingabe.trim().replace(',', '.')) : eingabe;
    if (typeof v !== 'number' || !Number.isFinite(v)) return false;
    return Math.abs(v - soll) <= Math.max(relTol * Math.abs(soll), absTol);
}

// ==========================================================================
// Übergaben zwischen den Modulen (Adressparameter), getestet in tests/statik-core.test.js
// ==========================================================================
// Modul 3 → 4: modul-4-statik-einfeldtraeger.html?g=…&q=…&L=…&gk=…&qk=…&bem=1
//   g, q: Streckenlasten in kN/m (Bemessungswerte g_d, q_d, wenn bem = 1), L: Stützweite in m,
//   gk, qk: charakteristische Werte zur Anzeige der Herkunft. Werte auf 3 Nachkommastellen gerundet.
// Modul 4 → 6: modul-6-spannungsnachweis.html?M=…&Ed=1 – |M|max in kNm (2 Nachkommastellen), Ed = 1 bei Bemessungswerten.
const rundeUebergabe = x => Math.round(x * 1000) / 1000;

function linkModul4AusModul3(last, L) {
    return `modul-4-statik-einfeldtraeger.html?g=${rundeUebergabe(last.gdStrecke)}&q=${rundeUebergabe(last.qdStrecke)}&L=${rundeUebergabe(L)}` +
        `&gk=${rundeUebergabe(last.gStrecke)}&qk=${rundeUebergabe(last.qStrecke)}&bem=1`;
}

// Liest die Übergabe aus Modul 3 (search = window.location.search). Rückgabe { g, q, L, gk, qk, bem } oder null,
// wenn keine Lasten übergeben wurden oder ein Wert ungültig ist (g, q 0 … 1000 kN/m, L 1 … 30 m).
function leseLastenAusModul3(search) {
    const p = new URLSearchParams(search || '');
    if (!p.has('g') && !p.has('q')) return null;
    const zahl = name => (p.has(name) ? Number(p.get(name)) : NaN);
    const g = zahl('g'), q = p.has('q') ? zahl('q') : 0, L = zahl('L');
    if (!istImWertebereich(g, 0, 1000) || !istImWertebereich(q, 0, 1000) || !istImWertebereich(L, 1, 30)) return null;
    return { g, q, L, gk: zahl('gk'), qk: zahl('qk'), bem: p.get('bem') === '1' };
}

function linkModul6AusModul4(M, bemessung) {
    return 'modul-6-spannungsnachweis.html?M=' + momentParameterwert(Math.abs(M)) + (bemessung ? '&Ed=1' : '');
}

// Liest die Übergabe aus Modul 4. Rückgabe { M (kNm, ≥ 0, gerundet) oder null, ed (true = Bemessungsmoment) }.
function leseMomentAusModul4(search) {
    const p = new URLSearchParams(search || '');
    return { M: momentParameterwert(p.get('M')), ed: p.get('Ed') === '1' };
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

// Gleiche Aufgabe für die ganze Klasse (Modul 8): Adresse mit ?code=… für Link und QR-Code.
// ort = window.location. Läuft die Seite im Netz (http/https), zeigt der Link auf genau diese Seite. In der
// Offline-Fassung (file://) führt er zur Fassung auf GitHub Pages; dort lässt sich der Code auch eintippen.
// Rückgabe { url, online } oder null bei ungültigem Code. Der Code wird in die Schreibweise „ABC-DEF“ gebracht.
const PAGES_ADRESSE = 'https://statik-joe.github.io/StatiX/';
function klassenLink(code, ort) {
    const c = leseAufgabencode(code);
    if (!c) return null;
    const online = !!ort && (ort.protocol === 'http:' || ort.protocol === 'https:');
    const basis = online ? ort.origin + ort.pathname : PAGES_ADRESSE + 'modul-8-pruefungsaufgaben.html';
    return { url: basis + '?code=' + aufgabencode(c), online };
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
// Wanddicken 36,5 und 24 cm (n · 12,5 cm − 1 cm) sowie 30 und 17,5 cm (übliche Mauerwerksdicken), Balkonüberstand n · 12,5 cm (1,25 bis 2,00 m).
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

// ==========================================================================
// Vorbemessung Holzbau für den Projektunterricht (Modul 9 Pfette und Stützen, Modul 10 Stütze unter Wind)
// Beispiel: offener Fahrradunterstand mit bis zu 20 Rädern. Didaktische Vordimensionierung zur groben
// Einschätzung von Holzquerschnitten – keine geprüfte Statik. Getestet in tests/holzbau.test.js.
// Einheiten: Längen in m (Querschnittsmaße in cm), Kräfte in kN, Flächenlasten in kN/m², Spannungen in N/mm².
// ==========================================================================

// Kennwerte in N/mm² (bitte im Tabellenbuch gegenprüfen):
//   KVH C24:   DIN EN 338, Tabelle 1 – f_m,k 24, f_t,0,k 14 (Fassung 2016: 14,5), f_c,0,k 21, f_c,90,k 2,5,
//              f_v,k 4,0, E_0,mean 11 000, E_0,05 7 400
//   BSH GL24h: DIN EN 14080, Tabelle 5 – f_m,g,k 24, f_t,0,g,k 19,2, f_c,0,g,k 24, f_c,90,g,k 2,5, f_v,g,k 3,5,
//              E_0,g,mean 11 500, E_0,g,05 9 600
//   β_c (Imperfektionsbeiwert beim Knicken): 0,2 Vollholz, 0,1 Brettschichtholz – DIN EN 1995-1-1, Gl. (6.29)
//   k_c,90 (Querdruck bei Einzelauflagern): 1,5 Vollholz, 1,75 Brettschichtholz – DIN EN 1995-1-1, 6.1.5(4)
//   k_cr (Rissbeiwert beim Schubnachweis) nach DIN EN 1995-1-1/NA, NDP zu 6.1.7(2): 2,0 / f_v,k für Vollholz
//              (C24: 0,50) und 2,5 / f_v,k für Brettschichtholz (GL24h: 0,714); Empfehlung ohne NA wäre 0,67.
//              Gewählt nach Absprache vom 25.12.2026 – bitte im Tabellenbuch bestätigen.
// Querschnittsreihen: übliche Handelsmaße (Annahme, Lieferprogramm des Holzhandels prüfen).
//   pfette*: Breiten und Höhen der Pfette (Modul 9); stuetzen: Stützenquerschnitte a/a unter Wind (Modul 10)
const HOLZ_VB = {
    C24: {
        id: 'C24', name: 'KVH C24', lang: 'KVH C24 (Vollholz)', fmk: 24, ft0k: 14, fc0k: 21, fc90k: 2.5, fvk: 4.0,
        E: 11000, E05: 7400, betaC: 0.2, kc90: 1.5, kcr: 2.0 / 4.0,
        pfetteB: [8, 10, 12, 14, 16], pfetteH: [10, 12, 14, 16, 18, 20, 22, 24], stuetzen: [10, 12, 14, 16, 18, 20, 24]
    },
    GL24h: {
        id: 'GL24h', name: 'BSH GL24h', lang: 'BSH GL24h (Brettschichtholz)', fmk: 24, ft0k: 19.2, fc0k: 24, fc90k: 2.5, fvk: 3.5,
        E: 11500, E05: 9600, betaC: 0.1, kc90: 1.75, kcr: 2.5 / 3.5,
        pfetteB: [8, 10, 12, 14, 16, 18, 20], pfetteH: [12, 16, 20, 24, 28, 32, 36, 40], stuetzen: [10, 12, 14, 16, 18, 20, 24, 28, 32]
    }
};
// Stützenquerschnitte a/a für die Innenstütze unter Dachlast (Modul 9), für beide Holzarten gleich
const STUETZEN_VB = [10, 12, 14, 16, 18, 20, 24];
// Strebenquerschnitte s/s (Modul 10, System „Strebe mit Schwelle“)
const STREBEN_VB = [8, 10, 12, 14, 16];

// Beiwerte der Vorbemessung
//   kmod 0,9:  Nutzungsklasse 2 (überdacht, offen), kurze Lasteinwirkung (Schnee bis NN + 1000 m; Wind ist kurz
//              bis sehr kurz, 0,9 liegt auf der sicheren Seite) – DIN EN 1995-1-1, Tabelle 3.1 mit NA
//   kmodG 0,6: ständige Lasteinwirkung für die Kombination nur aus Eigengewicht (1,35 · G). Nach DIN EN 1995-1-1,
//              3.1.3(2) gilt je Kombination k_mod der Last mit der kürzesten Dauer; jede Kombination wird für sich
//              nachgewiesen. Bei schwerem Dach (Gründach) ist 1,35 · G mit k_mod = 0,6 oft maßgebend.
//   gammaM 1,3: Vollholz und Brettschichtholz – DIN EN 1995-1-1/NA, Tabelle NA.2
//   k_cr:      je Holzart in HOLZ_VB (deutscher NA)
//   kdef 0,8:  Kriechbeiwert Nutzungsklasse 2 – DIN EN 1995-1-1, Tabelle 3.2 (Schnee kriecht nicht: ψ₂ = 0 bis NN + 1000 m)
//   wichte 5:  kN/m³, Nadelholz auf der sicheren Seite (DIN EN 1991-1-1, Tabelle A.3: C24 4,2, GL24h 3,7 – wie in Modul 3)
//   mu 0,8:    Formbeiwert μ₁ der Schneelast für 0° ≤ α ≤ 30° – DIN EN 1991-1-3, Tabelle 5.2
//   psi0S 0,5, psi0W 0,6: Kombinationsbeiwerte Schnee (bis NN + 1000 m) und Wind – DIN EN 1990/NA, Tabelle NA.A.1.1
const HOLZBAU_VB = { kmod: 0.9, kmodG: 0.6, gammaM: 1.3, kdef: 0.8, wichte: 5.0, mu: 0.8, psi0S: 0.5, psi0W: 0.6 };

// Charakteristische Schneelast auf dem Boden s_k [kN/m²] nach DIN EN 1991-1-3/NA, Gleichungen NA.1 bis NA.3:
//   Zone 1: s_k = 0,19 + 0,91 · ((A + 140) / 760)² ≥ 0,65     Zone 2: 0,25 + 1,91 · (…)² ≥ 0,85
//   Zone 3: s_k = 0,31 + 2,91 · ((A + 140) / 760)² ≥ 1,10     Zonen 1a und 2a: Wert der Zone 1 bzw. 2 · 1,25
// A = Geländehöhe in m über NN. Die Zone für den Standort steht in der Schneelastzonenkarte (Tabellenbuch).
const SCHNEELASTZONEN = {
    '1': { a: 0.19, b: 0.91, min: 0.65, f: 1 },
    '1a': { a: 0.19, b: 0.91, min: 0.65, f: 1.25 },
    '2': { a: 0.25, b: 1.91, min: 0.85, f: 1 },
    '2a': { a: 0.25, b: 1.91, min: 0.85, f: 1.25 },
    '3': { a: 0.31, b: 2.91, min: 1.10, f: 1 }
};
function schneelastBoden(zone, A) {
    const z = SCHNEELASTZONEN[zone] || SCHNEELASTZONEN['2'];
    const h = Number(A) || 0;
    return z.f * Math.max(z.a + z.b * Math.pow((h + 140) / 760, 2), z.min);
}

// Eigengewicht der Dacheindeckung g_E [kN/m² Dachfläche] und Reibungsbeiwert c_fr der Oberfläche
//   Eigengewichte: übliche Tabellenwerte (Annahme; Herstellerangaben bzw. Tabellenbuch prüfen),
//   Gründach wassergesättigt wie in Modul 3 (extensiv ca. 1,5 kN/m², intensiv ab ca. 25 cm Substrat ca. 4 kN/m²)
//   c_fr: DIN EN 1991-1-4, Tabelle 7.10 – glatt 0,01, rau 0,02, sehr rau 0,04 (Trapezblech quer zum Wind, Bewuchs)
const DACHEINDECKUNGEN_VB = {
    blech: { name: 'Trapezblech', g: 0.10, cfr: 0.04 },
    psk: { name: 'Doppelstegplatten PC', g: 0.05, cfr: 0.01 },
    gruen: { name: 'Extensives Gründach', g: 1.50, cfr: 0.04 },
    igruen: { name: 'Intensives Gründach', g: 4.00, cfr: 0.04 },
    eigen: { name: 'Eigener Wert', g: null, cfr: 0.02 }
};

// Knickbeiwert k_c nach DIN EN 1995-1-1, 6.3.2 für einen Quadratquerschnitt a/a [cm] mit Knicklänge sk [m]:
//   i = a / √12, λ = s_k / i, λ_rel = λ / π · √(f_c,0,k / E_0,05), k = 0,5 · (1 + β_c · (λ_rel − 0,3) + λ_rel²),
//   k_c = 1 / (k + √(k² − λ_rel²)), für λ_rel ≤ 0,3 ist k_c = 1.  i in mm.
function knickbeiwertHolz(holz, sk, a) {
    const i = a * 10 / Math.sqrt(12);
    const lam = sk * 1000 / i;
    const lr = lam / Math.PI * Math.sqrt(holz.fc0k / holz.E05);
    const k = 0.5 * (1 + holz.betaC * (lr - 0.3) + lr * lr);
    return { sk, i, lam, lr, k, kc: lr <= 0.3 ? 1 : 1 / (k + Math.sqrt(k * k - lr * lr)) };
}

// ---------- Modul 9: Pfette als Einfeldträger ----------
// eingabe = { holz (Eintrag aus HOLZ_VB), alpha [°], gE, gUK [kN/m² Dachfläche], sk [kN/m²], e [m Einzugsbreite],
//             grenze (300 für L/300 bzw. 200), kriechen (true: Eigengewicht mit 1 + k_def) }
// L [m] Spannweite, b [cm] Breite der Pfette.
// Lasten: g = (g_E + g_UK) / cos α (auf den Grundriss), s = μ₁ · s_k;
//   g_k = g · e + γ · b · h, q_k = s · e (Schnee als veränderliche Last)
// Kombinationen: E_d = 1,35 · g_k + 1,5 · q_k mit k_mod = 0,9 (Schnee: kurz) und E_d,G = 1,35 · g_k mit k_mod = 0,6
//   (ständig). Maßgebend für Biegung und Schub ist der größere Wert E_d / k_mod (lk: 'G+S' bzw. 'G').
//   Ed, MEd, VEd gehören immer zu G + S, EdG, MEdG, VEdG zu „nur G“.
// Nachweise: Biegung σ_m = M_Ed / W ≤ f_m,d, Durchbiegung w = 5 q L⁴ / (384 E I) ≤ L / grenze
//   (charakteristisch, q = g_k · (1 + k_def) + q_k bzw. ohne Kriechen g_k + q_k), Schub τ = 1,5 V_Ed / (k_cr · b · h) ≤ f_v,d.
// Die erforderliche Höhe hängt über das Eigengewicht von h ab und wird iteriert. Danach wird die nächste
// Standardhöhe gewählt und nachgewiesen (Feld nachweis, sonst null).
function bemessePfette(L, b, eingabe) {
    const holz = eingabe.holz;
    const bm = b / 100, bmm = b * 10, Lmm = L * 1000;
    const gA = (eingabe.gE + eingabe.gUK) / Math.cos(eingabe.alpha * Math.PI / 180);
    const s = HOLZBAU_VB.mu * eingabe.sk;
    const fmd = HOLZBAU_VB.kmod * holz.fmk / HOLZBAU_VB.gammaM;
    const fvd = HOLZBAU_VB.kmod * holz.fvk / HOLZBAU_VB.gammaM;
    const fmdG = HOLZBAU_VB.kmodG * holz.fmk / HOLZBAU_VB.gammaM;
    const fvdG = HOLZBAU_VB.kmodG * holz.fvk / HOLZBAU_VB.gammaM;
    const kcr = holz.kcr;
    // Schnittgrößen und erforderliche Höhen [mm] für eine angenommene Höhe h [m] (Eigengewicht)
    const fuerHoehe = h => {
        const gEigen = HOLZBAU_VB.wichte * bm * h;
        const gk = gA * eingabe.e + gEigen;
        const qk = s * eingabe.e;
        const Ed = TEILSICHERHEIT.G * gk + TEILSICHERHEIT.Q * qk;
        const EdG = TEILSICHERHEIT.G * gk;
        const lk = EdG / HOLZBAU_VB.kmodG > Ed / HOLZBAU_VB.kmod ? 'G' : 'G+S';
        const qw = gk * (eingabe.kriechen ? 1 + HOLZBAU_VB.kdef : 1) + qk;
        const MEd = Ed * L * L / 8, VEd = Ed * L / 2;
        const MEdG = EdG * L * L / 8, VEdG = EdG * L / 2;
        const Werf = Math.max(MEd / fmd, MEdG / fmdG) * 1e6;                 // mm³
        const Ierf = 5 * qw * Math.pow(Lmm, 3) * eingabe.grenze / (384 * holz.E);   // mm⁴
        const hM = Math.sqrt(6 * Werf / bmm);
        const hW = Math.cbrt(12 * Ierf / bmm);
        const hV = 1.5 * Math.max(VEd / fvd, VEdG / fvdG) * 1e3 / (bmm * kcr);
        return { gEigen, gk, qk, Ed, EdG, lk, qw, MEd, VEd, MEdG, VEdG, Werf, Ierf, hM, hW, hV, h: Math.max(hM, hW, hV) };
    };
    let h = 0.1, r = fuerHoehe(h);
    for (let i = 0; i < 8; i++) { r = fuerHoehe(h); h = Math.max(r.h / 1000, 0.05); }
    const massgebend = r.h <= 0 ? '–' : r.h === r.hM ? 'Biegung' : r.h === r.hW ? 'Durchbiegung' : 'Schub';
    const hs = holz.pfetteH.find(x => x * 10 >= r.h - 0.05) || null;
    let nachweis = null;
    if (hs) {
        const hm = hs * 10, rr = fuerHoehe(hs / 100);
        const W = bmm * hm * hm / 6, I = bmm * Math.pow(hm, 3) / 12;
        const sigma = rr.MEd * 1e6 / W, sigmaG = rr.MEdG * 1e6 / W;
        const w = Lmm > 0 ? 5 * rr.qw * Math.pow(Lmm, 4) / (384 * holz.E * I) : 0;
        const wGrenz = Lmm / eingabe.grenze;
        const tau = 1.5 * rr.VEd * 1e3 / (bmm * kcr * hm), tauG = 1.5 * rr.VEdG * 1e3 / (bmm * kcr * hm);
        nachweis = {
            hs, W, I, sigma, sigmaG, w, wGrenz, tau, tauG, lk: rr.lk,
            etaM: Math.max(sigma / fmd, sigmaG / fmdG), etaW: wGrenz > 0 ? w / wGrenz : 0, etaV: Math.max(tau / fvd, tauG / fvdG), last: rr
        };
    }
    return Object.assign({}, r, { massgebend, hs, nachweis, fmd, fvd, fmdG, fvdG, gA, s });
}

// ---------- Modul 9: Innenstütze unter Dachlast (ohne Wind) ----------
// eingabe = { holz, H [m] Stützenhöhe, beta (1 Pendelstütze, 2 eingespannt), konstruktiv (true: mind. 12/12 und so
//             breit wie die Pfette), EdG [kN/m] Bemessungslast der Pfette nur aus Eigengewicht 1,35 · g_k }
// L [m] Spannweite (je ein halbes Feld links und rechts), Ed [kN/m] Bemessungslast der Pfette 1,35 · g_k + 1,5 · q_k,
// b [cm] Breite der Pfette.
// Knicken: N_Ed = E_d · L + 1,35 · γ · a² · H ≤ k_c · f_c,0,d · A, Schlankheit λ ≤ 150.
// Querdruck in der Pfette über der Stütze (Pfettenstoß in Stützenmitte): je Pfettenende A_Ed = E_d · L / 2 auf der
//   Fläche b_wirk · l_ef mit b_wirk = min(a, b) und l_ef = a/2 + 30 mm (DIN EN 1995-1-1, 6.1.5),
//   σ_c,90 ≤ k_c,90 · f_c,90,d.
// Beide Nachweise für G + S (k_mod = 0,9) und, wenn EdG angegeben ist, für „nur G“ (k_mod = 0,6); angezeigt wird der
//   maßgebende Lastfall (lk bzw. lk90 'G+S' oder 'G' mit den zugehörigen N_Ed, f_c,0,d bzw. A_Ed, f_c,90,d).
function bemesseStuetzeVertikal(L, Ed, b, eingabe) {
    const holz = eingabe.holz;
    const skl = eingabe.beta * eingabe.H * 1000;               // Knicklänge in mm
    const fd = (kmod, fk) => kmod * fk / HOLZBAU_VB.gammaM;
    const fcd = fd(HOLZBAU_VB.kmod, holz.fc0k);
    const kc90 = holz.kc90;
    // Lastfälle: G + S immer, „nur G“ nur mit eingabe.EdG
    const faelle = [{ lk: 'G+S', Ed, kmod: HOLZBAU_VB.kmod }];
    if (eingabe.EdG !== undefined && eingabe.EdG !== null) faelle.push({ lk: 'G', Ed: eingabe.EdG, kmod: HOLZBAU_VB.kmodG });
    // Querdruck: maßgebend ist der größere Wert E_d / k_mod (keine weitere Last)
    const q90 = faelle.reduce((x, y) => (y.Ed / y.kmod > x.Ed / x.kmod ? y : x));
    const f90d = fd(q90.kmod, holz.fc90k), AEd = q90.Ed * L / 2;
    const pruefe = a => {
        const am = a * 10, A = am * am;
        const kn = knickbeiwertHolz(holz, skl / 1000, a);
        const eigen = TEILSICHERHEIT.G * HOLZBAU_VB.wichte * Math.pow(a / 100, 2) * eingabe.H;
        // Knicken: Lastfall mit der größten Ausnutzung (das Eigengewicht der Stütze gehört zu G)
        const kn1 = faelle.map(c => {
            const NEd = c.Ed * L + eigen, fc = fd(c.kmod, holz.fc0k);
            return { lk: c.lk, kmod: c.kmod, NEd, fcd: fc, eta: NEd * 1e3 / A / (kn.kc * fc) };
        }).reduce((x, y) => (y.eta > x.eta ? y : x));
        const NEd = kn1.NEd;
        const sigma = NEd * 1e3 / A;
        const NRd = kn.kc * kn1.fcd * A / 1e3;
        const bw = Math.min(a, b) * 10, lef = am / 2 + 30;
        const sigma90 = AEd * 1e3 / (bw * lef);
        const FRd = kc90 * f90d * bw * lef / 1e3;
        return {
            a, i: kn.i, lam: kn.lam, lr: kn.lr, kc: kn.kc, lk: kn1.lk, kmod: kn1.kmod, fcd: kn1.fcd, NEd, eigen, sigma, A, NRd, eta: kn1.eta,
            bw, lef, sigma90, FRd, eta90: sigma90 / (kc90 * f90d)
        };
    };
    const liste = STUETZEN_VB.map(pruefe);
    const knicken = liste.find(c => c.eta <= 1 && c.lam <= 150) || null;
    const querdruck = liste.find(c => c.eta90 <= 1) || null;
    const aK = knicken ? knicken.a : 99, a9 = querdruck ? querdruck.a : 99, aC = eingabe.konstruktiv ? Math.max(12, b) : 0;
    const minA = Math.max(aK, a9, aC);
    const wahl = liste.find(c => c.a >= minA) || null;
    const massgebend = minA >= 99 ? '–'
        : minA === aK && aK >= a9 && aK >= aC ? 'Knicken'
            : minA === a9 && a9 >= aC ? 'Querdruck (Auflagerpressung)' : 'konstruktive Regel';
    return { knicken, querdruck, wahl, massgebend, fcd, f90d, kc90, skl, liste, AEd, lk90: q90.lk, kmod90: q90.kmod };
}

// ---------- Modul 10: Stütze unter Wind ----------
// Vereinfachter Böengeschwindigkeitsdruck q_p [kN/m²] für das Binnenland, Gebäudehöhe bis 10 m:
//   DIN EN 1991-1-4/NA, Tabelle NA.B.3. Windzone des Standorts in der Windzonenkarte (Tabellenbuch) prüfen.
const WINDZONEN_QP = { '1': 0.50, '2': 0.65, '3': 0.80, '4': 0.95 };
// Kraftbeiwerte c_f freistehender Dächer bei α = 0°, 5°, …, 30°: Druck (max) sowie Sog (min) für Versperrung φ = 0
// (frei) und φ = 1 (ganz versperrt; hier vereinfacht für „mit Wand“).
//   Pultdach: DIN EN 1991-1-4, Tabelle 7.6.
//   Satteldach (*Sattel): DIN EN 1991-1-4, Tabelle 7.7 für α = +5° … +30° (Wert bei 0° = Wert bei 5°, die Tabelle
//   beginnt bei ±5°). Werte bitte im Tabellenbuch gegenprüfen (Stand 25.12.2026 nicht an der Norm abgelesen).
const WIND_DACH_CF = {
    druck: [0.2, 0.4, 0.5, 0.7, 0.8, 1.0, 1.2],
    sogOffen: [-0.5, -0.7, -0.9, -1.1, -1.3, -1.6, -1.8],
    sogVersperrt: [-1.3, -1.4, -1.4, -1.4, -1.4, -1.4, -1.4],
    druckSattel: [0.3, 0.3, 0.4, 0.4, 0.6, 0.7, 0.9],
    sogOffenSattel: [-0.6, -0.6, -0.7, -0.8, -0.9, -1.0, -1.0],
    sogVersperrtSattel: [-0.9, -0.9, -0.9, -0.9, -1.2, -1.3, -1.3]
};
// Wand: wie eine freistehende Wand, resultierender Druckbeiwert c_p,net (Luv- und Leeseite zusammen) nach
//   DIN EN 1991-1-4, 7.4.1, Tabelle 7.9 und Bild 7.19, Bereiche ab dem freien Wandende: A bis 0,3 h, B bis 2 h,
//   C bis 4 h, D dahinter (h = Oberkante der Wand über Gelände).
//   Völligkeit φ = 1 (geschlossen): je nach Länge l/h ≤ 3, 5, ≥ 10 (dazwischen linear) bzw. mit Winkelstützwänden
//   („Ecken“, Seitenwände mit Länge ≥ h; kürzer: linear zwischen frei und mit Ecken).
//   Lattung mit Lücken wie φ = 0,8 (Annahme): 1,2 in allen Bereichen.
//   Werte bitte im Tabellenbuch gegenprüfen (die Zeile „mit Ecken“ 2,1 / 1,8 / 1,4 / 1,2 ist durch ein Rechenbeispiel
//   belegt, die übrigen Zeilen nicht an der Norm abgelesen).
// Stütze: c_f = 2,0 für den scharfkantigen Quadratquerschnitt (DIN EN 1991-1-4, 7.6: c_f,0 ≈ 2,1 bei d/b = 1,
//   ohne Abminderung – vereinfachte Annahme).
const WAND_CPNET = {
    lh3: [2.3, 1.4, 1.2, 1.2],
    lh5: [2.9, 1.8, 1.4, 1.2],
    lh10: [3.4, 2.1, 1.7, 1.2],
    ecken: [2.1, 1.8, 1.4, 1.2],
    latte: [1.2, 1.2, 1.2, 1.2]
};
const WIND_VB = { cfStuetze: 2.0, pfetteEigen: 0.12 };

// c_p,net der Bereiche A, B, C, D für eine Wand der Länge l und Höhe h [m].
// ecke: Länge der Winkelstützwände (Seitenwände) in m, 0 = freie Enden; latte: Lattung mit Lücken (φ = 0,8).
function wandBeiwerte(l, h, ecke, latte) {
    if (latte) return WAND_CPNET.latte.slice();
    const lh = h > 0 ? l / h : 10;
    const zwischen = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    const frei = lh <= 3 ? WAND_CPNET.lh3 : lh <= 5 ? zwischen(WAND_CPNET.lh3, WAND_CPNET.lh5, (lh - 3) / 2)
        : lh < 10 ? zwischen(WAND_CPNET.lh5, WAND_CPNET.lh10, (lh - 5) / 5) : WAND_CPNET.lh10;
    const t = h > 0 ? Math.max(0, Math.min(1, (ecke || 0) / h)) : 0;
    return zwischen(frei, WAND_CPNET.ecken, t);
}

// Integral von c_p,net über x1 … x2 [m] entlang einer Wand der Länge l (Einheit m; mal q_p · Höhe = Kraft).
// Bereichsgrenzen 0,3 h, 2 h, 4 h ab jedem freien Ende; beideEnden = false: nur das Ende bei x = 0 ist frei.
function wandIntegral(werte, l, h, x1, x2, beideEnden) {
    const grenzen = [0.3 * h, 2 * h, 4 * h];
    const pkt = [x1, x2];
    grenzen.forEach(g => { pkt.push(g); if (beideEnden) pkt.push(l - g); });
    const xs = pkt.filter(x => x >= x1 && x <= x2).sort((a, b) => a - b);
    let summe = 0;
    for (let i = 0; i < xs.length - 1; i++) {
        const m = (xs[i] + xs[i + 1]) / 2, d = beideEnden ? Math.min(m, l - m) : m;
        const bereich = d < grenzen[0] ? 0 : d < grenzen[1] ? 1 : d < grenzen[2] ? 2 : 3;
        summe += werte[bereich] * (xs[i + 1] - xs[i]);
    }
    return summe;
}
// Lastfälle (DIN EN 1990/NA): Wind führend, Schnee führend, abhebender Wind mit günstigem Eigengewicht und nur
// Eigengewicht. k_mod je Lastfall nach der Last mit der kürzesten Dauer (DIN EN 1995-1-1, 3.1.3(2)): mit Schnee oder
// Wind 0,9, nur Eigengewicht 0,6 (ständig). Reihenfolge nicht ändern: Modul 10 liest lk[0] und lk[2] direkt.
const WIND_LASTFAELLE = [
    { n: 'LK 1 – Wind führend', g: 1.35, s: 1.5 * HOLZBAU_VB.psi0S, w: 1.5, sog: false, kmod: HOLZBAU_VB.kmod, f: '1,35 G + 0,75 S + 1,5 W' },
    { n: 'LK 2 – Schnee führend', g: 1.35, s: 1.5, w: 1.5 * HOLZBAU_VB.psi0W, sog: false, kmod: HOLZBAU_VB.kmod, f: '1,35 G + 1,5 S + 0,9 W' },
    { n: 'LK 3 – Wind, Dach im Sog', g: 1.0, s: 0, w: 1.5, sog: true, kmod: HOLZBAU_VB.kmod, f: '1,0 G + 1,5 W' },
    { n: 'LK 4 – nur Eigengewicht', g: 1.35, s: 0, w: 0, sog: false, kmod: HOLZBAU_VB.kmodG, f: '1,35 G' }
];

// Wert aus einer Tabelle für α = 0°, 5°, …, 30° linear interpolieren (außerhalb: Randwert)
function interpoliereAlpha(tabelle, alpha) {
    const x = Math.max(0, Math.min(30, alpha));
    const i = Math.min(5, Math.floor(x / 5)), f = (x - i * 5) / 5;
    return tabelle[i] + (tabelle[i + 1] - tabelle[i]) * f;
}

// Eingaben für Modul 10 aufbereiten.
// e = { holz ('C24'|'GL24h'), dach ('flach'|'pult'|'sattel'), alpha, T, L (größter Stützenabstand), H, eindeckung
//       (Schlüssel aus DACHEINDECKUNGEN_VB), gE (nur bei 'eigen'), gUK, zone, A, waende ('offen'|'r'|'rs'),
//       wandart ('zu'|'latt'), zu, zo (Unter- und Oberkante Wand), wandBisDach, richtung ('m'|'q'|'l'),
//       anschluss (Höhe Strebenanschluss), phi (Strebenneigung), nS (ausgesteifte Stützen in der Rückwand),
//       n (Räder), p (Platz je Rad), windzone, grenze (150 | 100), konstruktiv }
function windSystem(e) {
    const dach = e.dach;
    const alpha = dach === 'flach' ? 3 : e.alpha;
    const ed = DACHEINDECKUNGEN_VB[e.eindeckung] || DACHEINDECKUNGEN_VB.blech;
    const gE = e.eindeckung === 'eigen' ? Math.max(0, Number(e.gE) || 0) : ed.g;
    const G = e.n * e.p, nF = Math.max(1, Math.ceil(G / e.L - 1e-9)), reihen = dach === 'sattel' ? 3 : 2;
    const P = {
        holz: HOLZ_VB[e.holz] || HOLZ_VB.C24, dach, alpha, T: e.T, L: e.L, H: e.H, gE, gUK: Math.max(0, Number(e.gUK) || 0),
        cfr: ed.cfr, sk: schneelastBoden(e.zone, e.A), waende: e.waende, latte: e.wandart === 'latt',
        zu0: e.zu, zo0: e.zo, wandBisDach: e.wandBisDach, richtung: e.richtung, an0: e.anschluss, phi: e.phi, nS: e.nS,
        n: e.n, p: e.p, G, nF, Lf: G / nF, reihen, nP: (nF + 1) * reihen, e: e.T / 2,
        windzone: e.windzone, qp: WINDZONEN_QP[e.windzone] || WINDZONEN_QP['1'],
        cfDruck: interpoliereAlpha(dach === 'sattel' ? WIND_DACH_CF.druckSattel : WIND_DACH_CF.druck, alpha),
        cfSog: interpoliereAlpha(e.waende === 'offen'
            ? (dach === 'sattel' ? WIND_DACH_CF.sogOffenSattel : WIND_DACH_CF.sogOffen)
            : (dach === 'sattel' ? WIND_DACH_CF.sogVersperrtSattel : WIND_DACH_CF.sogVersperrt), alpha),
        grenze: e.grenze, konstruktiv: e.konstruktiv
    };
    return windMitHoehe(P, e.H);
}

// Höhenabhängige Werte (Wandkanten, Strebenanschluss) für eine Stützenhöhe H setzen (auch für das Diagramm über H)
function windMitHoehe(P, H) {
    const zu = Math.min(P.zu0, H - 0.3);
    let zo = P.wandBisDach ? H : Math.min(P.zo0, H);
    if (zo < zu + 0.2) zo = Math.min(H, zu + 0.2);
    return Object.assign({}, P, { H, zu, zo, an: Math.max(0.3, Math.min(P.an0, H - 0.1)) });
}

// Charakteristische Lasten für Stützen a/a [cm]:
//   G, S, W_Druck, W_Sog: Normalkräfte aus der Einzugsfläche L_f · T/2 (Dach, Pfette 0,12 kN/m, Stütze)
//   Horizontalkräfte der ganzen Anlage aus dem Dach: quer (c_f · sin α + c_fr) · q_p · A_Dach, längs c_fr · q_p · A_Dach.
//   Quer bei Druck mit c_f,Druck (FhQ), bei Sog mit |c_f,Sog| (FhQSog): Die Dachkraft steht senkrecht auf der
//   Dachfläche, ihr waagerechter Anteil wächst mit |c_f|. (Satteldach: kein waagerechter Anteil aus c_f, vereinfacht.)
//   Wände c_p,net · q_p mit c_p,net nach Bereichen (wandBeiwerte, wandIntegral): Rückwand der Länge G mit zwei freien
//   Enden (bzw. mit den Seitenwänden als Ecken), je Stütze der ungünstigste Streifen der Breite L_f um die Stütze
//   (wW, cpW = Mittelwert in diesem Streifen); Seitenwand der Länge T mit einem freien Ende (vorn), Ecke = Rückwand.
//   Stütze c_f · q_p · a.
function windLasten(a, P) {
    const am = a / 100, ca = Math.cos(P.alpha * Math.PI / 180), Av = P.Lf * P.e;
    const gA = (P.gE + P.gUK) / ca, Ar = P.G * P.T / ca;
    const G = gA * Av + WIND_VB.pfetteEigen * P.Lf + HOLZBAU_VB.wichte * am * am * P.H;
    const S = HOLZBAU_VB.mu * P.sk * Av;
    const Wd = P.cfDruck * P.qp * Av, Wu = Math.abs(P.cfSog) * P.qp * Av;
    const sinA = P.dach === 'sattel' ? 0 : Math.sin(P.alpha * Math.PI / 180);
    const sh = P.cfDruck * sinA, shSog = Math.abs(P.cfSog) * sinA;
    const hw = P.zo - P.zu, zm = (P.zu + P.zo) / 2, mitWand = P.waende !== 'offen', mitSeiten = P.waende === 'rs';
    // Rückwand: Bereiche ab den freien Enden, Höhe h = Oberkante Wand
    const cpR = wandBeiwerte(P.G, P.zo, mitSeiten ? P.T : 0, P.latte);
    let maxStreifen = 0, kW = 0;   // kW: Nummer der Stütze mit dem ungünstigsten Streifen (0 = Ende)
    for (let k = 0; k <= P.nF; k++) {
        const x1 = Math.max(0, (k - 0.5) * P.Lf), x2 = Math.min(P.G, (k + 0.5) * P.Lf);
        const streifen = wandIntegral(cpR, P.G, P.zo, x1, x2, true);
        if (streifen > maxStreifen + 1e-12) { maxStreifen = streifen; kW = k; }
    }
    const cpS = wandBeiwerte(P.T, P.zo, P.G, P.latte);
    const intR = wandIntegral(cpR, P.G, P.zo, 0, P.G, true), intS = wandIntegral(cpS, P.T, P.zo, 0, P.T, false);
    return {
        G, S, Wd, Wu, Av, Ar, gA, sh, shSog, FhQ: (sh + P.cfr) * P.qp * Ar, FhQSog: (shSog + P.cfr) * P.qp * Ar, FhL: P.cfr * P.qp * Ar,
        hw, zm, mitWand, mitSeiten, cpR, cpS, kW,
        cpW: mitWand && P.Lf > 0 ? maxStreifen / P.Lf : 0, cpWm: mitWand && P.G > 0 ? intR / P.G : 0, cpSm: mitSeiten && P.T > 0 ? intS / P.T : 0,
        wW: mitWand ? maxStreifen * P.qp : 0, FW: mitWand ? intR * P.qp * hw : 0, FS: mitSeiten ? intS * P.qp * hw : 0,
        wP: WIND_VB.cfStuetze * P.qp * am
    };
}

// Horizontale Lasten an einer Stütze: Kopfkraft Ph [kN] und Streckenlasten ws = [[w kN/m, z1, z2, Name], …].
//   Eingespannt ('ein'): Dachkraft verteilt auf alle Stützen, Rückwand (quer) und Wind auf die Stütze direkt.
//   Strebe ('str'): Dach, Wand (Anteil z_m / H) und Stützen (halb) gehen über das Dach zu den ausgesteiften Stützen:
//   quer 2 Stück (Stirnseiten), längs nS Stück in der Rückwand.
//   sog = true: Dach im Sog (Lastfall 3), quer mit FhQSog statt FhQ.
function windHorizontal(Ld, P, richtung, system, sog) {
    const FhQ = sog ? Ld.FhQSog : Ld.FhQ;
    if (system === 'ein') {
        if (richtung === 'q') {
            const ws = Ld.mitWand ? [[Ld.wW, P.zu, P.zo, 'Rückwand']] : [];
            ws.push([Ld.wP, 0, P.H, 'Stütze']);
            return { Ph: FhQ / P.nP, ws };
        }
        return { Ph: (Ld.FhL + Ld.FS) / P.nP, ws: [[Ld.wP, 0, P.H, 'Stütze']] };
    }
    const stuetzen = P.nP * Ld.wP * P.H / 2;
    const dachF = richtung === 'q' ? FhQ : Ld.FhL;
    const wandF = (richtung === 'q' ? Ld.FW : Ld.FS) * Ld.zm / P.H;
    const gesamt = dachF + wandF + stuetzen, nS = richtung === 'q' ? 2 : P.nS;
    return { Ph: gesamt / nS, ws: [], gesamt, dachF, wandF, stuetzen, nS };
}

// Kragstütze (eingespannt): Einspannmoment M, Querkraft V am Fuß und Kopfverschiebung · EI (kNm³)
function windKragstuetze(h, H) {
    let M = h.Ph * H, V = h.Ph, dEI = h.Ph * Math.pow(H, 3) / 3;
    for (const [w, z1, z2] of h.ws) {
        M += w * (z2 - z1) * (z1 + z2) / 2;
        V += w * (z2 - z1);
        dEI += w / 6 * (H * (Math.pow(z2, 3) - Math.pow(z1, 3)) - (Math.pow(z2, 4) - Math.pow(z1, 4)) / 4);
    }
    return { M, V, dEI };
}

// Moment der Kragstütze in der Höhe z (charakteristisch, für die Momentenlinie)
function windMomentKragstuetze(h, H, z) {
    let M = h.Ph * (H - z);
    for (const [w, z1, z2] of h.ws) {
        if (z >= z2) continue;
        const zz = Math.max(z, z1);
        M += w * (Math.pow(z2 - z, 2) - Math.pow(zz - z, 2)) / 2;
    }
    return M;
}

// Interaktion Druck + Biegung (DIN EN 1995-1-1, Gl. 6.23 vereinfacht: σ_c / (k_c · f_c,0,d) + σ_m / f_m,d ≤ 1)
// bzw. Zug + Biegung (Gl. 6.17: σ_t / f_t,0,d + σ_m / f_m,d ≤ 1). N_Ed > 0 = Druck. kmod: Standard 0,9 (HOLZBAU_VB.kmod).
function interaktionHolz(holz, NEd, MEd, a, kc, kmod) {
    const km = kmod === undefined ? HOLZBAU_VB.kmod : kmod;
    const am = a * 10, A = am * am, W = Math.pow(am, 3) / 6;
    const fc = km * holz.fc0k / HOLZBAU_VB.gammaM;
    const fm = km * holz.fmk / HOLZBAU_VB.gammaM;
    const ft = km * holz.ft0k / HOLZBAU_VB.gammaM;
    const sm = MEd * 1e6 / W;
    if (NEd >= 0) {
        const sc = NEd * 1e3 / A;
        return { e: sc / (kc * fc) + sm / fm, sc, sm, zug: false, fc, fm, ft };
    }
    const st = -NEd * 1e3 / A;
    return { e: st / ft + sm / fm, sc: -st, sm, zug: true, fc, fm, ft };
}

// Nachweis einer Stütze a/a [cm] für eine Windrichtung ('q' quer, 'l' längs) und ein System ('ein' | 'str').
// ok: Interaktion ≤ 1, Kopfverschiebung w ≤ H / grenze (charakteristisch) und λ ≤ 150.
// h: Horizontallasten bei Druck auf dem Dach (LK 1, 2), hSog: bei Sog (LK 3); jeder Lastfall trägt seine in lk[i].h.
// Die Kopfverschiebung gilt für den ungünstigeren der beiden Windfälle.
function windNachweis(a, P, richtung, system) {
    const holz = P.holz, Ld = windLasten(a, P);
    const h = windHorizontal(Ld, P, richtung, system), hSog = windHorizontal(Ld, P, richtung, system, true);
    const EI = holz.E * Math.pow(a * 10, 4) / 12 / 1e9, wGrenz = P.H * 1000 / P.grenze;   // kNm², mm
    const normalkraft = c => (c.sog ? c.g * Ld.G - c.w * Ld.Wu : c.g * Ld.G + c.s * Ld.S + c.w * Ld.Wd);
    if (system === 'ein') {
        const kr = windKragstuetze(h, P.H), krSog = windKragstuetze(hSog, P.H), K = knickbeiwertHolz(holz, 2 * P.H, a);
        const lk = WIND_LASTFAELLE.map(c => {
            const k = c.sog ? krSog : kr, NEd = normalkraft(c), MEd = c.w * k.M;
            return Object.assign({}, c, { h: c.sog ? hSog : h, NEd, MEd, VEd: c.w * k.V }, interaktionHolz(holz, NEd, MEd, a, K.kc, c.kmod));
        });
        const mg = lk.reduce((x, y) => (y.e > x.e ? y : x));
        const w = Math.max(kr.dEI, krSog.dEI) / EI * 1000;
        return {
            system, richtung, a, Ld, h, hSog, kr, krSog, K, lk, mg, w, wGrenz, etaW: w / wGrenz, EI,
            ok: mg.e <= 1 && w <= wGrenz && K.lam <= 150, eta: mg.e
        };
    }
    const an = P.an, k = P.H - an, ph = P.phi * Math.PI / 180;
    const c = an / Math.tan(ph), ls = an / Math.sin(ph);
    const K = knickbeiwertHolz(holz, Math.max(an, 2 * k), a), K2 = knickbeiwertHolz(holz, an, a);
    const lk = WIND_LASTFAELLE.map(cc => {
        const hh = cc.sog ? hSog : h;
        const NEd = normalkraft(cc), Fd = cc.w * hh.Ph, MEd = Fd * k, R = Fd * P.H / an;
        const Vs = R * Math.tan(ph), S = R / Math.cos(ph);
        const r1 = interaktionHolz(holz, NEd, MEd, a, K.kc, cc.kmod), r2 = interaktionHolz(holz, NEd - Vs, MEd, a, K2.kc, cc.kmod);
        return Object.assign({}, cc, { h: hh, NEd, Fd, MEd, R, Vs, S, Z: Vs - NEd, VEd: Fd }, r1.e >= r2.e ? r1 : r2);
    });
    const mg = lk.reduce((x, y) => (y.e > x.e ? y : x));
    const w = Math.max(h.Ph, hSog.Ph) * k * k * (an + k) / 3 / EI * 1000;
    const Smax = Math.max.apply(null, lk.map(x => x.S));
    const streben = STREBEN_VB.map(s => {
        const Ks = knickbeiwertHolz(holz, ls, s);
        const NRd = Ks.kc * HOLZBAU_VB.kmod * holz.fc0k / HOLZBAU_VB.gammaM * Math.pow(s * 10, 2) / 1e3;
        return { s, lam: Ks.lam, kc: Ks.kc, NRd, ok: Smax <= NRd && Ks.lam <= 150 };
    });
    const strebe = streben.find(x => x.ok && x.s >= (P.konstruktiv ? 10 : 0)) || null;
    return {
        system, richtung, a, Ld, h, hSog, K, K2, lk, mg, w, wGrenz, etaW: w / wGrenz, EI, ok: mg.e <= 1 && w <= wGrenz && K.lam <= 150,
        eta: mg.e, an, k, c, ls, Smax, streben, strebe,
        Z: Math.max.apply(null, lk.map(x => x.Z)), Hd: Math.max.apply(null, lk.map(x => x.Fd))
    };
}

// Rechnerisch erforderliche Breite a [cm] (stufenlos, Bisektion zwischen 4 und 60 cm); NaN, wenn 60 cm nicht reichen
function windErforderlich(P, richtung, system) {
    if (windNachweis(4, P, richtung, system).ok) return 4;
    if (!windNachweis(60, P, richtung, system).ok) return NaN;
    let lo = 4, hi = 60;
    for (let i = 0; i < 20; i++) {
        const mid = (lo + hi) / 2;
        if (windNachweis(mid, P, richtung, system).ok) hi = mid; else lo = mid;
    }
    return hi;
}

// Beide Windrichtungen: erforderliche Breiten q, l, maßgebende Richtung und deren Breite a
function windBeideRichtungen(P, system) {
    const q = windErforderlich(P, 'q', system), l = windErforderlich(P, 'l', system);
    const iq = Number.isFinite(q) ? q : 999, il = Number.isFinite(l) ? l : 999;
    return { q, l, richtung: iq >= il ? 'q' : 'l', a: Math.max(iq, il) >= 999 ? NaN : Math.max(iq, il) };
}

// Kleinster Standardquerschnitt der Holzart, der alle Nachweise erfüllt (konstruktiv mindestens 12/12), sonst null
function windWahl(P, richtung, system) {
    const min = P.konstruktiv ? 12 : 0;
    for (const a of P.holz.stuetzen) {
        if (a < min) continue;
        const r = windNachweis(a, P, richtung, system);
        if (r.ok) return r;
    }
    return null;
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
        PAGES_ADRESSE,
        klassenLink,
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
        linkModul4AusModul3,
        leseLastenAusModul3,
        linkModul6AusModul4,
        leseMomentAusModul4,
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
        momenteEinfeldtraeger,
        HOLZ_VB,
        STUETZEN_VB,
        STREBEN_VB,
        HOLZBAU_VB,
        SCHNEELASTZONEN,
        schneelastBoden,
        DACHEINDECKUNGEN_VB,
        knickbeiwertHolz,
        bemessePfette,
        bemesseStuetzeVertikal,
        WINDZONEN_QP,
        WIND_DACH_CF,
        WIND_VB,
        WAND_CPNET,
        wandBeiwerte,
        wandIntegral,
        WIND_LASTFAELLE,
        interpoliereAlpha,
        windSystem,
        windMitHoehe,
        windLasten,
        windHorizontal,
        windKragstuetze,
        windMomentKragstuetze,
        interaktionHolz,
        windNachweis,
        windErforderlich,
        windBeideRichtungen,
        windWahl
    };
}
