// Automatische Tests des Rechenkerns gegen Tabellenwerte der Baustatik.
// Ausführen im Projektordner mit: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const {
    berechneTraeger,
    extremwerte,
    diagrammStellen,
    berechneDurchlauftraeger,
    feldmomente,
    biegelinie,
    momentenNullpunkte,
    berechneDeckenlast,
    feldmomentBeiVNull,
    pruefeWert,
    erzeugeTraegerAufgabe,
    TRAEGER_AUFGABENARTEN,
    LAST_BAUSTOFFE,
    NUTZLASTEN,
    TRENNWANDZUSCHLAEGE,
    zerlegeKraft,
    istImWertebereich,
    momentParameterwert,
    erhoeheQuizPunktestand,
    hebelVergleich,
    addiereKraefte,
    zerlegeSchraegeLast,
    winkelAbstand,
    hebelMomente,
    erzeugeHebelAufgabe,
    querschnittswerte,
    biegespannung,
    spannungsnachweis,
    uebungsmomentSpannung,
    WERKSTOFFE_EC,
    KMOD,
    bemessungsfestigkeit,
    momenteEinfeldtraeger,
    rechenwegEinfeldtraeger,
    zufallsgenerator,
    PRUEFUNG_TEILE,
    PRUEFUNG_DECKEN,
    PRUEFUNG_REGELN,
    aufgabencode,
    leseAufgabencode,
    wirksameStuetzweite,
    erzeugeDeckenaufgabe,
    erzeugePruefungsaufgabe,
    erzeugeTragsituation,
    TRAGSYSTEME,
    CODE_STARTWERTE,
    winkelAusKomponenten,
    linkModul4AusModul3,
    leseLastenAusModul3,
    linkModul6AusModul4,
    leseMomentAusModul4,
    klassenLink,
    PAGES_ADRESSE
} = require('../statik-core.js');

const nah = (ist, soll, tol = 0.02) =>
    assert.ok(Math.abs(ist - soll) <= tol, `erwartet ${soll}, erhalten ${ist}`);

test('Einzellast in Feldmitte: A = B = F/2, max M = F·L/4 bei L/2', () => {
    const F = 20, L = 10;
    const t = berechneTraeger({ L, pointLoads: [{ F, x: L / 2 }], udls: [] });
    nah(t.A, F / 2);
    nah(t.B, F / 2);
    const e = extremwerte(t, 0, L);
    nah(e.maxM, F * L / 4);
    nah(e.xMaxM, L / 2);
});

test('Einzellast außermittig: A = F·b/L, B = F·a/L, max M = F·a·b/L unter der Last', () => {
    const F = 30, L = 8, a = 2, b = L - a;
    const t = berechneTraeger({ L, pointLoads: [{ F, x: a }], udls: [] });
    nah(t.A, F * b / L);
    nah(t.B, F * a / L);
    nah(t.schnitt(a).M, F * a * b / L);
    nah(extremwerte(t, 0, L).xMaxM, a);
});

test('Gleichlast über die ganze Länge: A = B = q·L/2, max M = q·L²/8 bei L/2, Q(L/2) = 0', () => {
    const q = 4, L = 10;
    const t = berechneTraeger({ L, pointLoads: [], udls: [{ q, start: 0, end: L }] });
    nah(t.A, q * L / 2);
    nah(t.B, q * L / 2);
    const e = extremwerte(t, 0, L);
    nah(e.maxM, q * L * L / 8);
    nah(e.xMaxM, L / 2);
    nah(t.schnitt(L / 2).Q, 0);
    nah(t.schnitt(0.001).Q, q * L / 2, 0.05);   // Q direkt rechts von A
});

test('Momente an den Auflagern eines Einfeldträgers sind null', () => {
    const t = berechneTraeger({ L: 7, pointLoads: [{ F: 12, x: 3 }], udls: [{ q: 5, start: 1, end: 6 }] });
    nah(t.schnitt(0).M, 0);
    nah(t.schnitt(7).M, 0);
});

test('Kragarm links mit Spitzenlast: M_A = −F·a, A = F·(L+a)/L, B = −F·a/L', () => {
    const F = 10, L = 10, a = 2;
    const t = berechneTraeger({ L, pointLoads: [{ F, x: -a }], udls: [] });
    nah(t.A, F * (L + a) / L);
    nah(t.B, -F * a / L);
    nah(t.schnitt(0).M, -F * a);
    nah(t.schnitt(-a).M, 0);   // freies Kragarmende ist momentenfrei
});

test('Kragarm rechts mit Gleichlast: M_B = −q·a²/2', () => {
    const q = 6, L = 8, a = 2;
    const t = berechneTraeger({ L, pointLoads: [], udls: [{ q, start: L, end: L + a }] });
    nah(t.schnitt(L).M, -q * a * a / 2);
    nah(t.schnitt(L + a).M, 0);
    nah(t.schnitt(L + a).Q, 0, 0.05);   // am freien Ende ist auch die Querkraft null
});

test('Gleichgewicht: A + B = Gesamtlast bei gemischter Belastung (Preset „Prüfungsmischlast“ aus Modul 4)', () => {
    const t = berechneTraeger({
        L: 12,
        pointLoads: [{ F: 12, x: 2 }, { F: 8, x: 9 }],
        udls: [{ q: 5, start: -2, end: 4 }, { q: 2.5, start: 4, end: 12 }]
    });
    nah(t.totalLoad, 70);
    nah(t.A + t.B, 70);
    nah(t.A, 46.17);
    nah(t.B, 23.83);
    nah(Math.abs(extremwerte(t, -2, 12).maxM), 74.14);
    // |Q|max direkt rechts von A: A − q₁ · 2 m = 46,17 − 10 = 36,17 kN (darf nicht vom Raster abhängen)
    nah(Math.abs(extremwerte(t, -2, 12).maxQ), 36.17, 0.005);
});

// ---------- Sonderfälle Einfeldträger (Handrechnung) ----------
test('Teilstreckenlast links: q = 10 kN/m auf 3 m von 6 m → A = 22,5, B = 7,5 kN, x₀ = A/q = 2,25 m, M_F = A²/(2q) = 25,31 kNm', () => {
    const t = berechneTraeger({ L: 6, pointLoads: [], udls: [{ q: 10, start: 0, end: 3 }] });
    nah(t.A, 30 * 4.5 / 6, 1e-9);                  // ΣM um B: A · 6 = 30 · 4,5
    nah(t.B, 7.5, 1e-9);
    const f = feldmomentBeiVNull(t, 6);
    nah(f.x0, 2.25, 1e-6);
    nah(f.M, 22.5 * 22.5 / 20, 1e-6);
    // rechts der Last ist V konstant = −B, M fällt linear auf 0
    nah(t.schnitt(4.5).Q, -7.5, 1e-9);
    nah(t.schnitt(4.5).M, 7.5 * 1.5, 1e-9);
});

test('Teilstreckenlast in der Mitte: q = 8 kN/m von 2 bis 5 m, L = 7 m → A = B = 12 kN, M_F = 12 · 3,5 − 8 · 1,5²/2 = 33 kNm', () => {
    const t = berechneTraeger({ L: 7, pointLoads: [], udls: [{ q: 8, start: 2, end: 5 }] });
    nah(t.A, 12, 1e-9);
    nah(t.B, 12, 1e-9);
    const f = feldmomentBeiVNull(t, 7);
    nah(f.x0, 3.5, 1e-6);
    nah(f.M, 33, 1e-6);
});

test('Einzellast genau über Auflager A: A = F, B = 0, im Feld V = 0 und M = 0', () => {
    const t = berechneTraeger({ L: 5, pointLoads: [{ F: 10, x: 0 }], udls: [] });
    nah(t.A, 10, 1e-9);
    nah(t.B, 0, 1e-9);
    nah(t.schnitt(2.5).Q, 0, 1e-9);
    nah(t.schnitt(2.5).M, 0, 1e-9);
    assert.equal(feldmomentBeiVNull(t, 5), null);  // kein Feldmoment
});

test('Zwei gleiche Lasten symmetrisch (a = 1,5 m, L = 6 m): A = B = F, zwischen den Lasten V = 0 und M = F · a', () => {
    const F = 12, a = 1.5, L = 6;
    const t = berechneTraeger({ L, pointLoads: [{ F, x: a }, { F, x: L - a }], udls: [] });
    nah(t.A, F, 1e-9);
    nah(t.B, F, 1e-9);
    for (const x of [a + 0.01, L / 2, L - a - 0.01]) {
        nah(t.schnitt(x).Q, 0, 1e-9);
        nah(t.schnitt(x).M, F * a, 1e-9);
    }
    nah(extremwerte(t, 0, L).maxM, F * a, 1e-6);
});

test('Gleichlast und Einzellast in Feldmitte überlagert: M = q · L²/8 + F · L/4 (L = 5, q = 4, F = 10 → 25 kNm)', () => {
    const t = berechneTraeger({ L: 5, pointLoads: [{ F: 10, x: 2.5 }], udls: [{ q: 4, start: 0, end: 5 }] });
    nah(t.A, 15, 1e-9);
    const f = feldmomentBeiVNull(t, 5);
    nah(f.x0, 2.5, 1e-6);                          // V springt unter der Last über null
    nah(f.M, 4 * 25 / 8 + 10 * 5 / 4, 1e-6);
});

test('Streckenlast ohne Länge (Ende ≤ Anfang) wird ignoriert', () => {
    const t = berechneTraeger({ L: 5, pointLoads: [], udls: [{ q: 10, start: 3, end: 2 }] });
    nah(t.A, 0);
    nah(t.B, 0);
    nah(t.schnitt(4).M, 0);
    nah(t.schnitt(4).Q, 0);
});

test('Kraftzerlegung an den Hauptachsen liefert die richtigen Vorzeichen', () => {
    const right = zerlegeKraft(10, 0);
    nah(right.horizontal, 10);
    nah(right.vertical, 0);

    const down = zerlegeKraft(10, 90);
    nah(down.horizontal, 0);
    nah(down.vertical, 10);

    const left = zerlegeKraft(10, 180);
    nah(left.horizontal, -10);
    nah(left.vertical, 0);

    const up = zerlegeKraft(10, 270);
    nah(up.horizontal, 0);
    nah(up.vertical, -10);
});

test('Schräge Einzellast: Auflager und horizontale Reaktion erfüllen das Gleichgewicht', () => {
    const F = 10, alpha = 30, L = 10, x = 5;
    const components = zerlegeKraft(F, alpha);
    const t = berechneTraeger({
        L,
        pointLoads: [{ F: components.vertical, x }],
        udls: []
    });
    const horizontalReactionA = -components.horizontal;

    nah(t.A, 2.5);
    nah(t.B, 2.5);
    nah(horizontalReactionA, -8.660254, 0.00001);
    nah(t.A + t.B, components.vertical);
    nah(t.schnitt(x).M, components.vertical * x / 2);
});

test('Schräge Einzellast nach oben erzeugt negative Vertikalreaktionen', () => {
    const components = zerlegeKraft(8, 270);
    const t = berechneTraeger({
        L: 8,
        pointLoads: [{ F: components.vertical, x: 4 }],
        udls: []
    });

    nah(components.vertical, -8);
    nah(t.A, -4);
    nah(t.B, -4);
    // Gleichgewicht ΣV = 0: Auflagerkräfte (nach oben positiv) = Lastkomponente (nach unten positiv)
    nah(t.A + t.B - components.vertical, 0);
});

test('Eingabegrenzen sind inklusiv und weisen ungültige Werte zurück', () => {
    assert.equal(istImWertebereich(1, 1, 30), true);
    assert.equal(istImWertebereich('30', 1, 30), true);
    assert.equal(istImWertebereich(0.99, 1, 30), false);
    assert.equal(istImWertebereich(30.01, 1, 30), false);
    assert.equal(istImWertebereich('', 0, 100000), false);
    assert.equal(istImWertebereich('NaN', 0, 100000), false);
});

test('M_max-Übergabe von Modul 4 nach Modul 6 rundet und lehnt ungültige Werte ab', () => {
    assert.equal(momentParameterwert(74.144), 74.14);
    assert.equal(momentParameterwert(0), 0);
    assert.equal(momentParameterwert(null), null);
    assert.equal(momentParameterwert(''), null);
    assert.equal(momentParameterwert('unbekannt'), null);
    assert.equal(momentParameterwert(-1), null);
});

test('Quiz-Punktestand zählt jeden Versuch, aber nur richtige Antworten als Punkt', () => {
    assert.deepEqual(erhoeheQuizPunktestand(2, 3, true), { punkte: 3, versuche: 4 });
    assert.deepEqual(erhoeheQuizPunktestand(2, 3, false), { punkte: 2, versuche: 4 });
});

test('Diagrammstellen: Querkraftsprünge an Auflager und Einzellast werden senkrecht abgebildet', () => {
    // Einzellast bewusst zwischen zwei Rasterpunkten (Raster 0,05 m), Kragarm links 1,13 m
    const L = 7, F = 18, a = 3.33;
    const t = berechneTraeger({ L, pointLoads: [{ F, x: a }], udls: [{ q: 4, start: -1.13, end: L }] });
    const xs = diagrammStellen(t, -1.13, L, 0.05);
    assert.ok(xs.every((x, i) => i === 0 || x > xs[i - 1]), 'Stellen aufsteigend und ohne Doppelte');
    assert.equal(xs[0], -1.13);
    assert.equal(xs[xs.length - 1], L);
    // An jeder Sprungstelle liegen zwei Punkte so dicht beieinander, dass der Sprung senkrecht erscheint
    for (const [stelle, sprung] of [[0, t.A], [a, -F]]) {
        const links = xs.filter(x => x < stelle).pop();
        const rechts = xs.find(x => x > stelle);
        assert.ok(rechts - links < 1e-4, `Punkte an x = ${stelle} liegen ${rechts - links} m auseinander`);
        nah(t.schnitt(rechts).Q - t.schnitt(links).Q, sprung, 0.01);
    }
});

// ---------- Durchlaufträger (Modul 7): Vergleich mit Tabellenwerten gleicher Stützweiten ----------
const dlt = (spans, loads) => berechneDurchlauftraeger({ spans, loads });

test('Zweifeldträger, Gleichlast auf beiden Feldern: A = C = 0,375·qL, B = 1,25·qL, M_B = −0,125·qL², M_F = 0,070·qL²', () => {
    const q = 10, L = 5;
    const t = dlt([L, L], [{ q }, { q }]);
    nah(t.auflager[0], 0.375 * q * L);
    nah(t.auflager[1], 1.25 * q * L);
    nah(t.auflager[2], 0.375 * q * L);
    nah(t.stuetzmomente[1], -0.125 * q * L * L);
    const f = feldmomente(t);
    nah(f[0].M, 0.0703 * q * L * L, 0.03);
    nah(f[0].x, 0.375 * L, 0.01);
});

test('Zweifeldträger, Gleichlast nur auf Feld 1: A = 0,4375·qL, B = 0,625·qL, C = −0,0625·qL (abhebend), M_B = −0,0625·qL²', () => {
    const q = 8, L = 4;
    const t = dlt([L, L], [{ q }, {}]);
    nah(t.auflager[0], 0.4375 * q * L);
    nah(t.auflager[1], 0.625 * q * L);
    nah(t.auflager[2], -0.0625 * q * L);
    nah(t.stuetzmomente[1], -0.0625 * q * L * L);
});

test('Zweifeldträger, Einzellast in jeder Feldmitte: A = 0,3125·F, B = 1,375·F, M_B = −0,1875·F·L, M_F = 0,156·F·L', () => {
    const F = 20, L = 6;
    const t = dlt([L, L], [{ F, a: L / 2 }, { F, a: L / 2 }]);
    nah(t.auflager[0], 0.3125 * F);
    nah(t.auflager[1], 1.375 * F);
    nah(t.stuetzmomente[1], -0.1875 * F * L);
    nah(feldmomente(t)[0].M, 0.15625 * F * L);
});

test('Dreifeldträger, Gleichlast auf allen Feldern: A = 0,4·qL, B = 1,1·qL, M_B = −0,1·qL², M_F1 = 0,08·qL², M_F2 = 0,025·qL²', () => {
    const q = 12, L = 4;
    const t = dlt([L, L, L], [{ q }, { q }, { q }]);
    nah(t.auflager[0], 0.4 * q * L);
    nah(t.auflager[1], 1.1 * q * L);
    nah(t.auflager[2], 1.1 * q * L);
    nah(t.auflager[3], 0.4 * q * L);
    nah(t.stuetzmomente[1], -0.1 * q * L * L);
    nah(t.stuetzmomente[2], -0.1 * q * L * L);
    const f = feldmomente(t);
    nah(f[0].M, 0.08 * q * L * L, 0.03);
    nah(f[1].M, 0.025 * q * L * L, 0.03);
});

test('Dreifeldträger, Einzellast in jeder Feldmitte: A = 0,35·F, B = 1,15·F, M_B = −0,15·F·L, M_F1 = 0,175·F·L, M_F2 = 0,1·F·L', () => {
    const F = 15, L = 5;
    const t = dlt([L, L, L], [{ F, a: 2.5 }, { F, a: 2.5 }, { F, a: 2.5 }]);
    nah(t.auflager[0], 0.35 * F);
    nah(t.auflager[1], 1.15 * F);
    nah(t.stuetzmomente[1], -0.15 * F * L);
    const f = feldmomente(t);
    nah(f[0].M, 0.175 * F * L);
    nah(f[1].M, 0.1 * F * L);
});

test('Durchlaufträger mit eigenen Werten: Gleichgewicht und Übergang zum Einfeldträger', () => {
    // ungleiche Stützweiten, gemischte Lasten
    const t = dlt([4, 6.5, 3], [{ q: 5, F: 12, a: 1.5 }, { q: 8 }, { F: 20, a: 2 }]);
    nah(t.auflager.reduce((a, b) => a + b, 0), t.totalLoad);   // ΣV = 0
    // ΣM um A = 0: Auflagerkräfte · Abstand = Lasten · Abstand
    const mR = t.auflager.reduce((s, R, i) => s + R * t.X[i], 0);
    const mL = 5 * 4 * 2 + 12 * 1.5 + 8 * 6.5 * (4 + 3.25) + 20 * (10.5 + 2);
    nah(mR, mL);
    // Momente an den Endauflagern null, Stützmomente stetig
    nah(t.schnitt(1e-6).M, 0);
    nah(t.schnitt(t.L).M, 0);
    nah(t.schnitt(4 - 1e-6).M, t.stuetzmomente[1]);
    nah(t.schnitt(4 + 1e-6).M, t.stuetzmomente[1]);
    // Ein Feld allein entspricht dem Einfeldträger aus berechneTraeger
    const e = dlt([7], [{ q: 3, F: 10, a: 2 }]);
    const ref = berechneTraeger({ L: 7, pointLoads: [{ F: 10, x: 2 }], udls: [{ q: 3, start: 0, end: 7 }] });
    nah(e.auflager[0], ref.A);
    nah(e.auflager[1], ref.B);
    nah(e.schnitt(3.3).M, ref.schnitt(3.3).M);
});

test('Biegelinie Einfeldträger mit Gleichlast: max w · EI = 5/384 · q · L⁴ in Feldmitte', () => {
    const q = 10, L = 5;
    const bl = biegelinie(berechneDurchlauftraeger({ spans: [L], loads: [{ q }] }));
    nah(bl.max, 5 / 384 * q * L ** 4, 0.01);
    nah(bl.ws[150], bl.max, 1e-9);
});

test('Biegelinie Zweifeldträger mit Gleichlast: w = 0 über B, max w · EI = 0,00542 · q · L⁴', () => {
    const q = 10, L = 5;
    const bl = biegelinie(berechneDurchlauftraeger({ spans: [L, L], loads: [{ q }, { q }] }));
    nah(bl.ws[150] / bl.max, 0, 1e-3);           // bezogen auf die größte Durchbiegung
    nah(bl.max, 0.00542 * q * L ** 4, 0.1);
});

test('Biegelinie Dreifeldträger mit ungleichen Feldern: w = 0 an allen Zwischenauflagern', () => {
    const dlt = berechneDurchlauftraeger({ spans: [4, 6.5, 3], loads: [{ q: 5, F: 12, a: 1.5 }, { q: 8 }, { F: 20, a: 2 }] });
    const bl = biegelinie(dlt, 1350);
    [4, 10.5].forEach(X => nah(bl.ws[Math.round(X / dlt.L * 1350)] / bl.max, 0, 1e-3));
});

test('Momentennullpunkte Zweifeldträger mit Gleichlast bei 0,75 · L und 1,25 · L', () => {
    const L = 5;
    const p = momentenNullpunkte(berechneDurchlauftraeger({ spans: [L, L], loads: [{ q: 10 }, { q: 10 }] }));
    assert.equal(p.length, 2);
    nah(p[0], 0.75 * L, 0.01);
    nah(p[1], 1.25 * L, 0.01);
});

test('Modul 7, Schritt 6: Zahlen der Handrechnung (Zweifeldträger L = 5 m, q = 10 kN/m und Selbstkontrolle L = 4 m, q = 12 kN/m)', () => {
    [[5, 10, { A: 18.75, x0: 1.875, MF: 17.578, MB: -31.25, null0: 3.75 }],
     [4, 12, { A: 18, x0: 1.5, MF: 13.5, MB: -24, null0: 3 }]].forEach(([L, q, soll]) => {
        const t = berechneDurchlauftraeger({ spans: [L, L], loads: [{ q }, { q }] });
        const A = t.auflager[0];
        nah(A, soll.A);
        nah(A / q, soll.x0);                                   // V(x₀) = A − q · x₀ = 0
        nah(t.schnitt(soll.x0).Q, 0);
        nah(t.schnitt(soll.x0).M, soll.MF, 0.001);
        nah(A * L - q * L * L / 2, soll.MB);                   // Schnitt links von B
        nah(t.stuetzmomente[1], soll.MB);
        nah(momentenNullpunkte(t)[0], soll.null0, 0.01);
        // Querkraft links und rechts von B, links von C; Sprung bei B = Auflagerkraft B
        nah(t.schnitt(L - 1e-6).Q, A - q * L, 1e-3);
        nah(t.schnitt(L + 1e-6).Q, A - q * L + t.auflager[1], 1e-3);
        nah(t.schnitt(2 * L - 1e-6).Q, -A, 1e-3);
        // Flächenregel: Fläche unter V von x₀ bis B = M_B − max M_F
        nah(0.5 * (A - q * L) * (L - soll.x0), soll.MB - soll.MF, 0.001);
    });
});

// ---------- Lastannahme für Decken (Modul 3) ----------
test('Stahlbetondecke: g_k = Σ d · γ, q_k = Nutzlast + Trennwandzuschlag, 1-m-Streifen und q_d = 1,35 g + 1,5 q', () => {
    const r = berechneDeckenlast({
        schichten: [
            { name: 'Zementestrich', d: 0.05, gamma: 22 },
            { name: 'Trittschalldämmung', d: 0.03, gamma: 1 },
            { name: 'Stahlbetonplatte', d: 0.20, gamma: 25 },
            { name: 'Kalkzementputz', d: 0.015, gamma: 20 }
        ],
        nutzlast: 1.5, trennwand: 0.8
    });
    nah(r.gk, 1.1 + 0.03 + 5.0 + 0.3, 1e-9);
    nah(r.qk, 2.3, 1e-9);
    assert.equal(r.einzugsbreite, 1);
    nah(r.gStrecke, 6.43, 1e-9);
    nah(r.qStrecke, 2.3, 1e-9);
    nah(r.EdFlaeche, 1.35 * 6.43 + 1.5 * 2.3, 1e-9);
    nah(r.gdStrecke, 1.35 * 6.43, 1e-9);
    nah(r.qdStrecke, 1.5 * 2.3, 1e-9);
});

test('Holzbalkendecke: Balkeneigengewicht b · h · γ, Streckenlast = Flächenlast · e + Balken', () => {
    const r = berechneDeckenlast({
        schichten: [
            { name: 'Dielung', d: 0.024, gamma: 4.2 },
            { name: 'Gipskarton', d: 0.0125, gamma: 9 }
        ],
        balken: { b: 0.10, h: 0.22, gamma: 4.2, e: 0.625 },
        nutzlast: 1.5, trennwand: 0
    });
    nah(r.gBalkenStrecke, 0.0924, 1e-9);
    nah(r.gBalkenFlaeche, 0.0924 / 0.625, 1e-9);
    nah(r.gStrecke, (0.1008 + 0.1125) * 0.625 + 0.0924, 1e-9);
    nah(r.gStrecke, r.gk * 0.625, 1e-9);               // beide Rechenwege führen zum gleichen Ergebnis
    nah(r.qStrecke, 1.5 * 0.625, 1e-9);
});

test('Feste Flächenlast je Schicht und eigene Einzugsbreite', () => {
    const r = berechneDeckenlast({ schichten: [{ name: 'Belag', g: 0.5 }, { name: 'Platte', d: 0.16, gamma: 25 }], nutzlast: 2, breite: 2.5 });
    nah(r.gk, 4.5, 1e-9);
    nah(r.gStrecke, 11.25, 1e-9);
    nah(r.qStrecke, 5, 1e-9);
});

test('Tabellenwerte Lastannahme: Nutzlast A2 = 1,5, C1 = 3,0 kN/m², Trennwandzuschlag 0,8 / 1,2, Stahlbeton 25 kN/m³', () => {
    const nl = kat => NUTZLASTEN.find(n => n.kat === kat).qk;
    assert.equal(nl('A2'), 1.5);
    assert.equal(nl('C1'), 3.0);
    assert.deepEqual(TRENNWANDZUSCHLAEGE.map(t => t.wert), [0, 0.8, 1.2]);
    assert.equal(LAST_BAUSTOFFE.find(b => b.id === 'stahlbeton').gamma, 25);
    LAST_BAUSTOFFE.forEach(b => assert.ok(b.gamma > 0 || (b.flaeche >= 0 && b.dicke > 0), b.name));
    assert.equal(new Set(LAST_BAUSTOFFE.map(b => b.id)).size, LAST_BAUSTOFFE.length);
});

test('Holzbalkendecke: Dämmung zwischen den Balken zählt nur mit dem Gefachanteil (e − b) / e', () => {
    const balken = { b: 0.10, h: 0.22, gamma: 4.2, e: 0.625 };
    const r = berechneDeckenlast({
        schichten: [
            { name: 'Dielung', d: 0.024, gamma: 4.2, lage: 'oben' },
            { name: 'Mineralwolle', d: 0.12, gamma: 1.0, lage: 'zwischen' },
            { name: 'Gipskarton', d: 0.0125, gamma: 9, lage: 'unten' }
        ],
        balken, nutzlast: 1.5
    });
    nah(r.gefachanteil, 0.84, 1e-9);
    nah(r.schichten[1].faktor, 0.84, 1e-9);
    assert.equal(r.schichten[0].faktor, 1);
    nah(r.schichten[1].g, 0.12 * 1.0 * 0.84, 1e-9);
    nah(r.gk, 0.1008 + 0.1008 + 0.1125 + 0.0924 / 0.625, 1e-9);
    // je Balken: Gefachdämmung über die lichte Weite e − b, Balken über seine Breite b
    nah(r.gStrecke, (0.1008 + 0.1125) * 0.625 + 0.12 * 1.0 * (0.625 - 0.10) + 0.10 * 0.22 * 4.2, 1e-9);
});

test('Stahlbetondecke: Lage „zwischen“ hat ohne Balken keine Wirkung', () => {
    const r = berechneDeckenlast({ schichten: [{ name: 'Dämmung', d: 0.1, gamma: 1, lage: 'zwischen' }] });
    nah(r.gk, 0.1, 1e-9);
    assert.equal(r.gefachanteil, 1);
});

test('Gründach extensiv auf Stahlbetondecke: Substrat wassergesättigt, Vlies und Bewuchs als Flächenlast', () => {
    const katalog = id => LAST_BAUSTOFFE.find(b => b.id === id);
    const r = berechneDeckenlast({
        schichten: [
            { name: 'Vegetation', g: katalog('vegetation-extensiv').flaeche },
            { name: 'Substrat', d: 0.10, gamma: katalog('substrat-extensiv').gamma },
            { name: 'Filtervlies', g: katalog('filtervlies').flaeche },
            { name: 'Drainage', g: katalog('drainage-element').flaeche },
            { name: 'Stahlbeton', d: 0.20, gamma: 25 }
        ],
        nutzlast: NUTZLASTEN.find(n => n.kat === 'H').qk
    });
    nah(r.gk, 0.10 + 1.40 + 0.01 + 0.10 + 5.0, 1e-9);
    nah(r.qk, 0, 1e-9);
    assert.ok(NUTZLASTEN.find(n => n.kat === 'H').dach);
});

// Nachrechnung der Abschlussprüfung FOS Bautechnik 2026 (Hessen), Vorschlag B, Aufgabe 1.1:
// Decke über EG, 1-m-Streifen, Trennwandzuschlag 1,2 kN/m² → g_d = 7,965 kN/m, q_d = 4,05 kN/m
test('Prüfung 2026 B 1.1: g_k = 5,90, g_d = 7,965 und q_d = 4,05 kN/m', () => {
    const k = id => LAST_BAUSTOFFE.find(b => b.id === id);
    const r = berechneDeckenlast({
        schichten: [
            { name: 'Fertigparkett', d: 0.020, gamma: k('parkett').gamma },
            { name: 'Zementestrich', d: 0.045, gamma: k('zementestrich').gamma },
            { name: 'XPS', d: 0.050, gamma: k('xps').gamma },
            { name: 'Stahlbeton', d: 0.180, gamma: k('stahlbeton').gamma },
            { name: 'Kalkgipsputz', d: 0.015, gamma: k('kalkgipsputz').gamma }
        ],
        nutzlast: 1.5, trennwand: 1.2
    });
    nah(r.gStrecke, 5.90, 1e-9);
    nah(r.gdStrecke, 7.965, 1e-9);
    nah(r.qdStrecke, 4.05, 1e-9);
    nah(r.EdStrecke, 12.015, 1e-9);
});

// Abschlussprüfung 2026 A, Aufgabe 2.1 (Galerie): Stahlträger IPE 160 im Abstand 62,5 cm,
// Siebdruckplatte als Flächenlast, Kunststoffboden 1,5 cm – Balkeneigengewicht aus der Profiltabelle
test('Stahlträger: Eigengewicht g je m aus der Profiltabelle statt b · h · γ', () => {
    const k = id => LAST_BAUSTOFFE.find(b => b.id === id);
    const r = berechneDeckenlast({
        schichten: [
            { name: 'Kunststoffboden', d: 0.015, gamma: k('kunststoffboden').gamma },
            { name: 'Siebdruckplatte', g: k('siebdruckplatte').flaeche }
        ],
        balken: { b: 0.082, h: 0.16, g: 0.158, e: 0.625 },
        nutzlast: 4.0
    });
    nah(r.gBalkenStrecke, 0.158, 1e-9);
    nah(r.gBalkenFlaeche, 0.158 / 0.625, 1e-9);
    nah(r.gk, 0.225 + 0.163 + 0.2528, 1e-9);
    nah(r.gdFlaeche, 1.35 * r.gk, 1e-9);
});

// ---------- Übungsmodus Schnittgrößen (Modul 4) ----------
// Abschlussprüfung FOS Bautechnik 2026 (Hessen), Vorschlag B, Aufgaben 1.3 und 1.4:
// Einfeldträger l_eff = 3,69 m, g_d + q_d = 12,015 kN/m → A = B = 22,168 kN, M_F = 20,45 kNm in Feldmitte
test('Prüfung 2026 B: A_Ed,V = B_Ed,V = 22,168 kN, M_Ed,F = 20,45 kNm bei x₀ = l/2', () => {
    const t = berechneTraeger({ L: 3.69, pointLoads: [], udls: [{ q: 12.015, start: 0, end: 3.69 }] });
    nah(t.A, 22.168, 0.001);
    nah(t.B, 22.168, 0.001);
    const f = feldmomentBeiVNull(t, 3.69);
    nah(f.x0, 1.845, 1e-6);
    nah(f.M, 20.450, 0.001);
});

// ---------- Übergaben Modul 3 → 4 → 6 (Kette der Abschlussprüfung 2026 B) ----------
// Decke aus Modul 3 → Bemessungswerte nach Modul 4 → M_Ed nach Modul 6. Jede Übergabe wird über die
// Adresse (Link) gemacht; geprüft wird, dass dieselben Zahlen ankommen und richtig gekennzeichnet sind.
test('Übergabe Modul 3 → 4 → 6: Prüfung 2026 B, g_d = 7,965, q_d = 4,05 kN/m, l = 3,69 m → M_Ed = 20,45 kNm', () => {
    const k = id => LAST_BAUSTOFFE.find(b => b.id === id);
    const last = berechneDeckenlast({
        schichten: [
            { name: 'Fertigparkett', d: 0.020, gamma: k('parkett').gamma },
            { name: 'Zementestrich', d: 0.045, gamma: k('zementestrich').gamma },
            { name: 'XPS', d: 0.050, gamma: k('xps').gamma },
            { name: 'Stahlbeton', d: 0.180, gamma: k('stahlbeton').gamma },
            { name: 'Kalkgipsputz', d: 0.015, gamma: k('kalkgipsputz').gamma }
        ],
        nutzlast: 1.5, trennwand: 1.2
    });
    // Modul 3 → 4
    const link4 = linkModul4AusModul3(last, 3.69);
    assert.equal(link4, 'modul-4-statik-einfeldtraeger.html?g=7.965&q=4.05&L=3.69&gk=5.9&qk=2.7&bem=1');
    const u = leseLastenAusModul3(link4.slice(link4.indexOf('?')));
    assert.deepEqual(u, { g: 7.965, q: 4.05, L: 3.69, gk: 5.9, qk: 2.7, bem: true });
    // Modul 4 rechnet mit q₁ = g_d und q₂ = q_d über die ganze Stützweite
    const t = berechneTraeger({ L: u.L, pointLoads: [], udls: [{ q: u.g, start: 0, end: u.L }, { q: u.q, start: 0, end: u.L }] });
    nah(t.A, 22.168, 0.001);
    const { maxM } = extremwerte(t, 0, u.L, 0.01);
    nah(maxM, 20.450, 0.001);
    // Modul 4 → 6: |M|max auf 2 Nachkommastellen, Kennzeichen Ed = 1 nur bei Bemessungswerten
    const link6 = linkModul6AusModul4(maxM, u.bem);
    assert.equal(link6, 'modul-6-spannungsnachweis.html?M=20.45&Ed=1');
    assert.deepEqual(leseMomentAusModul4(link6.slice(link6.indexOf('?'))), { M: 20.45, ed: true });
    // charakteristische Lasten → ohne Ed; negatives Moment (Kragarm) wird als Betrag übergeben
    assert.equal(linkModul6AusModul4(-46.875, false), 'modul-6-spannungsnachweis.html?M=46.88');
    assert.deepEqual(leseMomentAusModul4('?M=46.88'), { M: 46.88, ed: false });
    // Modul 6 mit dem übergebenen Moment: C24 10/20 cm, KLED mittel → σ_Ed = 20,45 / 666,67 cm³ = 30,68 N/mm² > 14,77 N/mm²
    const sigma = biegespannung(20.45, querschnittswerte('rechteck', { b: 10, h: 20 }).W);
    nah(sigma, 30.675, 1e-9);
    assert.ok(sigma > bemessungsfestigkeit(werkstoff('c24'), kmod('mittel')));
});

test('Übergabe Modul 3 → 4: ungültige oder fehlende Werte werden verworfen (Modul 4 bleibt unverändert)', () => {
    assert.equal(leseLastenAusModul3(''), null);                       // ohne Übergabe
    assert.equal(leseLastenAusModul3('?L=5'), null);                   // ohne Lasten
    assert.equal(leseLastenAusModul3('?g=5&q=2'), null);               // L fehlt
    assert.equal(leseLastenAusModul3('?g=5&q=2&L=0.5'), null);         // L < 1 m
    assert.equal(leseLastenAusModul3('?g=-1&q=2&L=4'), null);          // negative Last
    assert.equal(leseLastenAusModul3('?g=abc&L=4'), null);
    // nur g: q = 0; ohne bem = charakteristisch; gk/qk fehlen → NaN (keine Herkunftsangabe)
    const u = leseLastenAusModul3('?g=5&L=4');
    assert.equal(u.q, 0);
    assert.equal(u.bem, false);
    assert.ok(Number.isNaN(u.gk));
    // Modul 6 ohne oder mit falschem Moment
    assert.deepEqual(leseMomentAusModul4(''), { M: null, ed: false });
    assert.deepEqual(leseMomentAusModul4('?M=-3&Ed=1'), { M: null, ed: true });
});

// Vorschlag A, Aufgabe 2.3: Kragarm links 2,08 m, Feld 6,25 m, E_d = 9,151 kN/m
test('Prüfung 2026 A: Kragarm links – A_Ed,V = 50,798 kN, B_Ed,V = 25,430 kN, Feldmoment bei V = 0', () => {
    const q = 9.151;
    const t = berechneTraeger({ L: 6.25, pointLoads: [], udls: [{ q, start: -2.08, end: 6.25 }] });
    nah(t.A, 50.798, 0.001);
    nah(t.B, 25.430, 0.001);
    const f = feldmomentBeiVNull(t, 6.25);
    const x0 = t.A / q - 2.08;                                    // V(x) = A − q · (x + 2,08) = 0
    nah(f.x0, x0, 1e-6);
    nah(f.M, t.A * x0 - q * (x0 + 2.08) ** 2 / 2, 1e-6);
});

test('Feldmoment bei V = 0 liegt bei zwei Einzellasten genau unter der Last, an der V das Vorzeichen wechselt', () => {
    const t = berechneTraeger({ L: 6, pointLoads: [{ F: 30, x: 2 }, { F: 10, x: 4 }], udls: [] });
    const f = feldmomentBeiVNull(t, 6);
    assert.equal(f.x0, 2);
    nah(f.M, t.A * 2, 1e-9);
});

test('Eingaben prüfen: 2 % Toleranz, mindestens 0,05, Dezimalkomma erlaubt', () => {
    assert.ok(pruefeWert(22.0, 22.168));
    assert.ok(pruefeWert('22,1', 22.168));
    assert.ok(!pruefeWert(21.5, 22.168));
    assert.ok(pruefeWert(0.04, 0));
    assert.ok(!pruefeWert('', 1));
    assert.ok(!pruefeWert('abc', 1));
    // leere Eingabe ist nie richtig, auch wenn das Ergebnis 0 ist (Number('') wäre 0)
    assert.ok(!pruefeWert('', 0));
    assert.ok(!pruefeWert('   ', 0));
    assert.ok(!pruefeWert(null, 0));
    assert.ok(pruefeWert(' 2,5 ', 2.5));
    // Ausnahmen: Modul 1 (3 %, mindestens 1,5) und Modul 2 (3 %, mindestens 0,15 m)
    assert.ok(pruefeWert('41,4', 40, 0.03, 1.5) && !pruefeWert('41,6', 40, 0.03, 1.5));   // 1,5 > 3 % von 40 = 1,2
    assert.ok(pruefeWert('100', 103, 0.03, 1.5) && !pruefeWert('99,8', 103, 0.03, 1.5));  // 3 % von 103 = 3,09
    assert.ok(pruefeWert('2,15', 2.0, 0.03, 0.15) && !pruefeWert('2,2', 2.0, 0.03, 0.15));
});

test('Aufgabengenerator: 400 Aufgaben aller Arten sind lösbar und im Gleichgewicht', () => {
    let seed = 12345;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    const arten = new Set();
    for (let i = 0; i < 400; i++) {
        const a = erzeugeTraegerAufgabe(rnd);
        arten.add(a.typ);
        assert.ok(a.L >= 3 && a.L <= 8, `L = ${a.L}`);
        assert.ok(a.x0 > 0 && a.x0 < a.L, `x₀ = ${a.x0}`);
        assert.ok(a.MF > 0 && a.A > 0 && a.B > 0);
        nah(a.A + a.B, a.traeger.totalLoad, 1e-9);
        a.pointLoads.forEach(p => assert.ok(p.x > 0 && p.x < a.L));
        // Das Feldmoment ist das größte Moment im Feld
        const { maxM } = extremwerte(a.traeger, 0, a.L, 0.001);
        assert.ok(a.MF >= maxM - 1e-6, `${a.typ}: M_F = ${a.MF}, max M = ${maxM}`);
    }
    assert.deepEqual([...arten].sort(), [...TRAEGER_AUFGABENARTEN].sort());
});

// ---------- Befunde aus der Prüfung vom 10.11.2026 (ROADMAP.md, Abschnitt „Fundament“) ----------

test('Durchlaufträger: Einzellast genau auf einem Auflager geht ganz in dieses Auflager (a = 0 und a = L)', () => {
    // Zweifeldträger 5 m + 5 m, F = 20 kN genau auf B – einmal als a = L in Feld 1, einmal als a = 0 in Feld 2
    for (const loads of [[{ F: 20, a: 5 }, {}], [{}, { F: 20, a: 0 }]]) {
        const t = dlt([5, 5], loads);
        nah(t.auflager[0], 0);
        nah(t.auflager[1], 20);
        nah(t.auflager[2], 0);
        nah(t.stuetzmomente[1], 0);
    }
    // zusätzlich q = 10 kN/m auf beiden Feldern: B = 1,25 · 10 · 5 + 20 = 82,5 kN, Summe = Gesamtlast 120 kN
    const t = dlt([5, 5], [{ q: 10, F: 20, a: 5 }, { q: 10 }]);
    nah(t.auflager[0], 18.75);
    nah(t.auflager[1], 82.5);
    nah(t.auflager[2], 18.75);
    nah(t.auflager.reduce((a, b) => a + b, 0), t.totalLoad);
    // Last auf dem Endauflager: A bzw. C trägt sie allein
    nah(dlt([5, 5], [{ F: 20, a: 0 }, {}]).auflager[0], 20);
    nah(dlt([5, 5], [{}, { F: 20, a: 5 }]).auflager[2], 20);
});

test('Durchlaufträger: Summe der Auflagerkräfte = Gesamtlast für jede Laststellung von 0 bis L', () => {
    for (let a = 0; a <= 4.0001; a += 0.25) {
        const t = dlt([4, 6.5, 3], [{ q: 5, F: 12, a }, { q: 8, F: 7, a: 6.5 }, { F: 20, a: Math.min(a, 3) }]);
        nah(t.auflager.reduce((s, R) => s + R, 0), t.totalLoad, 1e-9);
    }
});

test('Hebelgesetz: Gleichgewicht nur bei m₁ · l₁ = m₂ · l₂, auch bei kleinen Massen', () => {
    assert.equal(hebelVergleich(50, 3, 30, 5), 0);       // 150 kg·m = 150 kg·m
    assert.equal(hebelVergleich(15, 0.7, 3.5, 3), 0);    // 10,5 = 10,5 trotz Rechenungenauigkeit (0,7 · 15)
    assert.equal(hebelVergleich(5, 0.5, 5, 0.6), 1);     // 2,5 < 3,0: Seite 2 überwiegt (früher „Gleichgewicht“)
    assert.equal(hebelVergleich(15, 0.7, 20, 0.5), -1);  // 10,5 > 10,0: Seite 1 überwiegt (früher „Gleichgewicht“)
    // alle Reglerstellungen: Gleichgewicht genau dann, wenn die Produkte in ganzen kg·dm übereinstimmen
    for (let m1 = 5; m1 <= 100; m1 += 5) for (let m2 = 5; m2 <= 100; m2 += 5)
        for (let i = 5; i <= 50; i++) for (let j = 5; j <= 50; j++) {
            assert.equal(hebelVergleich(m1, i / 10, m2, j / 10) === 0, m1 * i === m2 * j, `${m1} kg · ${i / 10} m / ${m2} kg · ${j / 10} m`);
        }
});

// ---------- Modul 1: Kräfteaddition ----------

test('Kräfteaddition: F₁ = 80 kN / 30°, F₂ = 100 kN / 120° → F_R = 128,06 kN, φ = 81,34° (Startwerte Modul 1)', () => {
    const r = addiereKraefte(80, 30, 100, 120);
    nah(r.f1x, 69.28, 0.005);   // 80 · cos 30°
    nah(r.f1y, 40.00, 0.005);   // 80 · sin 30°
    nah(r.f2x, -50.00, 0.005);  // 100 · cos 120°
    nah(r.f2y, 86.60, 0.005);   // 100 · sin 120°
    nah(r.frx, 19.28, 0.005);
    nah(r.fry, 126.60, 0.005);
    nah(r.fr, 128.06, 0.005);   // √(19,28² + 126,60²)
    nah(r.ang, 81.34, 0.005);   // arctan(126,60 / 19,28)
});

test('Kräfteaddition: Winkel φ liegt immer zwischen 0° und 360° (alle Quadranten)', () => {
    nah(addiereKraefte(10, 0, 0, 0).ang, 0, 1e-9);
    nah(addiereKraefte(10, 180, 0, 0).ang, 180, 1e-9);
    nah(addiereKraefte(10, 225, 0, 0).ang, 225, 1e-9);
    nah(addiereKraefte(10, 330, 0, 0).ang, 330, 1e-9);
    nah(addiereKraefte(50, 0, 50, 180).fr, 0, 1e-9);   // entgegengesetzt gleich groß: F_R = 0
});

test('Winkelabstand: 359,5° ≙ 0° (0,5° Abstand), −30° ≙ 330°, 10° und 350° liegen 20° auseinander', () => {
    nah(winkelAbstand(359.5, 0), 0.5, 1e-9);
    nah(winkelAbstand(0, 359.5), 0.5, 1e-9);
    nah(winkelAbstand(-30, 330), 0, 1e-9);
    nah(winkelAbstand(10, 350), 20, 1e-9);
    nah(winkelAbstand(90, 270), 180, 1e-9);
});

test('Schräge Last auf Fläche: F = 20 kN, β = 25° → F_y = 18,13 kN, F_x = 8,45 kN; β = 0° und 90°', () => {
    const r = zerlegeSchraegeLast(20, 25);
    nah(r.Fy, 18.13, 0.005);   // 20 · cos 25°
    nah(r.Fx, 8.45, 0.005);    // 20 · sin 25°
    nah(zerlegeSchraegeLast(20, 0).Fx, 0, 1e-9);
    nah(zerlegeSchraegeLast(20, 90).Fy, 0, 1e-9);
});

// ---------- Modul 2: Hebelgesetz ----------

test('Hebelgesetz: 50 kg bei 3 m → F₁ = 0,4905 kN, M₁ = 1,4715 kNm; 30 kg bei 5 m → M₂ = 1,4715 kNm', () => {
    const r = hebelMomente(50, 3, 30, 5);
    nah(r.F1, 0.4905, 1e-9);   // 50 · 9,81 / 1000
    nah(r.M1, 1.4715, 1e-9);
    nah(r.F2, 0.2943, 1e-9);
    nah(r.M2, 1.4715, 1e-9);
});

test('Hebel-Übung: 2000 Aufgaben liegen auf dem Raster der Regler und sind mit der Lösung exakt im Gleichgewicht', () => {
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 2000; i++) {
        const a = erzeugeHebelAufgabe(rnd);
        for (const m of [a.m1, a.m2]) assert.ok(m >= 10 && m <= 100 && m % 5 === 0, `Masse ${m} kg nicht auf dem Regler`);
        for (const l of [a.l1, a.l2]) {
            assert.ok(l >= 0.5 && l <= 5, `Hebelarm ${l} m außerhalb`);
            nah(l * 10, Math.round(l * 10), 1e-9);
        }
        assert.notEqual(a.m1, a.m2);
        assert.equal(hebelVergleich(a.m1, a.l1, a.m2, a.l2), 0, JSON.stringify(a));
    }
});

// ---------- Modul 6: Querschnittswerte und Biegespannung ----------

test('Rechteck b/h = 20/40 cm: I = 106 666,7 cm⁴, W = 5333,3 cm³; σ bei 10 kNm = 1,875 N/mm²', () => {
    const r = querschnittswerte('rechteck', { b: 20, h: 40 });
    nah(r.I, 20 * 40 ** 3 / 12, 1e-6);   // 106 666,67
    nah(r.e, 20, 1e-12);
    nah(r.W, 5333.33, 0.01);             // b · h² / 6
    nah(biegespannung(10, r.W), 1.875, 1e-9);   // 10 · 10⁶ Nmm / 5 333 333 mm³
});

test('Kreis d = 20 cm: I = 7854,0 cm⁴, W = 785,4 cm³ (= π · d³ / 32)', () => {
    const r = querschnittswerte('kreis', { d: 20 });
    nah(r.I, 7853.98, 0.01);
    nah(r.W, 785.40, 0.01);
    nah(r.W, Math.PI * 20 ** 3 / 32, 1e-9);
});

test('I-Profil b = 15, h = 30, s = 1,0, t = 1,5 cm: I = (15 · 30³ − 14 · 27³) / 12 = 10 786,5 cm⁴, W = 719,1 cm³', () => {
    const r = querschnittswerte('iprofil', { b: 15, h: 30, s: 1, t: 1.5 });
    nah(r.I, 10786.5, 1e-9);
    nah(r.W, 719.1, 1e-9);
    // Ohne Aussparung (s = b) entspricht das I-Profil dem Rechteck
    nah(querschnittswerte('iprofil', { b: 15, h: 30, s: 15, t: 1.5 }).I, querschnittswerte('rechteck', { b: 15, h: 30 }).I, 1e-9);
    nah(biegespannung(5, 0), 0, 0);   // kein Querschnitt: keine Division durch null
});

// ---------- Modul 4: Feld- und Stützmomente mit Vorzeichen ----------

test('Doppel-Kragarm (Szenario Modul 4): M_A = M_B = −46,875 kNm, Feldmoment −9,375 kNm bei x₀ = 5 m', () => {
    // L = 10 m, Kragarme je 2,5 m, q = 3 kN/m über alles, F = 15 kN an beiden Kragarmenden
    const t = berechneTraeger({ L: 10, pointLoads: [{ F: 15, x: -2.5 }, { F: 15, x: 12.5 }], udls: [{ q: 3, start: -2.5, end: 12.5 }] });
    const m = momenteEinfeldtraeger(t, 10, -2.5, 12.5);
    nah(m.MA, -(15 * 2.5 + 3 * 2.5 ** 2 / 2), 1e-9);   // −46,875
    nah(m.MB, -46.875, 1e-9);
    nah(m.feld.x0, 5, 1e-6);
    nah(m.feld.M, -46.875 + 3 * 10 ** 2 / 8, 1e-9);    // Stützmoment + q · L² / 8 = −9,375
    nah(Math.abs(m.maxAbs.M), 46.875, 1e-9);
});

test('Einfeldträger ohne Kragarm: Stützmomente null, Feldmoment = q · L² / 8 bei L / 2', () => {
    const t = berechneTraeger({ L: 10, pointLoads: [], udls: [{ q: 4, start: 0, end: 10 }] });
    const m = momenteEinfeldtraeger(t, 10, 0, 10);
    assert.equal(m.MA, 0);
    assert.equal(m.MB, 0);
    nah(m.feld.x0, 5, 1e-6);
    nah(m.feld.M, 50, 1e-9);
});

test('Nur Kragarm belastet: kein Nulldurchgang von V im Feld, Stützmoment M_A = −F · a', () => {
    const t = berechneTraeger({ L: 6, pointLoads: [{ F: 10, x: -2 }], udls: [] });
    const m = momenteEinfeldtraeger(t, 6, -2, 6);
    assert.equal(m.feld, null);
    nah(m.MA, -20, 1e-9);
    assert.equal(m.MB, 0);
});

// ---------- Modul 6: Bemessung nach Eurocode ----------

const werkstoff = id => WERKSTOFFE_EC.find(w => w.id === id);
const kmod = id => KMOD.find(k => k.id === id).kmod;

test('Kennwerte Eurocode: C24 / GL24h f_m,k = 24, γ_M = 1,3; S235 f_y = 235, S355 f_y = 355, γ_M0 = 1,0; k_mod 0,6 … 1,1', () => {
    assert.deepEqual([werkstoff('c24').fk, werkstoff('c24').gammaM], [24, 1.3]);
    assert.deepEqual([werkstoff('gl24h').fk, werkstoff('gl24h').gammaM], [24, 1.3]);
    assert.deepEqual([werkstoff('s235').fk, werkstoff('s235').gammaM], [235, 1.0]);
    assert.deepEqual([werkstoff('s355').fk, werkstoff('s355').gammaM], [355, 1.0]);
    assert.deepEqual(KMOD.map(k => k.kmod), [0.6, 0.7, 0.8, 0.9, 1.1]);
});

// ---------- weitere Referenzfälle Modul 1, 2 und 6 (Handrechnung) ----------
test('Kräfteaddition Sonderfälle: rechtwinklig 30 kN / 0° + 40 kN / 90° → 50 kN / 53,13°; gleiche Richtung addiert; Gegenkräfte heben sich auf', () => {
    const r = addiereKraefte(30, 0, 40, 90);
    nah(r.fr, 50, 1e-9);                                   // Pythagoras 3-4-5
    nah(r.ang, Math.atan(40 / 30) * 180 / Math.PI, 1e-9);  // 53,13°
    const g = addiereKraefte(20, 45, 30, 45);
    nah(g.fr, 50, 1e-9);
    nah(g.ang, 45, 1e-9);
    nah(addiereKraefte(25, 10, 25, 190).fr, 0, 1e-9);
    // III. Quadrant: 10 kN / 180° + 10 kN / 270° → 14,14 kN / 225°
    const q3 = addiereKraefte(10, 180, 10, 270);
    nah(q3.fr, 10 * Math.SQRT2, 1e-9);
    nah(q3.ang, 225, 1e-9);
});

test('Hebelgesetz: 40 kg · 1,5 m = 30 kg · 2,0 m ist im Gleichgewicht (M = 0,5886 kNm); F = m · g mit g = 9,81 m/s²', () => {
    assert.equal(hebelVergleich(40, 1.5, 30, 2.0), 0);
    assert.equal(hebelVergleich(40, 1.5, 30, 2.1), 1);   // Seite 2 überwiegt
    const h = hebelMomente(40, 1.5, 30, 2.0);
    nah(h.F1, 40 * 9.81 / 1000, 1e-12);                  // 0,3924 kN
    nah(h.M1, 0.5886, 1e-12);
    nah(h.M2, h.M1, 1e-12);
});

test('Spannungsnachweis zulässige Spannungen: Holz 10/20 cm, M = 5 kNm → σ = 7,50 N/mm² ≤ 10 N/mm² (75 %); Stahl-I 15/30, M = 30 kNm → 41,72 ≤ 140 N/mm²', () => {
    const holz = spannungsnachweis(biegespannung(5, querschnittswerte('rechteck', { b: 10, h: 20 }).W), 10);
    assert.equal(holz.sigma, 7.5);
    assert.ok(holz.erfuellt);
    nah(holz.ausnutzung, 75, 1e-9);
    const W = querschnittswerte('i', { b: 15, h: 30, s: 1.0, t: 1.5 }).W;   // 719,1 cm³
    const stahl = spannungsnachweis(biegespannung(30, W), 140);
    assert.equal(stahl.sigma, 41.72);
    assert.ok(stahl.erfuellt);
});

test('Bemessungsfestigkeit weitere Fälle: C24 ständig 0,6 · 24 / 1,3 = 11,08; GL24h kurz 0,9 · 24 / 1,3 = 16,62; S355 → 355 N/mm²', () => {
    nah(bemessungsfestigkeit(werkstoff('c24'), kmod('staendig')), 11.077, 0.001);
    nah(bemessungsfestigkeit(werkstoff('gl24h'), kmod('kurz')), 16.615, 0.001);
    nah(bemessungsfestigkeit(werkstoff('s355'), kmod('kurz')), 355, 1e-12);   // k_mod wirkt nur bei Holz
    // gleicher Balken, gleiches M_Ed: mit k_mod 0,6 (nur Eigengewicht) nicht erfüllt, mit 0,8 erfüllt
    const sigma = biegespannung(8, querschnittswerte('rechteck', { b: 10, h: 20 }).W);   // 12,00 N/mm²
    assert.ok(!spannungsnachweis(sigma, bemessungsfestigkeit(werkstoff('c24'), kmod('staendig'))).erfuellt);
    assert.ok(spannungsnachweis(sigma, bemessungsfestigkeit(werkstoff('c24'), kmod('mittel'))).erfuellt);
});

test('Bemessungsfestigkeit: C24, KLED mittel → f_m,d = 0,8 · 24 / 1,3 = 14,77 N/mm²; S235 → f_y,d = 235 N/mm²', () => {
    nah(bemessungsfestigkeit(werkstoff('c24'), kmod('mittel')), 14.77, 0.005);
    nah(bemessungsfestigkeit(werkstoff('c24'), kmod('staendig')), 11.08, 0.005);   // 0,6 · 24 / 1,3
    nah(bemessungsfestigkeit(werkstoff('gl24h'), kmod('kurz')), 16.62, 0.005);     // 0,9 · 24 / 1,3
    assert.equal(bemessungsfestigkeit(werkstoff('s235'), 0.8), 235);                 // k_mod gilt nur für Holz
    assert.equal(bemessungsfestigkeit(werkstoff('s355')), 355);
});

test('Nachweis nach Eurocode: Balken C24 10/20 cm, M_Ed = 9 kNm → σ_Ed = 13,50 N/mm² ≤ 14,77 N/mm², η = 91 %', () => {
    const W = querschnittswerte('rechteck', { b: 10, h: 20 }).W;   // 10 · 20² / 6 = 666,67 cm³
    nah(W, 666.67, 0.005);
    const sigma = biegespannung(9, W);
    nah(sigma, 13.5, 1e-9);
    const fd = bemessungsfestigkeit(werkstoff('c24'), kmod('mittel'));
    assert.ok(sigma <= fd);
    nah(sigma / fd, 0.914, 0.001);
});

test('Spannungsnachweis mit den angezeigten Werten: 14,77 ≤ 14,77 ist erfüllt, Ausnutzung passt dazu (ROADMAP 13)', () => {
    const fd = bemessungsfestigkeit(werkstoff('c24'), kmod('mittel'));   // 14,769… N/mm²
    const knapp = spannungsnachweis(14.774, fd);                          // beide werden als 14,77 angezeigt
    assert.equal(knapp.sigma, 14.77);
    assert.equal(knapp.grenz, 14.77);
    assert.equal(knapp.erfuellt, true);
    nah(knapp.ausnutzung, 100, 1e-9);
    const drueber = spannungsnachweis(14.776, fd);                        // 14,78 > 14,77
    assert.equal(drueber.erfuellt, false);
    assert.ok(drueber.ausnutzung > 100);
    assert.equal(spannungsnachweis(1.005, 2).sigma, 1.01);                // kaufmännisch gerundet wie fmt()
    nah(spannungsnachweis(13.5, fd).ausnutzung, 91.40, 0.005);            // 13,50 / 14,77
    assert.equal(spannungsnachweis(5, 0).ausnutzung, 0);
});

test('Übungsmoment Modul 6: Raster 0,5 kNm, Ausnutzung nie zwischen 97 % und 103 %, mal erfüllt, mal nicht (ROADMAP 13)', () => {
    let seed = 77;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    let erfuellt = 0, nicht = 0;
    for (let i = 0; i < 2000; i++) {
        const W = 50 + rnd() * 3000;                     // cm³
        const grenz = [10, 11, 14.77, 16.62, 140, 235, 355][i % 7];
        const M = uebungsmomentSpannung(W, grenz, rnd);
        assert.ok(M >= 0.5 && Math.abs(M * 2 - Math.round(M * 2)) < 1e-9, `M = ${M}`);
        const n = spannungsnachweis(biegespannung(M, W), grenz);
        assert.ok(n.ausnutzung < 97 || n.ausnutzung > 103, `η = ${n.ausnutzung} % (W = ${W}, Grenzwert ${grenz})`);
        if (n.erfuellt) erfuellt++; else nicht++;
    }
    assert.ok(erfuellt > 400 && nicht > 400, `erfüllt ${erfuellt}, nicht erfüllt ${nicht}`);
});

test('Aufgabengenerator, zwei Einzellasten: V zwischen den Lasten nie (fast) null, x₀ eindeutig (ROADMAP 12)', () => {
    let seed = 2024;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    for (let i = 0; i < 300; i++) {
        const a = erzeugeTraegerAufgabe(rnd, 'zwei-einzellasten');
        const vMitte = a.traeger.schnitt((a.pointLoads[0].x + a.pointLoads[1].x) / 2).Q;
        assert.ok(Math.abs(vMitte) >= 0.5, `V zwischen den Lasten = ${vMitte} kN`);
    }
});

test('Rechenweg mit Zahlen: Mischlast – Auflager aus ΣM, x₀ aus V(s) − q · (x − s) = 0, M_F aus den Anteilen', () => {
    // L = 10 m, q₁ = 5 kN/m (0 … 5 m), q₂ = 3 kN/m (5 … 10 m), F₁ = 15 kN bei 2 m, F₂ = 10 kN bei 7 m
    const r = rechenwegEinfeldtraeger({
        L: 10,
        pointLoads: [{ F: 15, x: 2 }, { F: 10, x: 7 }],
        udls: [{ q: 5, start: 0, end: 5 }, { q: 3, start: 5, end: 10 }]
    });
    nah(r.A, 37.5, 1e-9);
    nah(r.B, 27.5, 1e-9);
    nah(r.summe, 65, 1e-9);
    // Momentensummen der Resultierenden ergeben die Auflagerkräfte
    nah(r.lasten.reduce((s, l) => s + l.R * (10 - l.xs), 0) / 10, r.A, 1e-9);
    nah(r.lasten.reduce((s, l) => s + l.R * l.xs, 0) / 10, r.B, 1e-9);
    assert.equal(r.feld.art, 'strecke');
    assert.equal(r.feld.s, 2);
    assert.equal(r.feld.e, 5);
    nah(r.feld.Vs, 12.5, 1e-9);                 // 37,5 − 15 − 5 · 2
    assert.equal(r.feld.qAbschnitt, 5);
    nah(r.feld.x0, 4.5, 1e-12);                  // 2 + 12,5 / 5, ohne Rundungsrest
    nah(r.feld.M, 80.625, 1e-9);
    nah(r.feld.mTerme.reduce((s, t) => s + t.beitrag, 0), 80.625, 1e-9);   // 37,5 · 4,5 − 15 · 2,5 − 5 · 4,5 · 2,25
    assert.equal(r.MA.M, 0);
    assert.equal(r.MB.M, 0);
});

test('Rechenweg mit Zahlen: Kragarm links und rechts – Stützmomente aus den Kragarmlasten', () => {
    const system = {
        L: 6,
        pointLoads: [{ F: 10, x: -1.5 }, { F: 4, x: 7 }],
        udls: [{ q: 3, start: -2, end: 8 }]
    };
    const r = rechenwegEinfeldtraeger(system);
    const t = berechneTraeger(system);
    nah(r.MA.M, -(10 * 1.5 + 3 * 2 * 1), 1e-9);  // −21 kNm
    nah(r.MA.M, t.schnitt(0).M, 1e-9);
    nah(r.MB.M, -(4 * 1 + 3 * 2 * 1), 1e-9);     // −10 kNm
    nah(r.MB.M, t.schnitt(6).M, 1e-9);
    assert.ok(r.feld);
    nah(r.feld.M, t.schnitt(r.feld.x0).M, 1e-9);
    nah(t.schnitt(r.feld.x0 - 1e-6).Q, 0, 1e-4);   // V(x₀) = 0
});

test('Rechenweg mit Zahlen: Sprung über null an einer Einzellast und V = 0 zwischen zwei gleichen Lasten', () => {
    const r = rechenwegEinfeldtraeger({ L: 8, pointLoads: [{ F: 30, x: 3 }], udls: [] });
    assert.equal(r.feld.art, 'sprung');
    assert.equal(r.feld.x0, 3);
    nah(r.feld.Vlinks, 30 * 5 / 8, 1e-9);
    nah(r.feld.Vrechts, -30 * 3 / 8, 1e-9);
    assert.equal(r.feld.nullBis, undefined);
    const p = rechenwegEinfeldtraeger({ L: 8, pointLoads: [{ F: 20, x: 3 }, { F: 20, x: 5 }], udls: [] });
    assert.equal(p.feld.art, 'sprung');
    assert.equal(p.feld.x0, 3);
    assert.equal(p.feld.nullBis, 5);
    nah(p.feld.M, 60, 1e-9);
    // Streckenlast mit Länge null wird ignoriert, Index der übrigen bleibt erhalten
    const z = rechenwegEinfeldtraeger({ L: 4, pointLoads: [], udls: [{ q: 2, start: 1, end: 1 }, { q: 4, start: 0, end: 4 }] });
    assert.deepEqual(z.lasten.map(l => l.index), [1]);
    nah(z.feld.x0, 2, 1e-12);
});

test('Wirkungswinkel von Hand: Hilfswinkel und Quadrant ergeben denselben Winkel wie atan2 (Modul 1)', () => {
    const r = winkelAusKomponenten(-30, 40);                 // II. Quadrant
    assert.equal(r.quadrant, 2);
    nah(r.hilfswinkel, 53.13, 0.01);                          // arctan(40 / 30)
    nah(r.phi, 126.87, 0.01);                                 // 180° − 53,13°
    assert.equal(winkelAusKomponenten(0, 0), null);
    assert.equal(winkelAusKomponenten(5, 0).phi, 0);
    assert.equal(winkelAusKomponenten(0, 5).phi, 90);
    assert.equal(winkelAusKomponenten(-5, 0).phi, 180);
    assert.equal(winkelAusKomponenten(0, -5).phi, 270);
    for (let a1 = 0; a1 < 360; a1 += 17) {
        for (let a2 = 0; a2 < 360; a2 += 23) {
            const k = addiereKraefte(50, a1, 80, a2);
            const w = winkelAusKomponenten(k.frx, k.fry);
            if (w) assert.ok(winkelAbstand(w.phi, k.ang) < 1e-9, `α₁ = ${a1}°, α₂ = ${a2}°`);
        }
    }
});

// ================= Modul 8: Prüfungsaufgaben =================

test('Zufallsgenerator mit Startwert: gleiche Folge bei gleichem Startwert, Werte zwischen 0 und 1', () => {
    const a = zufallsgenerator(42), b = zufallsgenerator(42), c = zufallsgenerator(43);
    const fa = Array.from({ length: 50 }, a), fb = Array.from({ length: 50 }, b), fc = Array.from({ length: 50 }, c);
    assert.deepEqual(fa, fb);
    assert.notDeepEqual(fa, fc);
    assert.ok(fa.every(z => z >= 0 && z < 1));
});

test('Aufgabencode: alle Einstellungen und Startwerte kommen unverändert zurück, Tippfehler fallen auf', () => {
    const rnd = zufallsgenerator(5);
    for (const teil of PRUEFUNG_TEILE) for (const deckenart of PRUEFUNG_DECKEN) for (const regel of PRUEFUNG_REGELN) {
        for (const seed of [0, 1, 931, CODE_STARTWERTE - 1, Math.floor(rnd() * CODE_STARTWERTE)]) {
            const code = aufgabencode({ teil, deckenart, regel, seed });
            assert.match(code, /^[2-9A-HJ-NP-Z]{3}-[2-9A-HJ-NP-Z]{3}$/);
            assert.deepEqual(leseAufgabencode(code), { teil, deckenart, regel, seed });
            assert.deepEqual(leseAufgabencode(' ' + code.toLowerCase().replace('-', ' ') + ' '), { teil, deckenart, regel, seed });
            // jedes einzelne Zeichen vertippt → ungültig
            const roh = code.replace('-', '');
            for (let i = 0; i < 6; i++) {
                const falsch = roh.slice(0, i) + (roh[i] === 'Z' ? 'Y' : 'Z') + roh.slice(i + 1);
                assert.equal(leseAufgabencode(falsch), null, `${code} → ${falsch}`);
            }
        }
    }
    assert.equal(leseAufgabencode(''), null);
    assert.equal(leseAufgabencode('ABC-DE'), null);
    assert.equal(leseAufgabencode('ABC-DE0'), null);
    // sieben Teile, drei Decken, zwei Regeln: 42 Einstellungen; Startwerte füllen die 5 Zeichen fast ganz
    assert.equal(PRUEFUNG_TEILE.length, 7);
    assert.equal(PRUEFUNG_TEILE[6], 'grundriss');
    assert.equal(CODE_STARTWERTE, Math.floor(Math.pow(32, 5) / 42));
});

test('Gleiche Aufgabe für die Klasse: Link mit ?code=…, online auf dieselbe Seite, offline zu GitHub Pages; QR-Code entsteht ohne Internet', () => {
    const code = aufgabencode({ teil: 'komplett', deckenart: 'holz', regel: 'auflager', seed: 4711 });
    const klein = code.toLowerCase().replace('-', ' ');
    // offline (file://): Fassung auf GitHub Pages
    const off = klassenLink(klein, { protocol: 'file:', origin: 'null', pathname: '/home/x/modul-8-pruefungsaufgaben.html' });
    assert.equal(off.url, PAGES_ADRESSE + 'modul-8-pruefungsaufgaben.html?code=' + code);
    assert.equal(off.online, false);
    assert.equal(klassenLink(code).online, false);                         // ohne Ortsangabe wie offline
    // online: genau diese Seite (auch localhost oder ein Schulserver)
    const on = klassenLink(code, { protocol: 'http:', origin: 'http://localhost:8000', pathname: '/modul-8-pruefungsaufgaben.html' });
    assert.equal(on.url, 'http://localhost:8000/modul-8-pruefungsaufgaben.html?code=' + code);
    assert.equal(on.online, true);
    // der Link führt zur selben Aufgabe zurück
    assert.deepEqual(leseAufgabencode(new URL(off.url).searchParams.get('code')), leseAufgabencode(code));
    assert.equal(klassenLink('ABC-DEF'), null);                             // falsches Prüfzeichen
    // QR-Code (qrcode.js): Version 5 (37 × 37 Module) reicht für die Adresse, Suchmuster in den Ecken
    const qrcode = require('../qrcode.js');
    const q = qrcode(0, 'M');
    q.addData(off.url);
    q.make();
    assert.ok(q.getModuleCount() >= 21 && q.getModuleCount() <= 41);
    const n = q.getModuleCount();
    for (const [r, c] of [[0, 0], [0, n - 7], [n - 7, 0]]) {                // äußerer Ring der drei Suchmuster dunkel
        for (let i = 0; i < 7; i++) assert.ok(q.isDark(r, c + i) && q.isDark(r + 6, c + i) && q.isDark(r + i, c) && q.isDark(r + i, c + 6));
        assert.ok(!q.isDark(r + 1, c + 1) && q.isDark(r + 3, c + 3));
    }
});

test('Wirksame Stützweite: l_eff = l_n + t₁/2 + t₂/2 bzw. 1,05 · l_n', () => {
    nah(wirksameStuetzweite(4.2, 0.12, 0.12, 'auflager').leff, 4.32, 1e-12);
    nah(wirksameStuetzweite(4.0, 0.175, 0.24, 'auflager').leff, 4.2075, 1e-12);
    nah(wirksameStuetzweite(4.2, 0.12, 0.12, 'faktor').leff, 4.41, 1e-12);
});

test('Deckenaufgabe: Last wie im Rechenkern, Schichten im Gefach nicht dicker als der Balken', () => {
    const rnd = zufallsgenerator(99);
    for (let i = 0; i < 200; i++) {
        const d = erzeugeDeckenaufgabe(rnd, i % 2 ? 'holz' : 'beton');
        const holz = d.typ === 'holz';
        assert.ok(d.last.gk > 0 && d.last.qk > 0);
        nah(d.last.gdStrecke, 1.35 * d.last.gStrecke, 1e-9);
        nah(d.last.qdStrecke, 1.5 * d.last.qStrecke, 1e-9);
        nah(d.last.qk, d.nutzung.qk + d.trennwand.wert, 1e-12);
        if (holz) {
            d.schichten.filter(s => s.lage === 'zwischen').forEach(s => assert.ok(s.d <= d.balken.h - 2, `${s.name} ${s.d} cm`));
            nah(d.last.gStrecke, d.last.gk * d.balken.e / 100, 1e-9);
        } else {
            assert.ok(d.breite >= 2.5 && d.breite <= 5);
            nah(d.last.gStrecke, d.last.gk * d.breite, 1e-9);
        }
    }
});

test('Prüfungsaufgabe: gleicher Code → gleiche Aufgabe; komplette Aufgabe rechnet q · l / 2 und q · l² / 8', () => {
    for (let seed = 0; seed < 300; seed++) {
        const einst = { teil: PRUEFUNG_TEILE[seed % 7], deckenart: PRUEFUNG_DECKEN[seed % 3], regel: PRUEFUNG_REGELN[seed % 2], seed: seed * 2011 };
        const a = erzeugePruefungsaufgabe(einst);
        const b = erzeugePruefungsaufgabe(leseAufgabencode(a.code));
        assert.equal(JSON.stringify(a.loesung), JSON.stringify(b.loesung));
        Object.entries(a.loesung).forEach(([k, w]) => assert.ok(k === 'system' ? TRAGSYSTEME.some(t => t.id === w) : Number.isFinite(w), k));
        if (a.teil === 'leff' && a.regel === 'auflager') {
            const h = a.decke ? (a.art === 'holz' ? a.decke.balken.h : a.decke.unterzug.h) : a.bauteil.h;
            assert.ok(a.stuetzweite.t1 * 100 <= h && a.stuetzweite.t2 * 100 <= h, 'Auflagertiefe ≤ Bauteilhöhe');
            nah(a.loesung.leff, a.stuetzweite.ln + a.stuetzweite.t1 / 2 + a.stuetzweite.t2 / 2, 1e-12);
        }
        if (a.stuetzweite && a.regel === 'faktor') nah(a.loesung.leff, 1.05 * a.stuetzweite.ln, 1e-12);
        if (a.teil === 'komplett' && a.loesung.system === 'einfeld') {
            const { Ed, leff } = a.loesung;
            nah(Ed, a.loesung.gd + a.loesung.qd, 1e-12);
            nah(a.loesung.A, Ed * leff / 2, 1e-9);
            nah(a.loesung.B, Ed * leff / 2, 1e-9);
            nah(a.loesung.V, Ed * leff / 2, 1e-9);
            nah(a.loesung.x0, leff / 2, 1e-9);
            nah(a.loesung.MF, Ed * leff * leff / 8, 1e-9);
        }
        if (['auflager', 'schnittgroessen', 'verlauf'].includes(a.teil)) {
            assert.ok(a.loesung.A > 0 && a.loesung.B > 0 && a.loesung.MF > 0);
            assert.equal(a.loesung.MA !== undefined, a.system.L_kl > 0);
            assert.equal(a.loesung.MB !== undefined, a.system.L_kr > 0);
        }
    }
});

// ---------------------------------------------------------------------------------------------------------
// Tragsituation aus Grundriss und Schnitt (Modul 8, Labor 4.2)
// Referenzfälle von Hand: Resultierende R = E · l im Schwerpunkt, ΣM um B → A, ΣM um A → B,
// Stützmoment M = −E_Balkon · l_K² / 2, V direkt rechts von A: V_A = A − E_Balkon · l_K,links,
// x₀ = V_A / E_d, M_F = M_A + V_A² / (2 · E_d) (Fläche unter der V-Linie von A bis x₀).
// Die Sollwerte sind unabhängig vom Rechenkern mit exakten Brüchen gerechnet.
// ---------------------------------------------------------------------------------------------------------
function kragarmSystem(ln, t1, t2, ueL, ueR, tA, Ed, EdB) {
    const L = wirksameStuetzweite(ln, t1, t2, 'auflager').leff;
    const L_kl = ueL ? ueL + tA / 2 : 0, L_kr = ueR ? ueR + tA / 2 : 0;
    const udls = [];
    if (L_kl) udls.push({ q: EdB, start: -L_kl, end: 0 });
    udls.push({ q: Ed, start: 0, end: L });
    if (L_kr) udls.push({ q: EdB, start: L, end: L + L_kr });
    return { L, L_kl, L_kr, pointLoads: [], udls };
}
function pruefeReferenz(sys, soll) {
    const tr = berechneTraeger(sys);
    const xmin = -sys.L_kl, xmax = sys.L + sys.L_kr;
    const m = momenteEinfeldtraeger(tr, sys.L, xmin, xmax);
    const rw = rechenwegEinfeldtraeger(sys);
    nah(sys.L, soll.L, 1e-12);
    nah(tr.A, soll.A, 1e-9); nah(tr.B, soll.B, 1e-9);
    nah(rw.A, soll.A, 1e-9); nah(rw.B, soll.B, 1e-9);
    nah(m.MA, soll.MA, 1e-9); nah(m.MB, soll.MB, 1e-9);
    nah(rw.MA.M, soll.MA, 1e-9); nah(rw.MB.M, soll.MB, 1e-9);
    nah(m.feld.x0, soll.x0, 1e-6); nah(m.feld.M, soll.MF, 1e-9);
    nah(rw.feld.x0, soll.x0, 1e-9); nah(rw.feld.M, soll.MF, 1e-9);
    nah(Math.abs(extremwerte(tr, xmin, xmax, 0.01).maxQ), soll.Vmax, 1e-6);
}

test('Kragarm rechts (Balkon): l_n = 4,01 m, t = 36,5 cm, ü = 1,50 m, E_d = 3, E_d,Balkon = 5 kN/m', () => {
    // L = 4,01 + 0,365/2 + 0,365/2 = 4,375 m; l_K = 1,50 + 0,365/2 = 1,6825 m
    // A · 4,375 = 13,125 · 2,1875 − 8,4125 · 0,84125 = 21,633921875 → A = 4,94489643 kN
    // B · 4,375 = 13,125 · 2,1875 + 8,4125 · 5,21625 = 72,592640625 → B = 16,59260357 kN; A + B = 21,5375 ✓
    const sys = kragarmSystem(4.01, 0.365, 0.365, 0, 1.5, 0.365, 3, 5);
    nah(sys.L_kr, 1.6825, 1e-12);
    pruefeReferenz(sys, { L: 4.375, A: 1384571 / 280000, B: 4645929 / 280000, MA: 0, MB: -452929 / 64000,
        x0: 1384571 / 840000, MF: 1917036854041 / 470400000000, Vmax: 8.4125 });
});

test('Kragarme an beiden Enden: l_n = 3,76 m, t = 30 cm, ü = 1,25 / 1,50 m, E_d = 4, E_d,Balkon = 6 kN/m', () => {
    // L = 4,06 m; l_K = 1,40 m bzw. 1,65 m; M_A = −6 · 1,40² / 2 = −5,88 kNm; M_B = −6 · 1,65² / 2 = −8,1675 kNm
    // A · 4,06 = 8,4 · 4,76 + 16,24 · 2,03 − 9,9 · 0,825 = 64,7837 → A = 15,95657635 kN; B = 18,58342365 kN
    // V_A = 15,9566 − 8,4 = 7,5566 kN; x₀ = 7,5566 / 4 = 1,8891 m; M_F = −5,88 + 7,5566² / 8 = 1,2577 kNm
    pruefeReferenz(kragarmSystem(3.76, 0.30, 0.30, 1.25, 1.5, 0.30, 4, 6), { L: 4.06, A: 647837 / 40600, B: 754487 / 40600,
        MA: -5.88, MB: -8.1675, x0: 306797 / 162400, MF: 16585544809 / 13186880000, Vmax: 9.9 });
});

test('Kragarm links, rechts Innenwand: l_n = 4,51 m, t = 24 / 17,5 cm, ü = 1,75 m, E_d = 3,5, E_d,Balkon = 6,25 kN/m', () => {
    // L = 4,51 + 0,12 + 0,0875 = 4,7175 m; l_K = 1,75 + 0,12 = 1,87 m; M_A = −6,25 · 1,87² / 2 = −10,9278125 kNm
    pruefeReferenz(kragarmSystem(4.51, 0.24, 0.175, 1.75, 0, 0.24, 3.5, 6.25), { L: 4.7175, A: 3953299 / 177600, B: 1054799 / 177600,
        MA: -34969 / 3200, MB: 0, x0: 1877599 / 621600, MF: 1112600930401 / 220792320000, Vmax: 11.6875 });
});

test('Tragsituation: Maße nach DIN 4172, l_eff aus den tragenden Wänden, l_K = ü + t/2, Balkon nur an Außenwänden', () => {
    const rnd = zufallsgenerator(2026);
    const gesehen = new Set();
    for (let i = 0; i < 2000; i++) {
        const art = i % 2 ? 'holz' : 'beton', regel = i % 3 ? 'auflager' : 'faktor';
        const ts = erzeugeTragsituation(rnd, { art, regel });
        gesehen.add(ts.system);
        assert.ok(TRAGSYSTEME.some(t => t.id === ts.system));
        // lichte Weiten n · 12,5 cm + 1 cm, Wanddicken aus der Liste, Balkon n · 12,5 cm
        ts.segmente.forEach(sg => {
            const n = (sg.l * 100 - 1) / 12.5;
            if (sg.art === 'raum') assert.ok(Math.abs(n - Math.round(n)) < 1e-9, `lichte Weite ${sg.l}`);
            else assert.ok((sg.aussen ? [0.365, 0.3, 0.24] : [0.24, 0.175]).includes(sg.t), `Wand ${sg.t}`);
        });
        assert.ok(ts.segmente[0].aussen && ts.segmente[ts.segmente.length - 1].aussen, 'außen Außenwände');
        // Pos. 1 liegt zwischen den beiden tragenden Wänden
        const [i1, i2] = ts.lager;
        assert.equal(i2 - i1, 2);
        assert.equal(ts.segmente[i1 + 1].pos, 1);
        nah(ts.ln, ts.segmente[i1 + 1].l, 0);
        nah(ts.t1, ts.segmente[i1].t, 0); nah(ts.t2, ts.segmente[i2].t, 0);
        nah(ts.stuetzweite.leff, regel === 'faktor' ? 1.05 * ts.ln : ts.ln + ts.t1 / 2 + ts.t2 / 2, 1e-12);
        // Kragarm: nur über eine Außenwand, die Pos. 1 trägt; l_K = ü + t/2
        const links = ts.system === 'kragarm-links' || ts.system === 'kragarm-beide';
        const rechts = ts.system === 'kragarm-rechts' || ts.system === 'kragarm-beide';
        assert.equal(ts.ueberstand.links > 0, links);
        assert.equal(ts.ueberstand.rechts > 0, rechts);
        if (links) { assert.equal(i1, 0); nah(ts.lK.links, ts.ueberstand.links + ts.segmente[0].t / 2, 1e-12); }
        if (rechts) { assert.equal(i2, ts.segmente.length - 1); nah(ts.lK.rechts, ts.ueberstand.rechts + ts.segmente[i2].t / 2, 1e-12); }
        [ts.ueberstand.links, ts.ueberstand.rechts].filter(u => u > 0).forEach(u => {
            assert.ok([1.25, 1.5, 1.75, 2].includes(u) && u <= 0.45 * ts.ln, `Überstand ${u}`);
        });
    }
    assert.equal(gesehen.size, 4, 'alle vier Tragsysteme kommen vor');
});

test('Komplette Aufgabe mit Grundriss: Balkonlast Kategorie Z, Lasten und Schnittgrößen passen zum Tragsystem', () => {
    let mitKragarm = 0;
    for (let seed = 0; seed < 600; seed++) {
        const a = erzeugePruefungsaufgabe({ teil: 'komplett', deckenart: seed % 2 ? 'holz' : 'beton', regel: seed % 3 ? 'auflager' : 'faktor', seed: seed * 977 });
        const L = a.loesung, ts = a.tragsituation, s = a.system;
        assert.ok(ts && s, 'Tragsituation und System');
        assert.equal(L.system, ts.system);
        nah(s.L, ts.stuetzweite.leff, 1e-12);
        nah(s.L_kl, ts.lK.links, 1e-12); nah(s.L_kr, ts.lK.rechts, 1e-12);
        assert.ok(L.A > 0 && L.B > 0 && L.MF > 0, a.code);
        if (a.art === 'beton') nah(ts.raumtiefe, 2 * a.decke.breite, 1e-12);
        const e = a.decke.last.einzugsbreite;
        if (ts.system === 'einfeld') {
            assert.equal(a.balkon, undefined);
            assert.equal(L.MA, undefined); assert.equal(L.MB, undefined);
            continue;
        }
        mitKragarm++;
        nah(L.qkBalkon, 4.0, 1e-12);
        nah(L.qdBalkon, 1.5 * 4.0 * e, 1e-12);
        nah(L.EdBalkon, L.gd + L.qdBalkon, 1e-12);
        // Handformeln wie in den Referenzfällen
        const lKl = ts.lK.links, lKr = ts.lK.rechts, Ed = L.Ed, EdB = L.EdBalkon;
        nah(L.A + L.B, Ed * s.L + EdB * (lKl + lKr), 1e-9);
        if (lKl > 0) nah(L.MA, -EdB * lKl * lKl / 2, 1e-9); else assert.equal(L.MA, undefined);
        if (lKr > 0) nah(L.MB, -EdB * lKr * lKr / 2, 1e-9); else assert.equal(L.MB, undefined);
        const VA = L.A - EdB * lKl;
        nah(L.x0, VA / Ed, 1e-6);
        nah(L.MF, (lKl > 0 ? L.MA : 0) + VA * VA / (2 * Ed), 1e-9);
        // V wertet der Rechenkern 10⁻⁷ m neben den Auflagern aus (Abweichung höchstens E_d · 10⁻⁷)
        nah(L.V, Math.max(EdB * lKl, Math.abs(VA), Math.abs(VA - Ed * s.L), EdB * lKr), 1e-4);
    }
    assert.ok(mitKragarm > 300, `Kragarm in ${mitKragarm} von 600 Aufgaben`);
});

test('Teil „Tragsystem aus Grundriss und Schnitt“: Bauteil, l_eff und Kragarmlängen', () => {
    for (let seed = 0; seed < 300; seed++) {
        const a = erzeugePruefungsaufgabe({ teil: 'grundriss', deckenart: PRUEFUNG_DECKEN[seed % 3], regel: PRUEFUNG_REGELN[seed % 2], seed: seed * 1303 });
        assert.ok(a.bauteil && a.tragsituation && !a.system && !a.decke);
        assert.ok(a.art === 'holz' ? a.bauteil.e > 0 : a.bauteil.h >= 40);
        nah(a.loesung.leff, a.tragsituation.stuetzweite.leff, 0);
        assert.equal(a.loesung.lKl !== undefined, a.tragsituation.ueberstand.links > 0);
        assert.equal(a.loesung.lKr !== undefined, a.tragsituation.ueberstand.rechts > 0);
    }
});

