// Lancer : node tests/planning.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const lire = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const t0 = Date.now();
const { PLAN, repartir, noteEspacement } = new Function(
  lire('data.js') + lire('planning.js') + ';return { PLAN, repartir, noteEspacement };')();
console.log('Calcul du menu :', Date.now() - t0, 'ms');
const cases = PLAN.menu.flatMap(m => [m.diner.plat, m.souper.plat]);
PLAN.menu.forEach((m, i) => console.log(PLAN.jours[i].padEnd(9), m.dej, m.garniture.padEnd(7), m.diner.plat, m.souper.plat));
PLAN.preparation.forEach(s => console.log(s.titre, s.lots, s.etapes));

// Quantités inchangées
const compter = l => l.reduce((o, x) => ({ ...o, [x]: (o[x] || 0) + 1 }), {});
assert.deepEqual(compter(cases.slice(0, 12)), PLAN.frequences.plats);
assert.deepEqual(compter(PLAN.menu.map(m => m.dej)), PLAN.frequences.dejeuner);
assert.deepEqual(compter(PLAN.menu.map(m => m.garniture)), PLAN.frequences.garnitures);
// Plus de semoule nulle part
assert(!/semoule|couscous|boulgour/i.test(JSON.stringify(PLAN)));
// La boîte congelée supporte le congélateur
assert(PLAN.plats[cases[PLAN.caseCongelee]].congelation !== false);

// Repas sur deux jours de suite (la semaine tourne en boucle)
const suites = (c, p) => {
  const n = c.length / p, r = [];
  for (let j = 0; j < n; j++) for (const x of c.slice(j * p, j * p + p)) {
    const d = ((j + 1) % n) * p;
    if (c.slice(d, d + p).includes(x)) r.push(`${x} jour ${j + 1}`);
  }
  return r;
};
const memeJour = (c, p) => c.some((x, k) => k % p && c[k - 1] === x);
console.log('Deux jours de suite, plats :', suites(cases, 2),
  'déjeuners :', suites(PLAN.menu.map(m => m.dej), 1), 'garnitures :', suites(PLAN.menu.map(m => m.garniture), 1));
assert(!memeJour(cases, 2));
// Écart minimum : 3 cases = 36 h
for (const l of 'ABCDE') {
  const p = cases.flatMap((x, k) => x === l ? [k] : []);
  p.forEach((k, i) => assert((p[(i + 1) % p.length] - k + 13) % 14 + 1 >= 3, l));
}
// Autres plannings avec repas répétés
for (const q of [{ A: 2, B: 2, C: 2, D: 2, E: 2, F: 2, G: 2 }, { A: 3, B: 3, C: 3, D: 3, E: 2 },
                 { A: 3, B: 2, C: 2, D: 2, E: 3, F: 2 }]) {
  const c = repartir({ nombre: 14, parJour: 2, quantites: q });
  console.log(JSON.stringify(q), c.join(' '), suites(c, 2));
  assert.deepEqual(suites(c, 2), []);
  assert(!memeJour(c, 2));
}
// Comparaison avec l'essai de TOUTES les répartitions
const q = PLAN.frequences.dejeuner; let mini = Infinity;
(function tout(c, r) {
  if (c.length === 7) { mini = Math.min(mini, noteEspacement(c, 1)); return; }
  for (const l in r) if (r[l]) tout([...c, l], { ...r, [l]: r[l] - 1 });
})([], q);
assert(Math.abs(noteEspacement(PLAN.menu.map(m => m.dej), 1) - mini) < 1e-6);
let mini2 = Infinity;
(function tout(c, r) {
  if (c.length === 12) { mini2 = Math.min(mini2, noteEspacement([...c, 'C', 'B'], 2)); return; }
  for (const l in r) if (r[l]) tout([...c, l], { ...r, [l]: r[l] - 1 });
})([], PLAN.frequences.plats);
console.log('Note plats', noteEspacement(cases, 2), '· meilleure possible sur 831 600', mini2);
console.log('OK');
