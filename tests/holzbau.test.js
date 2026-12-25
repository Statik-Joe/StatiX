// Tests der Holzbau-Vorbemessung (Modul 9 Pfette und Stützen, Modul 10 Stütze unter Wind) gegen Handrechnungen.
// Ausführen im Projektordner mit: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const {
    HOLZ_VB,
    HOLZBAU_VB,
    schneelastBoden,
    knickbeiwertHolz,
    bemessePfette,
    bemesseStuetzeVertikal,
    interpoliereAlpha,
    WIND_DACH_CF,
    wandBeiwerte,
    wandIntegral,
    windSystem,
    windLasten,
    windHorizontal,
    windKragstuetze,
    windMomentKragstuetze,
    windNachweis,
    windErforderlich,
    windBeideRichtungen,
    windWahl
} = require('../statik-core.js');

const nah = (ist, soll, tol) => assert.ok(Math.abs(ist - soll) <= tol, `erwartet ${soll}, erhalten ${ist}`);

test('Schneelast s_k nach DIN EN 1991-1-3/NA: Formel, Mindestwert und Zonen 1a/2a', () => {
    nah(schneelastBoden('2', 300), 0.25 + 1.91 * Math.pow(440 / 760, 2), 1e-12);   // 0,890 kN/m²
    nah(schneelastBoden('2', 300), 0.890, 0.001);
    nah(schneelastBoden('1', 0), 0.65, 1e-12);          // Mindestwert Zone 1
    nah(schneelastBoden('2', 0), 0.85, 1e-12);          // Mindestwert Zone 2
    nah(schneelastBoden('2a', 0), 0.85 * 1.25, 1e-12);  // 1,0625
    nah(schneelastBoden('3', 620), 0.31 + 2.91, 1e-12); // (620 + 140) / 760 = 1
    nah(schneelastBoden('1a', 620), 1.25 * (0.19 + 0.91), 1e-12);
});

test('Knickbeiwert k_c (DIN EN 1995-1-1, 6.3.2): C24 12/12, s_k = 2,40 m', () => {
    const k = knickbeiwertHolz(HOLZ_VB.C24, 2.4, 12);
    nah(k.i, 34.64, 0.01);       // mm
    nah(k.lam, 69.28, 0.01);
    nah(k.lr, 1.175, 0.001);
    nah(k.kc, 0.562, 0.001);
    // gedrungen: λ_rel ≤ 0,3 → k_c = 1
    assert.equal(knickbeiwertHolz(HOLZ_VB.GL24h, 0.3, 24).kc, 1);
});

// Referenz: Pultdach 10°, Trapezblech 0,10 + Unterkonstruktion 0,15 kN/m², Schneelastzone 2, 300 m ü. NN,
// Dachtiefe 2,50 m → Einzugsbreite e = 1,25 m, KVH C24, b = 12 cm, L = 3,50 m, L/300, ohne Kriechen
const PFETTE = { holz: HOLZ_VB.C24, alpha: 10, gE: 0.10, gUK: 0.15, sk: schneelastBoden('2', 300), e: 1.25, grenze: 300, kriechen: false };

test('Pfette: Lasten und Nachweise für 12/14 von Hand nachgerechnet', () => {
    const p = bemessePfette(3.5, 12, PFETTE);
    nah(p.gA, 0.25 / Math.cos(10 * Math.PI / 180), 1e-12);   // 0,2539 kN/m²
    nah(p.s, 0.8 * 0.890194, 1e-6);                         // 0,7122 kN/m²
    nah(p.fmd, 0.9 * 24 / 1.3, 1e-12);                      // 16,62 N/mm²
    assert.equal(p.massgebend, 'Durchbiegung');
    assert.equal(p.hs, 14);
    const n = p.nachweis;
    // g_k = 0,2539 · 1,25 + 5 · 0,12 · 0,14 = 0,4013 kN/m;  q_k = 0,7122 · 1,25 = 0,8902 kN/m
    nah(n.last.gk, 0.401321, 1e-5);
    nah(n.last.qk, 0.890194, 1e-5);
    nah(n.last.Ed, 1.877075, 1e-5);                          // 1,35 · g_k + 1,5 · q_k
    nah(n.last.MEd, 2.874271, 1e-5);                         // E_d · L² / 8
    nah(n.last.VEd, 3.284881, 1e-5);                         // E_d · L / 2
    nah(n.W, 392000, 1e-6);                                  // mm³ = 120 · 140² / 6
    nah(n.sigma, 7.3323, 1e-4);
    nah(n.etaM, 0.4413, 1e-4);
    nah(n.w, 8.3606, 1e-3);                                  // 5 q L⁴ / (384 E I), q = g_k + q_k
    nah(n.wGrenz, 3500 / 300, 1e-9);
    nah(n.etaW, 0.7166, 1e-4);
    // Schub mit k_cr = 2,0 / f_v,k = 0,5 (DIN EN 1995-1-1/NA): τ = 1,5 · 3284,9 N / (0,5 · 120 · 140 mm²)
    nah(HOLZ_VB.C24.kcr, 0.5, 1e-12);
    nah(HOLZ_VB.GL24h.kcr, 2.5 / 3.5, 1e-12);
    nah(n.tau, 0.586586, 1e-5);
    nah(n.etaV, 0.586586 / (0.9 * 4 / 1.3), 1e-5);
    // erforderliche Höhe aus der Durchbiegung etwa 12,5 cm → nächste Standardhöhe 14 cm
    nah(p.h / 10, 12.5, 0.1);
    // leichtes Dach: G + S maßgebend (1,877 / 0,9 > 1,35 · 0,4013 / 0,6)
    assert.equal(n.lk, 'G+S');
    nah(n.last.EdG, 1.35 * 0.401321, 1e-5);
});

// Schweres Dach: intensives Gründach 4,0 kN/m², α = 5°, s_k = 0,85, e = 1,50 m, C24, b = 12 cm, L = 3,00 m, L/200
const GRUEN = { holz: HOLZ_VB.C24, alpha: 5, gE: 4.0, gUK: 0, sk: 0.85, e: 1.5, grenze: 200, kriechen: false };

test('Pfette: bei schwerem Dach ist 1,35 · g_k mit k_mod = 0,6 maßgebend', () => {
    const p = bemessePfette(3, 12, GRUEN);
    const n = p.nachweis;
    nah(p.fmdG, 0.6 * 24 / 1.3, 1e-12);                    // 11,08 N/mm²
    nah(p.fvdG, 0.6 * 4 / 1.3, 1e-12);
    assert.equal(n.lk, 'G');
    assert.equal(p.massgebend, 'Biegung');
    // g_k = 4,0 / cos 5° · 1,5 + 5 · 0,12 · h;  E_d,G = 1,35 · g_k
    const gk = 4.0 / Math.cos(5 * Math.PI / 180) * 1.5 + 5 * 0.12 * n.hs / 100;
    nah(n.last.gk, gk, 1e-9);
    nah(n.last.EdG, 1.35 * gk, 1e-9);
    nah(n.last.MEdG, 1.35 * gk * 9 / 8, 1e-9);
    nah(n.sigmaG, n.last.MEdG * 1e6 / n.W, 1e-9);
    nah(n.etaM, n.sigmaG / p.fmdG, 1e-12);                 // größer als σ / f_m,d mit k_mod = 0,9
    assert.ok(n.etaM > n.sigma / p.fmd);
    nah(n.etaV, n.tauG / p.fvdG, 1e-12);
    assert.ok(n.etaM <= 1);
    // gewählt 12/22: mit 12/20 wäre „nur G“ überschritten (vorher wurde 12/20 als ausreichend angezeigt)
    assert.equal(n.hs, 22);
    const W20 = 120 * 200 * 200 / 6, gk20 = 4.0 / Math.cos(5 * Math.PI / 180) * 1.5 + 5 * 0.12 * 0.2;
    assert.ok(1.35 * gk20 * 9 / 8 * 1e6 / W20 / p.fmdG > 1);
    assert.ok((1.35 * gk20 + 1.5 * 0.8 * 0.85 * 1.5) * 9 / 8 * 1e6 / W20 / p.fmd < 1);
});

test('Pfette: Kriechen und strengere Grenze vergrößern h; ohne Spannweite keine Last', () => {
    const ohne = bemessePfette(3.5, 12, PFETTE);
    const kriechen = bemessePfette(3.5, 12, Object.assign({}, PFETTE, { kriechen: true }));
    const l200 = bemessePfette(3.5, 12, Object.assign({}, PFETTE, { grenze: 200 }));
    assert.ok(kriechen.hW > ohne.hW && l200.hW < ohne.hW);
    // Kriechen: Eigengewicht mit 1 + k_def = 1,8
    nah(kriechen.nachweis.last.qw, kriechen.nachweis.last.gk * (1 + HOLZBAU_VB.kdef) + kriechen.nachweis.last.qk, 1e-12);
    const null0 = bemessePfette(0, 12, PFETTE);
    assert.equal(null0.MEd, 0);
    // zu große Spannweite für KVH: kein Standardmaß bis 24 cm
    assert.equal(bemessePfette(5, 8, Object.assign({}, PFETTE, { gE: 4.0 })).nachweis, null);
});

test('Innenstütze: Normalkraft, Knicken und Querdruck in der Pfette von Hand nachgerechnet', () => {
    const Ed = 1.877075;
    const st = bemesseStuetzeVertikal(3.5, Ed, 12, { holz: HOLZ_VB.C24, H: 2.4, beta: 1, konstruktiv: true });
    const c12 = st.liste.find(c => c.a === 12);
    nah(c12.NEd, Ed * 3.5 + 1.35 * 5 * 0.12 * 0.12 * 2.4, 1e-9);   // 6,803 kN
    nah(c12.kc, 0.562, 0.001);
    nah(c12.eta, 6.803043e3 / 14400 / (0.5619 * 0.9 * 21 / 1.3), 0.001);
    nah(st.AEd, Ed * 3.5 / 2, 1e-12);
    nah(c12.lef, 90, 1e-12);                                         // a/2 + 30 mm
    nah(c12.sigma90, 3284.881 / (120 * 90), 1e-5);                   // 0,304 N/mm²
    nah(c12.eta90, 0.30416 / (1.5 * 0.9 * 2.5 / 1.3), 1e-4);
    // rechnerisch reicht 10/10, konstruktiv mindestens 12/12 bzw. so breit wie die Pfette
    assert.equal(st.knicken.a, 10);
    assert.equal(st.wahl.a, 12);
    assert.equal(st.massgebend, 'konstruktive Regel');
    const frei = bemesseStuetzeVertikal(3.5, Ed, 12, { holz: HOLZ_VB.C24, H: 2.4, beta: 1, konstruktiv: false });
    assert.equal(frei.wahl.a, 10);
    assert.equal(frei.massgebend, 'Knicken');
    // eingespannt (β = 2): doppelte Knicklänge, größere Schlankheit
    const ein = bemesseStuetzeVertikal(3.5, Ed, 12, { holz: HOLZ_VB.C24, H: 2.4, beta: 2, konstruktiv: false });
    nah(ein.liste[0].lam, 2 * frei.liste[0].lam, 1e-9);
    // leichtes Dach mit „nur G“: G + S bleibt maßgebend, Ergebnis unverändert
    const mitG = bemesseStuetzeVertikal(3.5, Ed, 12, { holz: HOLZ_VB.C24, H: 2.4, beta: 1, konstruktiv: true, EdG: 1.35 * 0.401321 });
    assert.equal(mitG.liste.find(c => c.a === 12).lk, 'G+S');
    nah(mitG.liste.find(c => c.a === 12).eta, c12.eta, 1e-12);
    assert.equal(mitG.lk90, 'G+S');
});

test('Innenstütze: bei schwerem Dach Knicken und Querdruck mit 1,35 · g_k und k_mod = 0,6', () => {
    const gk = 6.5, qk = 1.0;                                 // kN/m auf der Pfette
    const Ed = 1.35 * gk + 1.5 * qk, EdG = 1.35 * gk;         // 10,275 / 0,9 = 11,42 < 8,775 / 0,6 = 14,63
    const st = bemesseStuetzeVertikal(3, Ed, 14, { holz: HOLZ_VB.C24, H: 2.4, beta: 1, konstruktiv: false, EdG });
    const c = st.liste.find(x => x.a === 14);
    assert.equal(c.lk, 'G');
    nah(c.NEd, EdG * 3 + 1.35 * 5 * 0.14 * 0.14 * 2.4, 1e-9);
    nah(c.fcd, 0.6 * 21 / 1.3, 1e-12);
    nah(c.NRd, c.kc * c.fcd * 19600 / 1e3, 1e-9);
    nah(c.eta, c.NEd / c.NRd, 1e-12);
    assert.equal(st.lk90, 'G');
    nah(st.AEd, EdG * 3 / 2, 1e-12);
    nah(st.f90d, 0.6 * 2.5 / 1.3, 1e-12);
    nah(c.eta90, st.AEd * 1e3 / (140 * 100) / (1.5 * st.f90d), 1e-12);   // l_ef = 70 + 30 mm
    // ohne „nur G“ wäre die Ausnutzung zu klein
    const alt = bemesseStuetzeVertikal(3, Ed, 14, { holz: HOLZ_VB.C24, H: 2.4, beta: 1, konstruktiv: false });
    assert.ok(alt.liste.find(x => x.a === 14).eta < c.eta);
});

test('Kraftbeiwerte des freistehenden Pultdachs: Tabellenwerte und Zwischenwerte', () => {
    nah(interpoliereAlpha(WIND_DACH_CF.druck, 10), 0.5, 1e-12);
    nah(interpoliereAlpha(WIND_DACH_CF.druck, 12.5), 0.6, 1e-12);
    nah(interpoliereAlpha(WIND_DACH_CF.sogOffen, 30), -1.8, 1e-12);
    nah(interpoliereAlpha(WIND_DACH_CF.sogVersperrt, 3), -1.3 + 0.6 * (-0.1), 1e-12);
    nah(interpoliereAlpha(WIND_DACH_CF.druck, 45), 1.2, 1e-12);   // außerhalb: Randwert
});

// Referenz Wind: Windzone 1 (q_p = 0,50 kN/m²), Pultdach 10°, Trapezblech, Rückwand geschlossen von 0,10 m bis unter
// das Dach, 20 Räder à 0,70 m = 14 m → 4 Felder à 3,50 m, 2 Reihen = 10 Stützen, Dachtiefe 2,50 m, H = 2,40 m
const WIND = {
    holz: 'C24', dach: 'pult', alpha: 10, T: 2.5, L: 3.5, H: 2.4, eindeckung: 'blech', gE: 0.3, gUK: 0.15, zone: '2', A: 300,
    waende: 'r', wandart: 'zu', zu: 0.1, zo: 1.2, wandBisDach: true, richtung: 'm', anschluss: 2.0, phi: 45, nS: 2,
    n: 20, p: 0.7, windzone: '1', grenze: 150, konstruktiv: true
};

test('Wand c_p,net (DIN EN 1991-1-4, Tabelle 7.9): Bereiche, Länge, Ecken und Lattung', () => {
    assert.deepEqual(wandBeiwerte(6, 2, 0, false), [2.3, 1.4, 1.2, 1.2]);      // l/h = 3
    assert.deepEqual(wandBeiwerte(10, 2, 0, false), [2.9, 1.8, 1.4, 1.2]);     // l/h = 5
    assert.deepEqual(wandBeiwerte(30, 2, 0, false), [3.4, 2.1, 1.7, 1.2]);     // l/h ≥ 10
    assert.deepEqual(wandBeiwerte(30, 2, 2, false), [2.1, 1.8, 1.4, 1.2]);     // mit Ecken (Länge ≥ h)
    wandBeiwerte(30, 2, 1, false).forEach((v, i) => nah(v, ([3.4, 2.1, 1.7, 1.2][i] + [2.1, 1.8, 1.4, 1.2][i]) / 2, 1e-12));
    assert.deepEqual(wandBeiwerte(30, 2, 0, true), [1.2, 1.2, 1.2, 1.2]);      // Lattung wie φ = 0,8
    // Integral: Wand 20 m, h = 2 m, beide Enden frei → je Ende 0,6 A + 3,4 B + 4,0 C, Mitte 4,0 m D
    const w = [3, 2, 1.5, 1];
    nah(wandIntegral(w, 20, 2, 0, 20, true), 2 * (0.6 * 3 + 3.4 * 2 + 4 * 1.5) + 4 * 1, 1e-12);
    nah(wandIntegral(w, 20, 2, 0, 1, true), 0.6 * 3 + 0.4 * 2, 1e-12);
    // nur ein freies Ende (Seitenwand): das andere Ende bleibt im Bereich, der dort gilt
    nah(wandIntegral(w, 3, 2, 0, 3, false), 0.6 * 3 + 2.4 * 2, 1e-12);
});

test('Satteldach: Kraftbeiwerte nach Tabelle 7.7, unter 5° wie bei 5°', () => {
    const P = windSystem(Object.assign({}, WIND, { dach: 'sattel', alpha: 20 }));
    nah(P.cfDruck, 0.6, 1e-12);
    nah(P.cfSog, -1.2, 1e-12);                                                    // mit Rückwand (φ = 1)
    nah(windSystem(Object.assign({}, WIND, { dach: 'sattel', alpha: 20, waende: 'offen' })).cfSog, -0.9, 1e-12);
    nah(windSystem(Object.assign({}, WIND, { dach: 'sattel', alpha: 3 })).cfDruck, 0.3, 1e-12);
    nah(windSystem(Object.assign({}, WIND, { dach: 'sattel', alpha: 12.5 })).cfDruck, 0.4, 1e-12);
    // Pultdach unverändert nach Tabelle 7.6
    nah(windSystem(Object.assign({}, WIND, { dach: 'pult', alpha: 20 })).cfDruck, 0.8, 1e-12);
});

test('Wind: Eingaben, Lasten und Kopfkraft für eine eingespannte Stütze 12/12', () => {
    const P = windSystem(WIND);
    assert.equal(P.nF, 4);
    assert.equal(P.nP, 10);
    nah(P.Lf, 3.5, 1e-12);
    nah(P.qp, 0.5, 1e-12);
    nah(P.cfDruck, 0.5, 1e-12);
    nah(P.cfSog, -1.4, 1e-12);       // mit Rückwand: φ = 1
    nah(P.zo, 2.4, 1e-12);           // Wand bis unter das Dach
    const Ld = windLasten(12, P);
    nah(Ld.Ar, 35 / Math.cos(10 * Math.PI / 180), 1e-9);
    nah(Ld.FhQ, (0.5 * Math.sin(10 * Math.PI / 180) + 0.04) * 0.5 * Ld.Ar, 1e-9);   // 2,254 kN
    // Rückwand 14 m lang, h = 2,40 m (l/h = 5,83, zwei freie Enden): c_p,net nach Tabelle 7.9 zwischen l/h = 5 und 10
    const t = (14 / 2.4 - 5) / 5;
    [2.9 + 0.5 * t, 1.8 + 0.3 * t, 1.4 + 0.3 * t, 1.2].forEach((v, i) => nah(Ld.cpR[i], v, 1e-12));   // A 2,98 · B 1,85 · C 1,45 · D 1,2
    // Bereiche ab jedem Ende: A bis 0,72 m, B bis 4,80 m, C bis 9,60 m (hier bis zur Mitte bei 7 m).
    // Ungünstigster Streifen: Stütze bei 3,50 m, Streifen 1,75 … 5,25 m = 3,05 m in B und 0,45 m in C
    nah(Ld.wW, 0.5 * (3.05 * Ld.cpR[1] + 0.45 * Ld.cpR[2]), 1e-12);   // 3,148 kN/m
    nah(Ld.cpW, Ld.wW / 0.5 / 3.5, 1e-12);                             // im Mittel 1,80
    assert.equal(Ld.kW, 1);                                            // zweite Stütze vom Ende
    // ganze Wand: je Hälfte 0,72 m A + 4,08 m B + 2,20 m C
    nah(Ld.FW, 0.5 * 2.3 * 2 * (0.72 * Ld.cpR[0] + 4.08 * Ld.cpR[1] + 2.2 * Ld.cpR[2]), 1e-9);
    nah(Ld.wP, 2.0 * 0.5 * 0.12, 1e-12);  // 0,12 kN/m
    nah(Ld.G, 0.253857 * 4.375 + 0.12 * 3.5 + 5 * 0.0144 * 2.4, 1e-5);   // 1,703 kN
    const h = windHorizontal(Ld, P, 'q', 'ein');
    nah(h.Ph, 0.2253658, 1e-6);
    const kr = windKragstuetze(h, P.H);
    // M_k = F · H + w_Wand · 2,30 · 1,25 + w_Stütze · 2,40² / 2
    nah(kr.M, 0.540878 + Ld.wW * 2.3 * 1.25 + 0.3456, 1e-5);   // 9,936 kNm
    nah(kr.V, 0.2253658 + Ld.wW * 2.3 + 0.12 * 2.4, 1e-6);
    // w · EI = F · H³/3 + Σ w/6 · (H · (z₂³ − z₁³) − (z₂⁴ − z₁⁴)/4)
    const teil = (w, z1, z2) => w / 6 * (2.4 * (z2 ** 3 - z1 ** 3) - (z2 ** 4 - z1 ** 4) / 4);
    nah(kr.dEI, 0.2253658 * 2.4 ** 3 / 3 + teil(Ld.wW, 0.1, 2.4) + teil(0.12, 0, 2.4), 1e-6);   // kNm³
    nah(windMomentKragstuetze(h, P.H, 0), kr.M, 1e-9);
    nah(windMomentKragstuetze(h, P.H, P.H), 0, 1e-12);
    const r = windNachweis(12, P, 'q', 'ein');
    nah(r.EI, 190.08, 1e-9);
    nah(r.wGrenz, 16, 1e-12);
    nah(r.lk[0].MEd, 1.5 * kr.M, 1e-9);
    nah(r.lk[0].NEd, 6.277006, 1e-5);                // 1,35 G + 0,75 S + 1,5 W_Druck
    nah(r.lk[2].NEd, -2.890326, 1e-5);               // 1,0 G − 1,5 W_Sog → Zug
    assert.equal(r.lk[2].zug, true);
    assert.equal(r.ok, false);
});

test('Wind: Dach im Sog (LK 3) mit der waagerechten Dachkraft aus |c_f,Sog|', () => {
    const P = windSystem(WIND);
    const Ld = windLasten(12, P);
    // F_Dach,Sog = (1,4 · sin 10° + 0,04) · 0,5 · A = 5,031 kN (bei Druck 2,254 kN)
    nah(Ld.FhQSog, (1.4 * Math.sin(10 * Math.PI / 180) + 0.04) * 0.5 * Ld.Ar, 1e-9);
    nah(Ld.FhQSog, 5.03078, 1e-4);
    const r = windNachweis(12, P, 'q', 'ein');
    nah(r.hSog.Ph, 0.503078, 1e-5);
    // M_k,Sog = M_k,Druck + (F_Sog − F_Druck) · H
    nah(r.krSog.M, r.kr.M + (0.503078 - 0.2253658) * 2.4, 1e-5);
    nah(r.lk[2].MEd, 1.5 * r.krSog.M, 1e-9);
    assert.equal(r.lk[2].h, r.hSog);
    assert.equal(r.lk[0].h, r.h);
    // Kopfverschiebung mit dem ungünstigeren Windfall (Sog): (w · EI)_Druck + 0,2777 · 2,4³ / 3
    nah(r.krSog.dEI, r.kr.dEI + (r.hSog.Ph - r.h.Ph) * 2.4 ** 3 / 3, 1e-9);
    nah(r.w, r.krSog.dEI / 190.08 * 1000, 1e-9);
    // längs: nur Reibung, Druck und Sog gleich
    const l = windNachweis(12, P, 'l', 'ein');
    nah(l.hSog.Ph, l.h.Ph, 1e-12);
    // Satteldach: kein waagerechter Anteil aus c_f, auch nicht bei Sog
    const S = windLasten(12, windSystem(Object.assign({}, WIND, { dach: 'sattel' })));
    nah(S.FhQSog, S.FhQ, 1e-12);
});

test('Wind: LK 4 nur Eigengewicht mit k_mod = 0,6', () => {
    const P = windSystem(WIND);
    for (const system of ['ein', 'str']) {
        const r = windNachweis(12, P, 'q', system), g = r.lk[3];
        nah(g.NEd, 1.35 * r.Ld.G, 1e-12);
        nah(g.MEd, 0, 1e-12);
        nah(g.fc, 0.6 * 21 / 1.3, 1e-12);
        nah(r.lk[0].fc, 0.9 * 21 / 1.3, 1e-12);
        nah(g.e, g.NEd * 1e3 / 14400 / (r.K.kc * g.fc), 1e-9);
    }
    // schweres Dach, kurze Stütze, fast kein Wind: LK 4 wird maßgebend
    const Pg = windSystem(Object.assign({}, WIND, { eindeckung: 'igruen', windzone: '1', waende: 'offen', alpha: 0, H: 2.0 }));
    const rg = windNachweis(14, Pg, 'l', 'ein');
    assert.equal(rg.mg.n, 'LK 4 – nur Eigengewicht');
});

test('Wind: Strebe mit Schwelle – Kopfkraft, Strebenkraft und Kopfverschiebung', () => {
    const P = windSystem(WIND);
    const r = windNachweis(12, P, 'q', 'str');
    nah(r.h.stuetzen, 10 * 0.12 * 2.4 / 2, 1e-12);
    nah(r.h.wandF, r.Ld.FW * 1.25 / 2.4, 1e-9);        // Anteil z_m / H der Wandkraft geht ins Dach
    const Ph = (r.Ld.FhQ + r.h.wandF + r.h.stuetzen) / 2;   // zwei ausgesteifte Stützen (Stirnseiten)
    nah(r.h.Ph, Ph, 1e-9);                             // 9,56 kN
    nah(r.lk[0].MEd, 1.5 * Ph * 0.4, 1e-9);            // F_d · (H − a)
    nah(r.lk[0].S, 1.5 * Ph * 2.4 / 2.0 / Math.cos(Math.PI / 4), 1e-9);
    nah(r.c, 2.0, 1e-12);
    // LK 3: Dachkraft bei Sog, je Stirnseite halb: + (5,031 − 2,254) / 2 = + 1,389 kN
    nah(r.hSog.Ph, Ph + (5.03078 - 2.25366) / 2, 1e-4);
    nah(r.lk[2].Fd, 1.5 * r.hSog.Ph, 1e-9);
    nah(r.w, r.hSog.Ph * 0.16 * 2.4 / (3 * 190.08) * 1000, 1e-9);   // Sog ungünstiger
});

test('Wind: gewählter Querschnitt erfüllt alle Nachweise, der nächstkleinere nicht', () => {
    const P = windSystem(WIND);
    for (const system of ['ein', 'str']) {
        const ab = windBeideRichtungen(P, system);
        const r = windWahl(P, ab.richtung, system);
        assert.ok(r && r.ok, `${system}: kein Querschnitt`);
        assert.ok(r.a >= ab.a && r.a >= 12);
        const i = P.holz.stuetzen.indexOf(r.a);
        if (i > 0 && P.holz.stuetzen[i - 1] >= 12) assert.equal(windNachweis(P.holz.stuetzen[i - 1], P, ab.richtung, system).ok, false);
        // erforderliche Breite (stufenlos) ist gerade ausreichend
        const a = windErforderlich(P, ab.richtung, system);
        assert.ok(windNachweis(a, P, ab.richtung, system).ok);
        assert.ok(!windNachweis(a - 0.01, P, ab.richtung, system).ok);
    }
    // höhere Windzone → dickere Stütze
    const P4 = windSystem(Object.assign({}, WIND, { windzone: '4' }));
    assert.ok(windBeideRichtungen(P4, 'ein').a > windBeideRichtungen(P, 'ein').a);
});
