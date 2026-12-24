// Esegui con: node --test
const test = require('node:test');
const assert = require('node:assert');
const P = require('../js/planner.js');

test('Pasqua', () => {
  assert.equal(P.pasqua(2027), '2027-03-28');
  assert.equal(P.pasqua(2028), '2028-04-16');
});

test('weekend normale: venerdì sera - domenica', () => {
  const [w] = P.weekend('2027-01-12', '2027-01-16');
  assert.deepEqual([w.da, w.a, w.ferie], ['2027-01-15', '2027-01-17', []]);
});

test('ponte dell’Epifania 2027 (mercoledì): servono giovedì e venerdì', () => {
  const [w] = P.weekend('2027-01-05', '2027-01-09');
  assert.deepEqual([w.da, w.a, w.ferie.sort()], ['2027-01-06', '2027-01-10', ['2027-01-07', '2027-01-08']]);
});

test('Immacolata 2026 (martedì): basta il lunedì', () => {
  const [w] = P.weekend('2026-12-03', '2026-12-05');
  assert.deepEqual([w.da, w.a, w.ferie], ['2026-12-04', '2026-12-08', []]);
});

test('le proposte rispettano durata ed esclusioni', () => {
  const mete = [
    { nome: 'vicina', min: 2, max: 3, ore: 1, mesi: [1], da: 100, paese: 'IT', tipo: 'città' },
    { nome: 'lontana', min: 10, max: 15, ore: 12, mesi: [1], da: 2000, paese: 'JP', tipo: 'cultura' },
    { nome: 'no', min: 2, max: 3, ore: 1, mesi: [1], da: 100, paese: 'IT', tipo: 'città' },
  ];
  const r = P.proponi({ da: '2027-01-15', a: '2027-01-17', giorni: 3 }, mete, { escluse: new Set(['no']) });
  assert.deepEqual(r.map(x => x.d.nome), ['vicina']);
});
