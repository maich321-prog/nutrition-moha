// app.js : la logique de l'application (onglets, affichage, sauvegarde).
// Les données du plan sont dans data.js. Les données perso restent dans le téléphone.

// ===== Petites icônes (dessinées en SVG, pas besoin d'internet) =====
const ICONES = {
  jour: '<path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/><circle cx="12" cy="12" r="4"/>',
  semaine: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  courses: '<path d="M3 4h2l2.5 11h11L21 8H6.2"/><circle cx="9" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/>',
  prep: '<path d="M4 11h16v4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M2 11h20M9 7c0-1.5 1-2 1-3M14 7c0-1.5 1-2 1-3"/>',
  recettes: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
  poids: '<path d="M3 17l5-5 4 4 8-8"/><path d="M15 8h5v5"/>',
  objectif: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>'
};

// ===== Liste des onglets =====
const ONGLETS = [
  { id: 'jour',     court: 'Jour',     titre: "Aujourd'hui" },
  { id: 'semaine',  court: 'Semaine',  titre: 'Menu de la semaine' },
  { id: 'courses',  court: 'Courses',  titre: 'Courses' },
  { id: 'prep',     court: 'Prép',     titre: 'Préparation et recettes' },
  { id: 'objectif', court: 'Objectif', titre: 'Objectif 60 kg' }
];

// ===== Sauvegarde sur le téléphone (localStorage) =====
// Tout est rangé sous des clés qui commencent par "nm_" (nutrition moha).
const PREFIXE = 'nm_';
const Stock = {
  lire(cle, parDefaut) {
    try {
      const v = localStorage.getItem(PREFIXE + cle);
      return v === null ? parDefaut : JSON.parse(v);
    } catch (e) {
      return parDefaut;
    }
  },
  ecrire(cle, valeur) {
    localStorage.setItem(PREFIXE + cle, JSON.stringify(valeur));
  }
};

// ===== Dates =====
const UN_JOUR = 86400000;
const pad = n => String(n).padStart(2, '0');
// "2026-12-02" à partir d'une date (heure locale, pas UTC)
const cleDate = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const versDate = s => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j); };
const joursEntre = (a, b) => Math.round((versDate(b) - versDate(a)) / UN_JOUR);
const ajouterJours = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const dateLongue = d => d.toLocaleDateString('fr-BE', { weekday: 'long', day: 'numeric', month: 'long' });
const dateCourte = s => versDate(s).toLocaleDateString('fr-BE', { day: 'numeric', month: 'short' });

// Numéro du jour dans le menu : 0 = lundi … 6 = dimanche
const indexJour = (date = new Date()) => (date.getDay() + 6) % 7;

// ===== Nombres =====
const nf = n => n.toLocaleString('fr-BE');
const kg = n => n.toLocaleString('fr-BE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const signe = n => {
  const r = Math.round(n * 10) / 10; // évite les "−0,0" dus aux arrondis
  return (r > 0 ? '+' : r < 0 ? '−' : '±') + kg(Math.abs(r));
};

// =====================================================================
//  POIDS : pesées, courbe attendue et règles de la balance
// =====================================================================

// Toutes les pesées, triées, avec le départ (55,6 kg le 02/12) en premier
function lesPesees() {
  const liste = Stock.lire('pesees', []).slice().sort((a, b) => a.date.localeCompare(b.date));
  if (!liste.some(p => p.date === PLAN.depart.date)) {
    liste.unshift({ date: PLAN.depart.date, kg: PLAN.depart.poids, depart: true });
  }
  return liste;
}

// Poids attendu à une date : +0,4 kg par semaine depuis le départ, jamais plus de 60
function poidsAttendu(date) {
  const semaines = Math.max(0, joursEntre(PLAN.depart.date, date)) / 7;
  return Math.min(PLAN.objectif, PLAN.depart.poids + PLAN.gainParSemaine * semaines);
}

// Cherche la pesée faite entre min et max jours avant la pesée n° i
function peseeAvant(liste, i, min, max) {
  for (let j = i - 1; j >= 0; j--) {
    const ecart = joursEntre(liste[j].date, liste[i].date);
    if (ecart >= min && ecart <= max) return liste[j];
    if (ecart > max) break;
  }
  return null;
}

// Rejoue toutes les pesées dans l'ordre et applique les règles.
// Résultat : l'ajustement en cours + le message de la dernière pesée.
// niveau : -1 = sans les 2 tartines, 0 = normal, +1 = banane + lait le soir
function analyser() {
  const liste = lesPesees();
  let niveau = 0;
  let maintien = false;
  let message = null;

  liste.forEach((p, i) => {
    const attendu = poidsAttendu(p.date);
    const semaine = peseeAvant(liste, i, 5, 9);
    const deuxSem = peseeAvant(liste, i, 12, 16);
    // Arrondi à 0,1 kg (sinon 56,5 − 55,9 donne 0,6000001 et la règle se trompe)
    const arr = n => Math.round(n * 10) / 10;
    const gain7 = semaine ? arr(p.kg - semaine.kg) : null;
    const gain14 = deuxSem ? arr(p.kg - deuxSem.kg) : null;
    let m;

    if (p.kg > PLAN.objectif) {
      maintien = true;
      m = { type: 'alerte', titre: 'Attention : plus de 60,0 kg !',
            texte: "Tu dépasses ta catégorie. Retire les 2 tartines de 17 h et pas d'extra. Parles-en à ton coach avant la prochaine compétition." };
    } else if (p.kg >= PLAN.maintienDes) {
      maintien = true;
      m = { type: 'maintien', titre: 'Objectif atteint : maintien',
            texte: 'Tu es à 59,5 kg ou plus. On arrête de monter : retire les 2 tartines de la collation de 17 h. Ne jamais dépasser 60,0 kg à la pesée.' };
    } else if (maintien && p.kg < 59.2) {
      maintien = false;
      niveau = 0;
      m = { type: 'plus', titre: 'Tu redescends',
            texte: 'Tu es passé sous 59,2 kg : remets les 2 tartines de 17 h (plan normal).' };
    } else if (maintien) {
      m = { type: 'maintien', titre: 'Maintien',
            texte: 'Reste comme ça, sans les 2 tartines de 17 h.' };
    } else if (gain7 !== null && gain7 > 0.6) {
      niveau = Math.max(-1, niveau - 1);
      m = { type: 'moins', titre: 'Ça monte trop vite',
            texte: `${signe(gain7)} kg en une semaine (plus de +0,6). Retire les 2 tartines de la collation de 17 h.` };
    } else if (gain14 !== null && gain14 < 0.5) {
      niveau = Math.min(1, niveau + 1);
      m = { type: 'plus', titre: 'Ça ne monte pas assez',
            texte: `${signe(gain14)} kg sur 2 semaines (moins de +0,5). ` +
                   (niveau === 1 ? 'Ajoute 1 banane + 250 ml de lait avant de dormir (+250 kcal).'
                                 : 'Remets les 2 tartines de la collation de 17 h.') };
    } else if (p.depart) {
      m = { type: 'ok', titre: 'Départ', texte: 'Point de départ du plan : 55,6 kg. Prochaine pesée mercredi prochain, à jeun.' };
    } else {
      m = { type: 'ok', titre: 'Bien, continue !',
            texte: (gain7 !== null ? `${signe(gain7)} kg cette semaine. ` : '') + 'Tu suis le plan, ne change rien.' };
    }
    m.date = p.date;
    m.kg = p.kg;
    m.attendu = attendu;
    message = m;
  });

  const ajustement = maintien ? 'maintien' : niveau === 1 ? 'plus' : niveau === -1 ? 'moins' : 'normal';
  return { ajustement, message, liste };
}

const AJUSTEMENTS = {
  normal:   { nom: 'Plan normal', texte: 'Tout le plan, sans changement.' },
  plus:     { nom: 'En plus', texte: '+ 1 banane et 250 ml de lait avant de dormir.' },
  moins:    { nom: 'Sans tartines', texte: 'Collation de 17 h sans les 2 tartines.' },
  maintien: { nom: 'Maintien', texte: 'Collation de 17 h sans les 2 tartines. Rester sous 60,0 kg.' }
};

// =====================================================================
//  MENU : repas du jour et totaux
// =====================================================================

// Les repas d'un jour (5, ou 6 avec l'extra du soir), ajustement compris
function repasDuJour(i, ajustement = analyser().ajustement) {
  const m = PLAN.menu[i];
  const liste = PLAN.momentsDuJour.map(moment => {
    let r;
    if (moment.id === 'dej') {
      r = { lettre: m.dej, type: 'dej', ...PLAN.dejeuner[m.dej], recette: 'dej-' + m.dej };
    } else if (moment.id === 'coll10') {
      const garniture = PLAN.collation10.garnitures[m.garniture];
      r = { ...PLAN.collation10, recette: 'coll10',
            ingredients: PLAN.collation10.ingredients.map(x => x.startsWith('1 garniture') ? garniture : x) };
    } else if (moment.id === 'coll17') {
      r = { ...PLAN.collation17, recette: 'coll17' };
      if (ajustement === 'moins' || ajustement === 'maintien') {
        r = { ...r, macros: PLAN.sansTartines, ajuste: 'Sans les 2 tartines (règle de la balance).',
              ingredients: r.ingredients.filter(x => !x.includes('tartines')) };
      }
    } else {
      const choix = m[moment.id];
      r = { lettre: choix.plat, type: 'plat', ...PLAN.plats[choix.plat], recette: 'plat-' + choix.plat };
      if (choix.texte) { r.nom = choix.texte; r.note = `Macros comptées comme le plat ${choix.plat}.`; }
    }
    return { moment, ...r };
  });
  if (ajustement === 'plus') {
    liste.push({ moment: { id: 'nuit', heure: 'Avant de dormir', nom: 'En plus' },
                 ...PLAN.extraSoir, ajuste: 'Ajouté par la règle de la balance.' });
  }
  return liste;
}

const somme = liste => liste.reduce((t, r) => ({
  kcal: t.kcal + r.macros.kcal, g: t.g + r.macros.g, p: t.p + r.macros.p, l: t.l + r.macros.l
}), { kcal: 0, g: 0, p: 0, l: 0 });

// Total des macros d'un jour (calculé, pas tapé à la main)
const totalJour = (i, ajustement) => somme(repasDuJour(i, ajustement));

// ===== Petits morceaux d'affichage =====
function macrosHTML(m) {
  return `<div class="macros">
    <span class="mac kcal"><b>${nf(m.kcal)}</b> kcal</span>
    <span class="mac glu"><b>${m.g}</b> g gluc.</span>
    <span class="mac pro"><b>${m.p}</b> g prot.</span>
    <span class="mac lip"><b>${m.l}</b> g lip.</span>
  </div>`;
}
const badge = (lettre, type) => `<span class="badge ${type}">${lettre}</span>`;
const liste = items => `<ul class="ingredients">${items.map(x => `<li>${x}</li>`).join('')}</ul>`;
const pageVide = (emoji, texte) => `<div class="carte vide"><div class="gros">${emoji}</div>${texte}</div>`;
function caseACocher(action, id, coche, contenu) {
  return `<label class="case ${coche ? 'faite' : ''}">
    <input type="checkbox" data-action="${action}" data-id="${id}" ${coche ? 'checked' : ''}>
    <span class="coche" aria-hidden="true"></span>
    <span class="case-texte">${contenu}</span>
  </label>`;
}

// =====================================================================
//  ONGLET AUJOURD'HUI
// =====================================================================
let decalageJour = 0; // 0 = aujourd'hui, 1 = demain, -1 = hier…

function pageJour() {
  const date = ajouterJours(new Date(), decalageJour);
  const cle = cleDate(date);
  const i = indexJour(date);
  const { ajustement } = analyser();
  const repas = repasDuJour(i, ajustement);
  const coches = Stock.lire('coches', {})[cle] || [];
  const total = somme(repas);
  const mange = somme(repas.filter(r => coches.includes(r.moment.id)));
  const pourcent = Math.min(100, Math.round(mange.kcal / total.kcal * 100));
  const nbFaits = repas.filter(r => coches.includes(r.moment.id)).length;

  const libelleJour = decalageJour === 0 ? "Aujourd'hui" : decalageJour === 1 ? 'Demain'
                    : decalageJour === -1 ? 'Hier' : PLAN.jours[i];

  const rappels = (PLAN.rappels[i] || []).map(t => `<li>${t}</li>`).join('');
  const pesee = i === 2 && decalageJour === 0
    ? `<a class="bouton plein" href="#poids">⚖️ Entrer mon poids</a>` : '';

  const cartes = repas.map(r => {
    const fait = coches.includes(r.moment.id);
    const titre = `${r.lettre ? badge(r.lettre, r.type) : ''}${r.nom}`;
    // Avec une recette : toute la carte (sauf la case) ouvre la recette
    const balise = r.recette ? `a href="#recettes/${r.recette}"` : 'div';
    const fin = r.recette ? 'a' : 'div';
    return `
      <article class="carte repas ${fait ? 'fait' : ''}">
        <label class="case-seule" aria-label="Repas mangé : ${r.moment.nom} ${r.moment.heure}">
          <input type="checkbox" data-action="repas" data-id="${r.moment.id}" ${fait ? 'checked' : ''}>
          <span class="coche" aria-hidden="true"></span>
        </label>
        <${balise} class="repas-corps">
          <span class="moment">${r.moment.heure} · ${r.moment.nom}</span>
          <span class="repas-nom">${titre}${r.recette ? '<span class="fleche" aria-hidden="true">›</span>' : ''}</span>
          <div class="repas-detail">
            ${liste(r.ingredients)}
            ${r.note ? `<p class="note">${r.note}</p>` : ''}
            ${r.ajuste ? `<p class="ajuste">${r.ajuste}</p>` : ''}
            ${macrosHTML(r.macros)}
          </div>
        </${fin}>
      </article>`;
  }).join('');

  return `
    <div class="nav-jour">
      <button class="rond" data-action="jour" data-id="-1" aria-label="Jour précédent">‹</button>
      <div>
        <strong>${libelleJour}</strong>
        <span>${dateLongue(date)}</span>
      </div>
      <button class="rond" data-action="jour" data-id="1" aria-label="Jour suivant">›</button>
    </div>
    ${decalageJour !== 0 ? `<button class="lien" data-action="jour" data-id="0">Revenir à aujourd'hui</button>` : ''}

    <section class="carte resume">
      <div class="resume-haut">
        <div><span class="gros-chiffre">${nf(mange.kcal)}</span> / ${nf(total.kcal)} kcal</div>
        <div class="petit">${nbFaits} / ${repas.length} repas</div>
      </div>
      <div class="barre"><div style="width:${pourcent}%"></div></div>
      <p class="petit">Total du jour</p>
      ${macrosHTML(total)}
      ${ajustement !== 'normal' ? `<p class="ajuste">Ajustement en cours : <b>${AJUSTEMENTS[ajustement].nom}</b>. ${AJUSTEMENTS[ajustement].texte}</p>` : ''}
    </section>

    ${rappels ? `<div class="carte rappel"><ul>${rappels}</ul>${pesee}</div>` : pesee}
    ${cartes}`;
}

function cocherRepas(id, coche) {
  const date = cleDate(ajouterJours(new Date(), decalageJour));
  const toutes = Stock.lire('coches', {});
  const jour = new Set(toutes[date] || []);
  coche ? jour.add(id) : jour.delete(id);
  toutes[date] = [...jour];
  // On ne garde que les 60 derniers jours
  const limite = cleDate(ajouterJours(new Date(), -60));
  Object.keys(toutes).forEach(d => { if (d < limite) delete toutes[d]; });
  Stock.ecrire('coches', toutes);
}

// =====================================================================
//  ONGLET SEMAINE
// =====================================================================
const GARNI_COURT = { thon: 'Thon', poulet: 'Poulet', oeufs: 'Œufs' };

function pageSemaine() {
  const auj = indexJour();
  const { ajustement } = analyser();
  const lignes = PLAN.menu.map((m, i) => {
    const t = totalJour(i, ajustement);
    const plat = c => `${badge(c.plat, 'plat')}<small>${c.court || PLAN.plats[c.plat].nom.split('-')[0]}</small>`;
    return `
      <tr class="${i === auj ? 'aujourdhui' : ''}">
        <th scope="row">${PLAN.jours[i].slice(0, 3)}${i === auj ? '<em>auj.</em>' : ''}</th>
        <td>${badge(m.dej, 'dej')}</td>
        <td><small>${GARNI_COURT[m.garniture]}</small></td>
        <td>${plat(m.diner)}</td>
        <td>${plat(m.souper)}</td>
        <td class="num">${nf(t.kcal)}</td>
      </tr>
      <tr class="detail ${i === auj ? 'aujourdhui' : ''}">
        <td colspan="6">${t.g} g gluc. · ${t.p} g prot. · ${t.l} g lip.</td>
      </tr>`;
  }).join('');

  const legende = (l, type) => Object.entries(l)
    .map(([lettre, r]) => `<li>${badge(lettre, type)} ${r.nom}</li>`).join('');

  return `
    <div class="carte tableau-carte">
      <table class="semaine">
        <thead>
          <tr><th></th><th>Déj.</th><th>10 h</th><th>Dîner</th><th>Souper</th><th class="num">kcal</th></tr>
        </thead>
        <tbody>${lignes}</tbody>
      </table>
    </div>
    <p class="note">Collation de 17 h tous les jours. Cible : environ ${nf(PLAN.cible.kcal)} kcal,
      ${PLAN.cible.g} g gluc., ${PLAN.cible.p} g prot., ${PLAN.cible.l} g lip.
      ${ajustement !== 'normal' ? `<br>Totaux avec l'ajustement en cours : ${AJUSTEMENTS[ajustement].nom}.` : ''}</p>
    <div class="carte">
      <h2>Légende</h2>
      <h3>Déjeuner</h3>
      <ul class="legende">${legende(PLAN.dejeuner, 'dej')}</ul>
      <h3>Dîner et souper</h3>
      <ul class="legende">${legende(PLAN.plats, 'plat')}</ul>
      <p class="note">Les quantités sont dans l'onglet Prép → Recettes.</p>
    </div>`;
}

// =====================================================================
//  ONGLET COURSES
// =====================================================================
function pageCourses() {
  const coches = Stock.lire('courses', []);
  const total = PLAN.courses.reduce((n, r) => n + r.articles.length, 0);
  const faits = PLAN.courses.flatMap(r => r.articles).filter(a => coches.includes(a)).length;
  const rayons = PLAN.courses.map(r => `
    <section class="carte">
      <h2>${r.rayon}</h2>
      ${r.articles.map(a => {
        const id = a; // le nom, pour que les coches suivent l'article si la liste change
        return caseACocher('course', id, coches.includes(id), a);
      }).join('')}
    </section>`).join('');

  return `
    <div class="carte resume">
      <div class="resume-haut">
        <div><span class="gros-chiffre">${faits}</span> / ${total} articles</div>
        <button class="bouton petit-bouton" data-action="vider" data-id="courses">Tout décocher</button>
      </div>
      <div class="barre"><div style="width:${Math.round(faits / total * 100)}%"></div></div>
      <p class="petit">Un passage le samedi : Aldi/Lidl + boucherie halal, environ 60 à 70 €.</p>
    </div>
    ${rayons}`;
}

// =====================================================================
//  ONGLET PRÉPARATION
// =====================================================================
let sousVue = 'prep'; // 'prep' ou 'recettes' dans l'onglet Prép

function pageCuisine() {
  const choix = [['prep', '🍳 Préparation'], ['recettes', '📖 Recettes']].map(([id, nom]) =>
    `<a class="segment ${sousVue === id ? 'choisi' : ''}" href="#${id}">${nom}</a>`).join('');
  return `<nav class="segments" data-vue="${sousVue}">${choix}</nav>${sousVue === 'recettes' ? pageRecettes() : pagePrep()}`;
}

function pagePrep() {
  const coches = Stock.lire('prep', []);
  const auj = indexJour();
  // Prochaine prep : dimanche (6) ou mercredi (2)
  const prochaine = auj <= 2 ? 'mercredi' : 'dimanche';
  // La prochaine prep s'affiche en premier
  const ordre = PLAN.preparation.slice().sort((a, b) => (b.id === prochaine) - (a.id === prochaine));
  const sessions = ordre.map(s => {
    const ids = s.etapes.map(e => `${s.id}-${e}`);
    const faits = ids.filter(id => coches.includes(id)).length;
    return `
      <section class="carte ${s.id === prochaine ? 'en-avant' : ''}">
        <div class="resume-haut">
          <h2>${s.titre}${s.id === prochaine ? ' <span class="etiquette">prochaine</span>' : ''}</h2>
          <span class="petit">${faits} / ${ids.length}</span>
        </div>
        <p class="petit">${s.duree} · ${s.boites}</p>
        <h3>Ce qu'on prépare</h3>
        ${liste(s.lots)}
        <h3>Étapes</h3>
        ${s.etapes.map(e => caseACocher('prep', `${s.id}-${e}`, coches.includes(`${s.id}-${e}`), e)).join('')}
        <button class="bouton petit-bouton" data-action="vider" data-id="prep-${s.id}">Tout décocher</button>
      </section>`;
  }).join('');

  return `
    ${sessions}
    <section class="carte">
      <h2>Conservation</h2>
      ${liste(PLAN.conservation)}
    </section>
    <section class="carte">
      <h2>Matériel</h2>
      ${liste(PLAN.materiel)}
    </section>`;
}

// =====================================================================
//  ONGLET RECETTES
// =====================================================================
function carteRecette(r, lettre, type, extra = '', id = '') {
  return `
    <article class="carte recette" ${id ? `id="r-${id}"` : ''}>
      <h3>${lettre ? badge(lettre, type) : ''}${r.nom}</h3>
      ${liste(r.ingredients)}
      ${extra}
      ${r.note ? `<p class="note">${r.note}</p>` : ''}
      ${macrosHTML(r.macros)}
    </article>`;
}

function pageRecettes() {
  const c10 = PLAN.collation10;
  const garnis = `<p class="sous">Garniture selon le jour :</p>${liste(Object.values(c10.garnitures))}`;
  return `
    <h2 class="section">Déjeuner · 6 h</h2>
    ${Object.entries(PLAN.dejeuner).map(([l, r]) => carteRecette(r, l, 'dej', '', 'dej-' + l)).join('')}

    <div class="carte rappel"><b>🍞 Le pain en tranches ou en baguette</b><p class="petit">${PLAN.reperePain}</p></div>

    <h2 class="section">Collations</h2>
    ${carteRecette({ ...c10, nom: '10 h · ' + c10.nom }, '', '', garnis, 'coll10')}
    ${carteRecette({ ...PLAN.collation17, nom: '17 h · ' + PLAN.collation17.nom }, '', '', '', 'coll17')}

    <h2 class="section">Dîner et souper</h2>
    <p class="note">Quantités crues, pour 1 portion.</p>
    ${Object.entries(PLAN.plats).map(([l, r]) => carteRecette(r, l, 'plat', '', 'plat-' + l)).join('')}`;
}

// =====================================================================
//  ONGLET POIDS
// =====================================================================
function messageHTML(m) {
  if (!m) return '';
  const ecart = m.kg - m.attendu;
  return `
    <section class="carte message ${m.type}">
      <h2>${m.titre}</h2>
      <p>${m.texte}</p>
      <p class="petit">Pesée du ${dateCourte(m.date)} : <b>${kg(m.kg)} kg</b> ·
        attendu ${kg(m.attendu)} kg (${signe(ecart)} kg)</p>
    </section>`;
}

function graphique(liste) {
  const L = 340, H = 230, g = 36, d = 10, h = 12, b = 26; // marges gauche, droite, haut, bas
  const debut = PLAN.depart.date;
  const derniere = liste[liste.length - 1].date;
  const finPlan = cleDate(ajouterJours(versDate(debut), 7 * 13));
  const fin = derniere > finPlan ? cleDate(ajouterJours(versDate(derniere), 7)) : finPlan;
  const nbJours = joursEntre(debut, fin);
  const minKg = Math.min(55, ...liste.map(p => Math.floor(p.kg - 0.3)));
  const maxKg = Math.max(61, ...liste.map(p => Math.ceil(p.kg + 0.3)));
  const x = date => g + (L - g - d) * joursEntre(debut, date) / nbJours;
  const y = v => h + (H - h - b) * (maxKg - v) / (maxKg - minKg);

  // Graduations
  let grille = '';
  for (let v = minKg; v <= maxKg; v++) {
    grille += `<line x1="${g}" x2="${L - d}" y1="${y(v)}" y2="${y(v)}" class="g-grille"/>
               <text x="${g - 6}" y="${y(v) + 4}" class="g-texte" text-anchor="end">${v}</text>`;
  }
  for (let s = 0; s * 7 <= nbJours; s += 4) {
    const date = cleDate(ajouterJours(versDate(debut), s * 7));
    grille += `<text x="${x(date)}" y="${H - 8}" class="g-texte" text-anchor="middle">${dateCourte(date)}</text>`;
  }

  // Courbe attendue : de 55,6 jusqu'à 60, puis plat
  const semainesMax = (PLAN.objectif - PLAN.depart.poids) / PLAN.gainParSemaine;
  const date60 = cleDate(ajouterJours(versDate(debut), Math.round(semainesMax * 7)));
  const attendue = `M${x(debut)},${y(PLAN.depart.poids)} L${x(date60)},${y(PLAN.objectif)} L${x(fin)},${y(PLAN.objectif)}`;

  const reelle = liste.map((p, k) => `${k ? 'L' : 'M'}${x(p.date)},${y(p.kg)}`).join(' ');
  const points = liste.map(p =>
    `<circle cx="${x(p.date)}" cy="${y(p.kg)}" r="4" class="g-point ${p.kg > PLAN.objectif ? 'trop' : ''}"/>`).join('');

  return `
    <svg viewBox="0 0 ${L} ${H}" class="graphique" role="img" aria-label="Graphique du poids">
      ${grille}
      <line x1="${g}" x2="${L - d}" y1="${y(PLAN.objectif)}" y2="${y(PLAN.objectif)}" class="g-limite"/>
      <text x="${L - d}" y="${y(PLAN.objectif) - 5}" class="g-texte g-rouge" text-anchor="end">60 kg max</text>
      <path d="${attendue}" class="g-attendu"/>
      <path d="${reelle}" class="g-reel"/>
      ${points}
    </svg>
    <div class="g-legende">
      <span><i class="l-reel"></i> Mon poids</span>
      <span><i class="l-attendu"></i> Attendu (+0,4 kg/sem.)</span>
      <span><i class="l-limite"></i> Limite 60 kg</span>
    </div>`;
}

function pagePoids() {
  const { message, liste: pesees } = analyser();
  const aujourdhui = cleDate(new Date());
  const historique = pesees.slice().reverse().map((p, k, tout) => {
    const avant = tout[k + 1];
    const diff = avant ? `<span class="diff ${p.kg - avant.kg >= 0 ? 'haut' : 'bas'}">${signe(p.kg - avant.kg)}</span>` : '';
    return `<li>
      <span>${dateCourte(p.date)}${p.depart ? ' <small>(départ)</small>' : ''}</span>
      <span><b>${kg(p.kg)} kg</b> ${diff}</span>
      ${p.depart ? '<span></span>' : `<button class="suppr" data-action="suppr-pesee" data-id="${p.date}" aria-label="Supprimer la pesée du ${dateCourte(p.date)}">✕</button>`}
    </li>`;
  }).join('');

  return `
    <section class="carte" id="pesee">
      <h2>Nouvelle pesée</h2>
      <p class="petit">Le mercredi matin, à jeun, en caleçon.</p>
      <form id="form-pesee" class="form-pesee">
        <label>Date<input type="date" name="date" value="${aujourdhui}" max="${aujourdhui}" required></label>
        <label>Poids (kg)<input type="number" name="kg" step="0.1" min="40" max="80" inputmode="decimal" placeholder="55,6" required></label>
        <button class="bouton plein" type="submit">Enregistrer</button>
      </form>
    </section>
    ${messageHTML(message)}
    <section class="carte">
      <h2>Graphique</h2>
      ${graphique(pesees)}
    </section>
    <section class="carte">
      <h2>Historique</h2>
      <ul class="historique">${historique}</ul>
    </section>`;
}

function enregistrerPesee(date, valeur) {
  const pesees = Stock.lire('pesees', []).filter(p => p.date !== date);
  pesees.push({ date, kg: Math.round(valeur * 10) / 10 });
  Stock.ecrire('pesees', pesees);
}

// =====================================================================
//  ONGLET OBJECTIF
// =====================================================================
function pageObjectif() {
  const { ajustement, liste: pesees } = analyser();
  const actuel = pesees[pesees.length - 1];
  const depart = PLAN.depart.poids;
  const fait = Math.max(0, actuel.kg - depart);
  const aFaire = PLAN.objectif - depart;
  const pourcent = Math.max(0, Math.min(100, Math.round(fait / aFaire * 100)));
  const reste = Math.max(0, PLAN.objectif - actuel.kg);
  const semaines = Math.ceil(reste / PLAN.gainParSemaine);
  const dateFin = ajouterJours(versDate(actuel.date), semaines * 7);
  const c = PLAN.cible;

  return `
    <section class="carte">
      <div class="objectif-chiffres">
        <div><span class="petit">Départ</span><b>${kg(depart)} kg</b><small>${dateCourte(PLAN.depart.date)}</small></div>
        <div class="centre"><span class="petit">Maintenant</span><b class="gros-chiffre">${kg(actuel.kg)} kg</b><small>${dateCourte(actuel.date)}</small></div>
        <div><span class="petit">Objectif</span><b>${kg(PLAN.objectif)} kg</b><small>catégorie −60</small></div>
      </div>
      <div class="barre grande"><div style="width:${pourcent}%"></div></div>
      <p class="petit">${pourcent} % du chemin · ${reste > 0
        ? `encore ${kg(reste)} kg, environ ${semaines} semaine${semaines > 1 ? 's' : ''} (vers le ${dateFin.toLocaleDateString('fr-BE', { day: 'numeric', month: 'long' })})`
        : 'objectif atteint, on reste stable'}</p>
    </section>

    ${pagePoids()}

    <section class="carte">
      <h2>Chaque jour</h2>
      ${macrosHTML(c)}
      <p class="note">+${kg(PLAN.gainParSemaine)} kg par semaine, puis stable à 60 kg. Halal.</p>
    </section>

    <section class="carte">
      <h2>Ajustement en cours</h2>
      <p><b>${AJUSTEMENTS[ajustement].nom}</b> · ${AJUSTEMENTS[ajustement].texte}</p>
      <p class="note">Calculé tout seul à partir de tes pesées.</p>
    </section>

    <section class="carte">
      <h2>Règles de la balance</h2>
      <p class="petit">Chaque mercredi matin, à jeun, en caleçon.</p>
      ${liste(PLAN.regles)}
    </section>

    <section class="carte">
      <h2>Thème</h2>
      <div class="choix-theme">
        ${[['sombre', '🌙 Sombre'], ['clair', '☀️ Clair']].map(([id, nom]) =>
          `<button class="bouton ${Stock.lire('theme', 'sombre') === id ? 'choisi' : ''}" data-action="theme" data-id="${id}">${nom}</button>`).join('')}
      </div>
    </section>

    <section class="carte">
      <h2>Mes données</h2>
      <p class="petit">Tes pesées et tes cases cochées restent seulement dans ce téléphone.
        Fais une copie de temps en temps (ou avant de changer de téléphone).</p>
      <div class="boutons">
        <button class="bouton" data-action="exporter">⬇️ Exporter</button>
        <label class="bouton">⬆️ Importer<input type="file" accept="application/json,.json" data-action="importer" hidden></label>
      </div>
    </section>`;
}

// ===== Export / import (fichier JSON) =====
async function exporter() {
  const donnees = { app: 'nutrition-moha', version: 1, exporte: new Date().toISOString(), donnees: {} };
  for (let k = 0; k < localStorage.length; k++) {
    const cle = localStorage.key(k);
    if (cle.startsWith(PREFIXE)) donnees.donnees[cle] = localStorage.getItem(cle);
  }
  const nom = `nutrition-moha-${cleDate(new Date())}.json`;
  const fichier = new File([JSON.stringify(donnees, null, 2)], nom, { type: 'application/json' });
  // Sur téléphone : menu "Partager" (WhatsApp, Drive, mail…). Sinon : téléchargement.
  if (navigator.canShare && navigator.canShare({ files: [fichier] })) {
    try { await navigator.share({ files: [fichier], title: 'Mes données nutrition' }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(fichier);
  lien.download = nom;
  lien.click();
  setTimeout(() => URL.revokeObjectURL(lien.href), 1000);
}

function importer(fichier) {
  const lecteur = new FileReader();
  lecteur.onload = () => {
    try {
      const contenu = JSON.parse(lecteur.result);
      if (contenu.app !== 'nutrition-moha' || !contenu.donnees) throw new Error('mauvais fichier');
      if (!confirm('Remplacer les données de ce téléphone par celles du fichier ?')) return;
      Object.keys(localStorage).filter(c => c.startsWith(PREFIXE)).forEach(c => localStorage.removeItem(c));
      Object.entries(contenu.donnees).forEach(([c, v]) => { if (c.startsWith(PREFIXE)) localStorage.setItem(c, v); });
      alert('Données importées ✔');
      ouvrir('objectif');
    } catch (e) {
      alert("Ce fichier n'est pas une sauvegarde de Nutrition Moha.");
    }
  };
  lecteur.readAsText(fichier);
}

// =====================================================================
//  NAVIGATION ET CLICS
// =====================================================================
const PAGES = {
  jour: pageJour, semaine: pageSemaine, courses: pageCourses, prep: pageCuisine, objectif: pageObjectif
};
// Adresses spéciales : #recettes → onglet Prép (vue Recettes), #poids → onglet Objectif
const ALIAS = { recettes: 'prep', poids: 'objectif' };
let ongletActuel = 'jour';
let adresseActuelle = 'jour';

function dessinerOnglets(actif, nouveau = false) {
  document.getElementById('onglets').innerHTML = ONGLETS.map(o => `
    <button class="onglet ${o.id === actif ? 'actif' : ''} ${o.id === actif && nouveau ? 'saute' : ''}" data-id="${o.id}"
            aria-label="${o.titre}" ${o.id === actif ? 'aria-current="page"' : ''}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
           stroke-linecap="round" stroke-linejoin="round">${ICONES[o.id]}</svg>
      <span>${o.court}</span>
    </button>`).join('');
}

// Redessine la page ouverte (garde la position de l'écran si "garderPosition")
// adresse : "jour", "prep", "recettes", "recettes/plat-A", "poids"…
// ===== Animations =====
const MOUVEMENT = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let directionForcee = null;   // 'droite' ou 'gauche' (flèches des jours)
let dernierCoche = null;      // case qui vient d'être cochée (petit "pop")

// La page glisse : depuis la droite si on avance, depuis la gauche si on recule
function glisser(sens) {
  const c = document.getElementById('contenu');
  c.classList.remove('entre-droite', 'entre-gauche');
  if (!MOUVEMENT || !sens) return;
  void c.offsetWidth; // relance l'animation
  c.classList.add('entre-' + sens);
}

// Les barres partent de leur ancienne largeur (ou de 0) et se remplissent
function animerBarres(anciennes) {
  const barres = [...document.querySelectorAll('#contenu .barre > div')];
  barres.forEach((b, k) => {
    const vers = b.style.width;
    b.style.transition = 'none';
    b.style.width = anciennes[k] ?? '0%';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      b.style.transition = '';
      b.style.width = vers;
    }));
  });
}

function ouvrir(adresse, garderPosition = false) {
  const [base, cible] = (adresse || 'jour').split('/');
  const id = ALIAS[base] || base;
  const onglet = ONGLETS.find(o => o.id === id) || ONGLETS[0];
  const ancienOnglet = ongletActuel;
  const ancienneVue = sousVue;
  if (onglet.id !== ongletActuel) decalageJour = 0;
  if (base === 'recettes') sousVue = 'recettes';
  else if (base === 'prep') sousVue = 'prep';

  // Sens du glissement
  let sens = null;
  if (!garderPosition) {
    const avant = ONGLETS.findIndex(o => o.id === ancienOnglet);
    const apres = ONGLETS.findIndex(o => o.id === onglet.id);
    if (directionForcee) sens = directionForcee;
    else if (cible) sens = 'droite';
    else if (apres !== avant) sens = apres > avant ? 'droite' : 'gauche';
    else if (sousVue !== ancienneVue) sens = sousVue === 'recettes' ? 'droite' : 'gauche';
    else sens = 'droite';
  }
  directionForcee = null;

  ongletActuel = onglet.id;
  adresseActuelle = adresse || 'jour';
  const y = window.scrollY;
  const anciennesBarres = garderPosition
    ? [...document.querySelectorAll('#contenu .barre > div')].map(b => b.style.width) : [];
  document.body.classList.toggle('sans-titre', onglet.id === 'jour'); // pas de titre en haut sur Jour
  document.getElementById('titre').textContent = onglet.titre;
  document.getElementById('contenu').innerHTML = PAGES[onglet.id]();
  dessinerOnglets(onglet.id, onglet.id !== ancienOnglet);
  window.scrollTo(0, garderPosition ? y : 0);
  glisser(sens);
  animerBarres(anciennesBarres);

  // Le curseur Préparation / Recettes glisse d'un côté à l'autre
  const seg = document.querySelector('.segments');
  if (seg && MOUVEMENT && ancienneVue !== sousVue && ancienOnglet === onglet.id) {
    seg.dataset.vue = ancienneVue;
    requestAnimationFrame(() => requestAnimationFrame(() => { seg.dataset.vue = sousVue; }));
  }

  // Petit "pop" sur la case qu'on vient de cocher
  if (dernierCoche) {
    const el = document.querySelector(`#contenu input[data-id="${CSS.escape(dernierCoche)}"]`);
    if (el && el.checked) el.closest('label').classList.add('pop');
    dernierCoche = null;
  }

  // Aller en douceur à une recette (#recettes/plat-A) ou à la pesée (#poids)
  const vise = cible ? document.getElementById('r-' + cible)
             : base === 'poids' ? document.getElementById('pesee') : null;
  if (vise && !garderPosition) {
    const haut = vise.getBoundingClientRect().top + window.scrollY - 80;
    setTimeout(() => {
      window.scrollTo({ top: haut, behavior: MOUVEMENT ? 'smooth' : 'auto' });
      vise.classList.add('surligne');
    }, MOUVEMENT ? 220 : 0);
  }
}
const rafraichir = () => ouvrir(adresseActuelle, true);

document.getElementById('onglets').addEventListener('click', e => {
  const bouton = e.target.closest('.onglet');
  if (bouton) location.hash = bouton.dataset.id;
});
window.addEventListener('hashchange', () => ouvrir(location.hash.slice(1)));

const contenu = document.getElementById('contenu');

// Cases à cocher et fichier importé
contenu.addEventListener('change', e => {
  const el = e.target;
  const { action, id } = el.dataset;
  if (el.checked) dernierCoche = id;
  if (action === 'repas') cocherRepas(id, el.checked);
  else if (action === 'course' || action === 'prep') {
    const cle = action === 'course' ? 'courses' : 'prep';
    const set = new Set(Stock.lire(cle, []));
    el.checked ? set.add(id) : set.delete(id);
    Stock.ecrire(cle, [...set]);
  } else if (action === 'importer') {
    if (el.files[0]) importer(el.files[0]);
    return;
  } else return;
  rafraichir();
});

// Boutons
contenu.addEventListener('click', e => {
  const el = e.target.closest('button[data-action]');
  if (!el) return;
  const { action, id } = el.dataset;
  if (action === 'jour') {
    const avant = decalageJour;
    decalageJour = id === '0' ? 0 : decalageJour + Number(id);
    directionForcee = decalageJour >= avant ? 'droite' : 'gauche';
    ouvrir('jour');
  } else if (action === 'vider') {
    if (id === 'courses') Stock.ecrire('courses', []);
    else {
      const session = id.replace('prep-', '');
      Stock.ecrire('prep', Stock.lire('prep', []).filter(x => !x.startsWith(session + '-')));
    }
    rafraichir();
  } else if (action === 'suppr-pesee') {
    if (confirm(`Supprimer la pesée du ${dateCourte(id)} ?`)) {
      Stock.ecrire('pesees', Stock.lire('pesees', []).filter(p => p.date !== id));
      rafraichir();
    }
  } else if (action === 'exporter') {
    exporter();
  } else if (action === 'theme') {
    Stock.ecrire('theme', id);
    appliquerTheme();
    rafraichir();
  }
});

// Formulaire de pesée
contenu.addEventListener('submit', e => {
  if (e.target.id !== 'form-pesee') return;
  e.preventDefault();
  const f = new FormData(e.target);
  const valeur = parseFloat(String(f.get('kg')).replace(',', '.'));
  if (!f.get('date') || isNaN(valeur)) return;
  enregistrerPesee(f.get('date'), valeur);
  rafraichir();
  document.querySelector('.message')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
});

// ===== Thème sombre (par défaut) ou clair =====
function appliquerTheme() {
  const clair = Stock.lire('theme', 'sombre') === 'clair';
  if (clair) document.documentElement.dataset.theme = 'clair';
  else delete document.documentElement.dataset.theme;
  // Couleur de la barre du téléphone (en haut)
  document.querySelector('meta[name=theme-color]').content = clair ? '#16181d' : '#08090b';
}
appliquerTheme();

ouvrir(location.hash.slice(1) || 'jour');

// ===== Mode hors ligne (service worker) =====
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(err => console.warn('SW :', err));
  });
}
