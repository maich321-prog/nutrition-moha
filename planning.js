// planning.js : range les repas de la semaine pour éloigner au maximum les repas identiques.
// On donne seulement "combien de fois" chaque repas revient (PLAN.frequences dans data.js).
// La semaine tourne en boucle : le dimanche soir est "à côté" du lundi midi.

// Hasard fixe : les mêmes données donnent toujours le même menu
function hasardFixe(graine) {
  return () => {
    graine = (Math.imul(graine, 1664525) + 1013904223) >>> 0;
    return graine / 4294967296;
  };
}

// Note d'une répartition (plus c'est bas, mieux c'est).
// parJour = nombre de cases par jour (1 = déjeuner, 2 = dîner + souper)
function noteEspacement(cases, parJour) {
  const n = cases.length, nbJours = n / parJour;
  let note = 0;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
    if (cases[a] !== cases[b]) continue;
    const dj = Math.floor(b / parJour) - Math.floor(a / parJour);
    const jours = Math.min(dj, nbJours - dj);
    const ecart = Math.min(b - a, n - (b - a));
    if (jours === 0) note += 100000;            // deux fois le même jour : à éviter absolument
    else if (jours === 1) note += 6000 / ecart; // deux jours de suite : soir → midi est le pire
    note += 400 / (ecart * ecart);              // sinon : le plus loin possible
  }
  return note;
}

// fixes = { numéro de case: lettre } ; interdit(lettre, case) ; bonus(cases) = petite note en plus
function repartir({ nombre, parJour = 1, quantites, fixes = {}, interdit = () => false, bonus = () => 0 }) {
  const libres = [...Array(nombre).keys()].filter(c => !(c in fixes));
  const repas = Object.entries(quantites).flatMap(([l, q]) => Array(q).fill(l));
  if (repas.length !== libres.length) throw new Error(`Planning : ${repas.length} repas pour ${libres.length} cases`);
  const alea = hasardFixe(60);
  const noter = cases => noteEspacement(cases, parJour) + bonus(cases)
    + libres.reduce((t, c) => t + (interdit(cases[c], c) ? 1000000 : 0), 0);

  let meilleur = null, meilleureNote = Infinity;
  for (let essai = 0; essai < 60; essai++) {
    const melange = repas.slice();
    for (let k = melange.length - 1; k > 0; k--) {
      const j = Math.floor(alea() * (k + 1));
      [melange[k], melange[j]] = [melange[j], melange[k]];
    }
    const cases = Array(nombre);
    Object.entries(fixes).forEach(([c, l]) => { cases[c] = l; });
    libres.forEach((c, k) => { cases[c] = melange[k]; });
    let note = noter(cases), mieux = true;
    while (mieux) { // on échange deux repas tant que ça améliore
      mieux = false;
      for (const a of libres) for (const b of libres) {
        if (a >= b || cases[a] === cases[b]) continue;
        [cases[a], cases[b]] = [cases[b], cases[a]];
        const nouvelle = noter(cases);
        if (nouvelle < note - 1e-9) { note = nouvelle; mieux = true; }
        else [cases[a], cases[b]] = [cases[b], cases[a]];
      }
    }
    if (note < meilleureNote - 1e-9) { meilleureNote = note; meilleur = cases.slice(); }
  }
  return meilleur;
}

function genererMenu(plan) {
  const f = plan.frequences, nbJours = plan.jours.length;
  const fixes = {}, special = {};
  Object.entries(plan.repasFixes).forEach(([jour, r]) => ['diner', 'souper'].forEach((m, k) => {
    if (!r[m]) return;
    fixes[jour * 2 + k] = r[m].plat;
    special[jour * 2 + k] = r[m];
  }));
  const plats = repartir({
    nombre: nbJours * 2, parJour: 2, quantites: f.plats, fixes,
    // La boîte du mercredi midi passe au congélateur
    interdit: (l, c) => c === plan.caseCongelee && plan.plats[l].congelation === false,
    // À espacement presque égal : moins de plats différents par préparation
    bonus: cases => plan.preparation.reduce((t, s) => t + new Set(s.cases.map(c => cases[c])).size, 0) * 5
  });
  const dej = repartir({ nombre: nbJours, quantites: f.dejeuner });
  const garniture = repartir({ nombre: nbJours, quantites: f.garnitures });
  return plan.jours.map((_, i) => ({
    dej: dej[i], garniture: garniture[i],
    diner: special[i * 2] || { plat: plats[i * 2] },
    souper: special[i * 2 + 1] || { plat: plats[i * 2 + 1] }
  }));
}

// Remplit "ce qu'on prépare" et "étapes" de chaque préparation d'après le menu
function genererPreparation(plan) {
  const moment = c => `${plan.jours[Math.floor(c / 2)].toLowerCase()} ${c % 2 ? 'souper' : 'dîner'}`;
  return plan.preparation.map(s => {
    const parPlat = {};
    s.cases.forEach(c => {
      const j = plan.menu[Math.floor(c / 2)];
      const l = (c % 2 ? j.souper : j.diner).plat;
      (parPlat[l] = parPlat[l] || []).push(c);
    });
    const lettres = Object.keys(parPlat).sort();
    const etapes = [...new Set(lettres.flatMap(l => plan.plats[l].etapes))];
    etapes.push(`Laisser refroidir, puis répartir dans les ${s.cases.length} boîtes.`);
    if (s.cases.includes(plan.caseCongelee)) {
      etapes.push('La boîte du mercredi midi va au congélateur (la sortir mardi soir).');
    }
    return {
      ...s, etapes, boites: `${s.cases.length} boîtes`,
      lots: lettres.map(l => {
        const n = parPlat[l].length;
        return `${n} × ${l} ${plan.plats[l].nom} (${plan.plats[l].lot.map(([q, t]) => `${q * n} ${t}`).join(', ')}) → ${parPlat[l].map(moment).join(' et ')}`;
      })
    };
  });
}

PLAN.menu = genererMenu(PLAN);
PLAN.preparation = genererPreparation(PLAN);
