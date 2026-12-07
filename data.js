// data.js : toutes les données du plan nutrition.
// Pour changer un repas, une quantité ou une course : c'est ici, rien d'autre à toucher.
// Macros : kcal, g = glucides, p = protéines, l = lipides (en grammes).

const PLAN = {
  // ===== Objectif =====
  depart: { poids: 55.6, date: '2026-12-02' },
  objectif: 60.0,
  gainParSemaine: 0.4,
  maintienDes: 59.5,
  cible: { kcal: 3200, g: 445, p: 175, l: 75 },

  // ===== Les repas =====
  dejeuner: {
    A: {
      nom: 'Porridge banane-miel',
      ingredients: ["80 g flocons d'avoine", '300 ml lait', '1 banane', '15 g miel'],
      macros: { kcal: 575, g: 101, p: 22, l: 11 }
    },
    B: {
      nom: 'Pain + 3 œufs',
      ingredients: ['100 g pain (≈ 3 tranches, ou un peu moins d’une ½ baguette)', '3 œufs', '1 fruit'],
      macros: { kcal: 620, g: 73, p: 31, l: 21 }
    },
    C: {
      nom: 'Céréales + yaourt',
      ingredients: ['80 g céréales', '300 ml lait', '125 g yaourt'],
      macros: { kcal: 520, g: 82, p: 21, l: 10 }
    }
  },

  // Gainer : remplace les collations de 10 h et de 17 h.
  // Mass Gainer en poudre (Bulk, 1 dose = 155 g : 572 kcal, 84 g gluc., 43 g prot. selon l'étiquette ; lipides estimés)
  gainer: {
    nom: 'Gainer',
    ingredients: ['1 dose de Mass Gainer (155 g de poudre)', '500 ml lait demi-écrémé', '1 banane',
                  "50 g flocons d'avoine", '15 g beurre de cacahuète'],
    note: 'Tout mixer 1 minute (ou shaker bien secoué, sans les flocons). Tu peux le faire le matin et le garder au frais dans une gourde fermée. Trop épais : ajoute un peu d’eau. Tu peux le boire en 2 fois.',
    macros: { kcal: 1185, g: 168, p: 72, l: 25 }
  },
  // "Sans beurre de cacahuète" = le gainer sans les 15 g de beurre de cacahuète
  gainerLeger: { kcal: 1095, g: 165, p: 68, l: 18 },

  // Repères pour le pain (valeurs moyennes)
  reperePain: '1 tranche de pain ≈ 35 g · 1 baguette ≈ 250 g (½ baguette ≈ 125 g, ¼ ≈ 60-70 g). Pèse une fois ton pain pour vérifier.',

  // Ajustement "en plus" de la balance (valeurs estimées)
  // "En plus le soir" = 1 banane + 250 ml de lait avant de dormir
  extraSoir: {
    nom: 'Banane + lait',
    ingredients: ['1 banane', '250 ml de lait'],
    macros: { kcal: 250, g: 39, p: 9, l: 4 }
  },

  // Dîner (midi) et souper (soir) : quantités crues, 1 portion
  plats: {
    A: {
      nom: 'Poulet-riz',
      ingredients: ['110 g riz', '150 g filet de poulet', '200 g légumes', "12 g huile d'olive"],
      lot: [[110, 'g riz'], [150, 'g poulet'], [200, 'g légumes'], [1, "c. à soupe d'huile"]],
      etapes: ['Poulet en cubes + paprika, cumin, ail, sel. Au four 200 °C, 20 min.',
               'Riz : 12 min.',
               'Légumes à la poêle ou à la vapeur.'],
      macros: { kcal: 710, g: 94, p: 44, l: 17 }
    },
    B: {
      nom: 'Bœuf-pâtes',
      ingredients: ['110 g pâtes', '150 g bœuf haché 5 %', '200 g légumes (sauce tomate)', '12 g huile'],
      lot: [[110, 'g pâtes'], [150, 'g bœuf haché'], [200, 'g légumes (oignon, courgette, tomates concassées)'], [1, "c. à soupe d'huile"]],
      etapes: ['Bœuf + oignon à la poêle, puis courgette et tomates 15 min.',
               'Pâtes al dente, puis mélanger avec la sauce au bœuf.'],
      macros: { kcal: 740, g: 88, p: 46, l: 22 }
    },
    C: {
      nom: 'Dinde-patates',
      ingredients: ['450 g pommes de terre (ou patates douces)', '150 g dinde',
                    '200 g haricots verts', '12 g huile'],
      lot: [[150, 'g dinde'], [450, 'g pommes de terre'], [200, 'g haricots verts'], [1, "c. à soupe d'huile"]],
      etapes: ['Dinde en cubes à la poêle.',
               'Pommes de terre en dés à l\'air fryer, 20 min à 200 °C.',
               'Haricots verts à la vapeur.'],
      congelation: false,
      macros: { kcal: 670, g: 87, p: 47, l: 15 }
    },
    D: {
      nom: 'Poisson-riz',
      ingredients: ['110 g riz', '180 g cabillaud ou colin', '200 g légumes', '12 g huile'],
      lot: [[110, 'g riz'], [180, 'g cabillaud ou colin'], [200, 'g légumes'], [1, "c. à soupe d'huile"]],
      etapes: ['Poisson au four 200 °C, 12-15 min, avec citron et épices.',
               'Riz : 12 min.',
               'Légumes à la poêle ou à la vapeur.'],
      congelation: false,
      macros: { kcal: 690, g: 94, p: 43, l: 15 }
    },
    E: {
      nom: 'Kefta-potatoes rôties',
      ingredients: ['450 g pommes de terre (en quartiers)', '150 g bœuf haché 5 %', '200 g poivrons et oignons grillés', '12 g huile',
                    '1 c. à soupe de yaourt nature (sauce blanche : citron, ail, sel)'],
      lot: [[450, 'g pommes de terre'], [150, 'g bœuf haché'], [200, 'g poivrons et oignons'], [1, "c. à soupe d'huile"]],
      etapes: ['Potatoes : quartiers + huile, paprika, ail, sel. Au four ou à l\'air fryer 200 °C, 25-30 min, bien dorées.',
               'Kefta en boulettes, à la poêle ou au four 15 min.',
               'Poivrons et oignons en lanières, grillés à la poêle 10 min.',
               'Sauce blanche à part : à mettre après le micro-ondes.'],
      congelation: false,
      note: 'Kefta : oignon râpé, persil, cumin, coriandre. Potatoes : paprika, ail, bien dorées.',
      macros: { kcal: 730, g: 89, p: 45, l: 20 }
    }
  },

  // ===== Menu de la semaine =====
  // Ici : combien de fois par semaine. planning.js choisit les jours tout seul
  // (les repas identiques sont le plus éloignés possible).
  jours: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'],
  frequences: {
    dejeuner:   { A: 4, B: 2, C: 1 },
    plats:      { A: 4, B: 2, C: 1, D: 2, E: 3 }  // 12 repas, sans le dimanche
  },
  // Repas qui ne bougent pas (6 = dimanche). "plat" = plat de remplacement et macros comptées.
  repasFixes: {
    6: {
      diner:  { plat: 'C', texte: 'Tajine de maman, avec pommes de terre (ou C)', court: 'Tajine' },
      souper: { plat: 'B', texte: 'Libre, même structure (ou B)', court: 'Libre' }
    }
  },
  // Cases : 0 = lundi midi, 1 = lundi soir, 2 = mardi midi… La 4 (mercredi midi) est congelée.
  caseCongelee: 4,

  // Petits rappels affichés dans "Aujourd'hui" (0 = lundi … 6 = dimanche)
  rappels: {
    1: ['Ce soir : sors la boîte du mercredi midi du congélateur.'],
    2: ['Pesée ce matin, à jeun, en caleçon.', "Après l'école : préparation des 5 boîtes (onglet Prép)."],
    5: ['Courses de la semaine (onglet Courses).'],
    6: ['Préparation des 5 boîtes de la semaine (onglet Prép).']
  },

  // Les 5 repas d'une journée, dans l'ordre
  momentsDuJour: [
    { id: 'dej',     heure: '6 h',  nom: 'Déjeuner' },
    { id: 'diner',   heure: '12 h', nom: 'Dîner' },
    { id: 'gainer',  heure: '16 h', nom: 'Gainer' },
    { id: 'souper',  heure: '21 h', nom: 'Souper (après l’entraînement)' }
  ],

  // ===== Préparation =====
  // "cases" = repas couverts. Les plats et les étapes sont remplis par planning.js.
  preparation: [
    { id: 'dimanche', titre: 'Dimanche', duree: 'environ 1 h 45', cases: [0, 1, 2, 3, 4] },
    { id: 'mercredi', titre: 'Mercredi après l\'école', duree: 'environ 1 h 45', cases: [5, 6, 7, 8, 9] }
  ],
  conservation: [
    'Frigo : 3 jours maximum.',
    'Réchauffer 2-3 min au micro-ondes, couvercle entrouvert.',
    'Sortir la viande et le poisson du congélateur la veille.'
  ],
  materiel: [
    '5 boîtes en verre de 800 à 1000 ml (lavées puis réutilisées le mercredi ; une 6e en réserve si tu veux)',
    '2 petites boîtes de 400-500 ml',
    '1 mixeur (blender)',
    '1 gourde ou shaker de 1 L qui ferme bien'
  ],

  // ===== Courses (samedi, Aldi/Lidl + boucherie halal, environ 60 à 70 €) =====
  courses: [
    {
      rayon: 'Viandes et poisson',
      articles: ['Filet de poulet 600 g', 'Bœuf haché maigre 750 g', 'Escalope de dinde 150 g',
                 'Cabillaud ou colin surgelé 360 g']
    },
    {
      rayon: 'Féculents',
      articles: ['Riz 1 kg', 'Pâtes 250 g', 'Pommes de terre 2 kg',
                 'Pain : 1 baguette (ou 6 tranches), pour le déjeuner B', "Flocons d'avoine 1 kg", 'Céréales, 1 petite boîte',
                 'Beurre de cacahuète, 1 pot (350 g)']
    },
    {
      rayon: 'Frais',
      articles: ['Lait demi-écrémé 5 L', 'Yaourt nature, 2 petits pots (déjeuner C + sauce blanche)', 'Œufs, 6',
                 'Bananes, 11', 'Pommes ou oranges, 2']
    },
    {
      rayon: 'Légumes (environ 3 kg)',
      articles: ['Brocoli 800 g', 'Courgettes 600 g', 'Carottes 400 g', 'Haricots verts 200 g',
                 'Poivrons 500 g', 'Oignons 400 g', 'Tomates concassées, 1 boîte']
    },
    {
      rayon: 'Compléments',
      articles: ['Mass Gainer 2,5 kg (16 doses, environ 2 semaines) : vérifie le logo halal sur le paquet']
    },
    {
      rayon: 'Placard',
      articles: ["Huile d'olive 500 ml", 'Miel, 1 petit pot',
                 'Épices : paprika, cumin, coriandre, ras el hanout, ail',
                 'Persil ou coriandre frais', 'Citron']
    }
  ],

  // ===== Règles de la balance (chaque mercredi matin, à jeun) =====
  regles: [
    'Gain attendu : +0,4 kg par semaine.',
    'Moins de +0,5 kg sur 2 semaines : ajouter 1 banane + 250 ml de lait avant de dormir (+250 kcal).',
    'Plus de +0,6 kg en une semaine : retirer le beurre de cacahuète du gainer.',
    'À 59,5 kg : arrêter de monter, passer en maintien (gainer sans beurre de cacahuète).',
    'Ne jamais dépasser 60,0 kg à la pesée de compétition.'
  ]
};
