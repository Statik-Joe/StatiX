// Tests der gemeinsamen Formatierung aus labor.js (Dezimalkomma, Rundung).
// Ausführen im Projektordner mit: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const { fmt } = require('../labor.js');

test('fmt: deutsches Dezimalkomma, feste Nachkommastellen', () => {
    assert.equal(fmt(3.14159, 2), '3,14');
    assert.equal(fmt(37.5, 2), '37,50');
    assert.equal(fmt(10, 1), '10,0');
    assert.equal(fmt(2.5, 0), '3');
});

test('fmt: ohne Stellenangabe höchstens 3 Nachkommastellen, keine Nullen am Ende', () => {
    assert.equal(fmt(2.5), '2,5');
    assert.equal(fmt(12.3456), '12,346');
    assert.equal(fmt(4), '4');
    assert.equal(fmt(0.1 + 0.2), '0,3');
});

test('fmt: kaufmännische Rundung wie mit dem Taschenrechner (ROADMAP 19)', () => {
    // Beispiel aus der Prüfung: Feldmoment −9,375 kNm, als Ergebnis einer Rechnung mit Rundungsrest
    assert.equal(fmt(-9.375, 2), '-9,38');
    assert.equal(fmt(-9.374999999999998, 2), '-9,38');
    assert.equal(fmt(9.375, 2), '9,38');
    // binär knapp unter der 5 gespeichert, toFixed() allein rundet hier ab
    assert.equal(fmt(1.005, 2), '1,01');
    assert.equal(fmt(0.4905, 3), '0,491');
    assert.equal(fmt(80.625, 2), '80,63');
    assert.equal(fmt(0.0005), '0,001');
    assert.equal(fmt(-2.5, 0), '-3');
    // echte Werte unter der 5 werden weiter abgerundet
    assert.equal(fmt(1.0049999, 2), '1,00');
    assert.equal(fmt(2.4999, 0), '2');
});

test('fmt: keine negative Null', () => {
    assert.equal(fmt(-0.001, 2), '0,00');
    assert.equal(fmt(-0.0004), '0');
    assert.equal(fmt(-0, 1), '0,0');
});
