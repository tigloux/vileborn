/**
 * module/utils/compendium-builder.mjs
 * Utilitaire MJ permettant de peupler automatiquement les 6 Compendiums de Vileborn
 * déclarés dans system.json (vileborn.origines, vileborn.aptitudes, vileborn.heritages,
 * vileborn.dons, vileborn.ressources, vileborn.nuisibles-defis).
 *
 * Accessible depuis la console MJ via : `await game.vileborn.utils.buildCompendiums()`
 */

const PACK_IDS = Object.freeze({
  origines: "vileborn.origines",
  aptitudes: "vileborn.aptitudes",
  heritages: "vileborn.heritages",
  dons: "vileborn.dons",
  ressources: "vileborn.ressources",
  defis: "vileborn.nuisibles-defis",
});

/* -------------------------------------------- */
/*  Données de référence : 7 Origines & 28 Aptitudes */
/* -------------------------------------------- */

const ORIGINES_DATA = [
  {
    key: "bourgeois",
    name: "Bourgeois·e",
    img: "icons/commodities/currency/coins-assorted-mix-copper-silver-gold.webp",
    approchesBonus: ["raison", "precision"],
    suggestionsPersonnalite: [
      "études",
      "réflexion",
      "concentration",
      "ambition",
      "monsieur ou madame Je-sais-tout",
      "audace",
      "esprit ingénieux",
    ],
    suggestionsFormation: [
      "alchimie",
      "stratégie",
      "réparations",
      "médecine",
      "estimation",
      "prévention",
      "artisanat",
    ],
    description:
      "<p>Issu·e des guildes marchandes, des ateliers d'artisans ou des cercles académiques, vous abordez les ténèbres avec méthode, calcul et savoir-faire.</p>",
    aptitudes: [
      {
        name: "Se creuser la cervelle",
        condition: "Subir l'état Confusion à tout moment (nécessite une Action).",
        description:
          "<p>Vous pouvez décider de subir la <strong>confusion</strong> à tout moment pour obtenir une <strong>RÉUSSITE</strong> de <strong>Raison</strong> sans besoin de lancer de dés. Cette APTITUDE nécessite une <strong>ACTION</strong>.</p>",
      },
      {
        name: "Un prêté pour un rendu",
        condition: "Limité à une fois par Séance (pas d'action requise).",
        description:
          "<p>Une fois par <strong>SÉANCE</strong>, vous pouvez obtenir une faveur de la part d’un individu sans besoin de lancer de dés. Lancez 1d6 : avec un résultat pair, le sujet vous rend la faveur qu'il vous devait. Avec un résultat impair, c’est vous qui lui devez à présent une faveur.</p>",
      },
      {
        name: "Sens des affaires",
        condition: "Passif / Contextuel lors des tests d'estimation, négociation et contrats.",
        description:
          "<p>Vous bénéficiez de l’<strong>avantage</strong> aux <strong>TESTS</strong> impliquant l'estimation de biens et de produits, ainsi que la négociation et les contrats.</p>",
      },
      {
        name: "Esprit aiguisé",
        condition: "Passif lors des réactions de Raison.",
        description:
          "<p>Vous bénéficiez d’un bonus de <strong>+1</strong> à toutes les <strong>RÉACTIONS</strong> de <strong>Raison</strong>.</p>",
        effects: [
          {
            name: "Esprit aiguisé (+1 Réaction Raison)",
            img: "icons/skills/trades/academics-book-study-runes.webp",
            transfer: true,
            changes: [
              {
                key: "system.reactions.raison",
                type: "add",
                value: "1",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    key: "devot",
    name: "Dévot·e",
    img: "icons/equipment/neck/necklace-runed-white-red.webp",
    approchesBonus: ["volonte", "influence"],
    suggestionsPersonnalite: [
      "détermination",
      "dogmatique",
      "ferveur",
      "compassion",
      "intransigeance",
      "inquisition",
      "méditation",
    ],
    suggestionsFormation: [
      "prêcher",
      "soigner",
      "saintes écritures",
      "écouter",
      "galvaniser",
      "protéger",
      "réconforter",
    ],
    description:
      "<p>Façonné·e par la foi, la prière et la rigueur spirituelle, votre ferveur demeure un rempart face aux murmures de l'Obscurité.</p>",
    aptitudes: [
      {
        name: "Acte de contrition",
        condition: "Subir l'état Honte à tout moment (nécessite une Action).",
        description:
          "<p>Vous pouvez décider de subir la <strong>honte</strong> à tout moment pour obtenir une <strong>RÉUSSITE</strong> de <strong>Volonté</strong> sans besoin de lancer de dés. Cette APTITUDE nécessite une <strong>ACTION</strong>.</p>",
      },
      {
        name: "Parfaite connaissance du dogme",
        condition: "Passif / Contextuel lors des tests liés à un contexte religieux.",
        description:
          "<p>Vous bénéficiez de l’<strong>avantage</strong> aux <strong>TESTS</strong> liés à un contexte religieux.</p>",
      },
      {
        name: "Discipline inflexible",
        condition: "Passif / Continu lorsque vous subissez la Peur.",
        description:
          "<p>Vous ignorez tous les effets de la <strong>peur</strong>. Quand vous subissez cet <strong>ÉTAT</strong>, cochez-le, mais ne tenez pas compte de ses effets négatifs.</p>",
        effects: [
          {
            name: "Discipline inflexible (Immunité Peur)",
            img: "icons/magic/holy/barrier-shield-winged-cross.webp",
            transfer: true,
            changes: [
              {
                key: "system.immunites.peur",
                type: "override",
                value: "true",
              },
            ],
          },
        ],
      },
      {
        name: "Le devoir avant tout",
        condition: "Cocher votre Aspiration lorsque votre Devoir est déjà coché.",
        description:
          "<p>Quand vous invoquez vos <strong>MOBILES</strong> alors que votre <strong>devoir</strong> est déjà coché, vous pouvez cocher votre <strong>aspiration</strong> à la place pour l’utiliser une deuxième fois.</p>",
      },
    ],
  },
  {
    key: "hors-la-loi",
    name: "Hors-la-loi",
    img: "icons/weapons/daggers/dagger-notched-worn.webp",
    approchesBonus: ["precision", "subterfuge"],
    suggestionsPersonnalite: [
      "persuasion",
      "avide",
      "fidèle à la bande",
      "comportement sournois",
      "opportuniste",
      "suspicion",
      "fourbe",
    ],
    suggestionsFormation: [
      "se cacher",
      "couteaux",
      "faire les poches",
      "crocheter les serrures",
      "espionner",
      "mentir",
      "chasser",
    ],
    description:
      "<p>Braconnier, contrebandier ou bandit de grand chemin, vous avez appris à survivre en marge des lois humaines avant d'affronter celles de la nuit.</p>",
    aptitudes: [
      {
        name: "Soif de liberté",
        condition: "Limité à une fois par Séance (pas d'action requise).",
        description:
          "<p>Une fois par <strong>SÉANCE</strong>, demandez à l’Obscurité quel est le moyen le plus rapide d'échapper à une situation ou de se libérer de moyens de contention. Elle doit répondre sincèrement.</p>",
      },
      {
        name: "Mains de velours",
        condition: "Passif / Contextuel lors des tests pour voler ou crocheter.",
        description:
          "<p>Vous bénéficiez de l'<strong>avantage</strong> à tous les <strong>TESTS</strong> destinés à voler des objets ou crocheter des serrures.</p>",
      },
      {
        name: "Moralité flexible",
        condition: "Déclenchement réactif lorsque vous êtes sur le point de subir la Honte.",
        description:
          "<p>Quand vous êtes sur le point de subir la <strong>honte</strong>, lancez 1d6. Avec un résultat pair, vous ne la subissez pas.</p>",
      },
      {
        name: "Surveille tes arrières",
        condition: "Passif lors des réactions de Subterfuge et de Précision.",
        description:
          "<p>Vous bénéficiez d’un bonus de <strong>+1</strong> à toutes les <strong>RÉACTIONS</strong> de <strong>Subterfuge</strong> et de <strong>Précision</strong>.</p>",
        effects: [
          {
            name: "Surveille tes arrières (+1 Réaction Subterfuge/Précision)",
            img: "icons/skills/melee/weapons-crossed-daggers-brown.webp",
            transfer: true,
            changes: [
              {
                key: "system.reactions.subterfuge",
                type: "add",
                value: "1",
              },
              {
                key: "system.reactions.precision",
                type: "add",
                value: "1",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    key: "manant",
    name: "Manant·e",
    img: "icons/tools/hand/pickaxe-iron-spiked.webp",
    approchesBonus: ["force", "volonte"],
    suggestionsPersonnalite: [
      "altruiste",
      "méfiance",
      "prudence",
      "rebelle",
      "optimiste",
      "bienveillance",
      "s’obstiner",
    ],
    suggestionsFormation: [
      "endurance",
      "folklore",
      "éviter les dangers",
      "improviser",
      "lutte",
      "faire profil bas",
      "partir en éclaireur",
    ],
    description:
      "<p>Forgé·e par le labeur des champs, des forêts ou des mines, vous connaissez les vieilles superstitions et l'endurance silencieuse du peuple.</p>",
    aptitudes: [
      {
        name: "Le travail finit par payer",
        condition: "Subir l'état Épuisement à tout moment (nécessite une Action).",
        description:
          "<p>Vous pouvez décider de subir l’<strong>épuisement</strong> à tout moment pour obtenir une <strong>RÉUSSITE</strong> de <strong>Volonté</strong> sans besoin de lancer de dés. Cette APTITUDE nécessite une <strong>ACTION</strong>.</p>",
      },
      {
        name: "L'abondance de Mère Nature",
        condition: "Passif / Contextuel lors des tests pour trouver des ressources dans la nature.",
        description:
          "<p>Vous bénéficiez de l’<strong>avantage</strong> à tous les <strong>TESTS</strong> effectués pour trouver des ressources dans la nature.</p>",
      },
      {
        name: "À la rescousse !",
        condition: "Déclenchement réactif après avoir réussi une Réaction lorsqu'un autre Paria rate la même.",
        description:
          "<p>Quand vous réussissez une <strong>RÉACTION</strong> pour éviter un effet négatif, vous pouvez choisir de le subir malgré tout à la place d’un ou une Paria qui a raté la même <strong>RÉACTION</strong>.</p>",
      },
      {
        name: "Épaules solides",
        condition: "Déclenchement réactif lorsque vous êtes sur le point de subir l'Épuisement.",
        description:
          "<p>Quand vous êtes sur le point de subir l'<strong>épuisement</strong>, lancez 1d6. Avec un résultat pair, vous ne le subissez pas.</p>",
      },
    ],
  },
  {
    key: "noble",
    name: "Noble",
    img: "icons/equipment/finger/ring-signet-gold-red.webp",
    approchesBonus: ["force", "influence"],
    suggestionsPersonnalite: [
      "arrogance",
      "autoritaire",
      "prévoyance",
      "intrigues",
      "raffinement",
      "charmer",
      "loyauté",
    ],
    suggestionsFormation: [
      "commandement",
      "étiquette",
      "duel",
      "tactique",
      "diplomatie",
      "héraldique",
      "art",
    ],
    description:
      "<p>Élevé·e dans les manoirs et les cours où l'on manie aussi bien la rapière que la flatterie empoisonnée, vous portez un nom qui ouvre ou ferme toutes les portes.</p>",
    aptitudes: [
      {
        name: "Comment osez-vous ?",
        condition: "Subir l'état Colère à tout moment (nécessite une Action).",
        description:
          "<p>Vous pouvez décider de subir la <strong>colère</strong> à tout moment pour obtenir une <strong>RÉUSSITE</strong> d’<strong>Influence</strong> sans besoin de lancer de dés. Cette APTITUDE nécessite une <strong>ACTION</strong>.</p>",
      },
      {
        name: "Bonnes manières",
        condition: "Passif / Contextuel lors des tests impliquant la politique ou l'étiquette.",
        description:
          "<p>Vous bénéficiez de l’<strong>avantage</strong> à tous les <strong>TESTS</strong> impliquant la politique ou l'étiquette.</p>",
      },
      {
        name: "Lignée prestigieuse",
        condition: "Révéler votre nom de famille à un individu (pas d'action requise).",
        description:
          "<p>Révélez votre nom de famille à un individu et lancez 1d6. En cas de résultat pair, le sujet vous respecte et se comporte en conséquence. Sinon, il vous méprise et se comporte en conséquence.</p>",
      },
      {
        name: "Discipline militaire",
        condition: "Déclenchement réactif lorsque vous êtes sur le point de subir la Confusion.",
        description:
          "<p>Quand vous êtes sur le point de subir la <strong>confusion</strong>, lancez 1d6. Avec un résultat pair, vous ne la subissez pas.</p>",
      },
    ],
  },
  {
    key: "nomade",
    name: "Nomade",
    img: "icons/tools/navigation/compass-brass-blue.webp",
    approchesBonus: ["influence", "subterfuge"],
    suggestionsPersonnalite: [
      "sociable",
      "curiosité",
      "sens du détail",
      "sens de l’adaptation",
      "anticonformiste",
      "pragmatique",
      "empathie",
    ],
    suggestionsFormation: [
      "explorer",
      "divertir",
      "glaner des informations",
      "traditions locales",
      "médiation",
      "survie",
      "voyager",
    ],
    description:
      "<p>Enfant des caravanes et des routes brumeuses, vous savez lire les visages, dénicher un abri sûr et écouter les rumeurs qui circulent de taverne en taverne.</p>",
    aptitudes: [
      {
        name: "Légendes de la route",
        condition: "Limité à une fois par Séance (pas d'action requise).",
        description:
          "<p>Une fois par <strong>SÉANCE</strong>, révélez une rumeur relative à un lieu, à un sujet ou à un événement. L’Obscurité lance 1d6, sans en dévoiler le résultat : s’il est impair, l'information est fausse, sinon elle est vraie.</p>",
      },
      {
        name: "Fidèle compagnon",
        condition: "Passif / Contextuel lors des tests pour gagner la confiance de quelqu'un.",
        description:
          "<p>Vous bénéficiez de l’<strong>avantage</strong> à tous les <strong>TESTS</strong> effectués pour gagner la confiance de quelqu'un.</p>",
      },
      {
        name: "Badinerie",
        condition: "Déclenchement réactif lorsque vous êtes sur le point de subir l'Angoisse.",
        description:
          "<p>Quand vous êtes sur le point de subir l’<strong>angoisse</strong>, lancez 1d6. Avec un résultat pair, vous ne la subissez pas.</p>",
      },
      {
        name: "Refuge",
        condition: "Limité à une fois par Séance (pas d'action requise).",
        description:
          "<p>Une fois par <strong>SÉANCE</strong>, demandez à l’Obscurité si un lieu est sûr pour vous et vos alliés. Elle doit répondre sincèrement par « oui », « non » ou « oui et non ».</p>",
      },
    ],
  },
  {
    key: "orphelin",
    name: "Orphelin·e",
    img: "icons/sundries/misc/key-iron.webp",
    approchesBonus: ["volonte", "subterfuge"],
    suggestionsPersonnalite: [
      "garder une réserve",
      "esprit ingénieux",
      "opportuniste",
      "comportement sournois",
      "détachement",
      "cynique",
      "courage",
    ],
    suggestionsFormation: [
      "vol",
      "école de la rue",
      "tromperie",
      "trouver un abri",
      "furtivité",
      "vigilance",
      "coup en traître",
    ],
    description:
      "<p>Grandi·e dans les ruelles sombres ou les orphelinats austères, vous ne comptez que sur votre instinct de survie et sur les rares âmes qui ont gagné votre confiance.</p>",
    aptitudes: [
      {
        name: "Situation désespérée",
        condition: "Subir l'état Honte à tout moment (nécessite une Action).",
        description:
          "<p>Vous pouvez décider de subir la <strong>honte</strong> à tout moment pour obtenir une <strong>RÉUSSITE</strong> de <strong>Subterfuge</strong> sans besoin de lancer de dés. Cette APTITUDE nécessite une <strong>ACTION</strong>.</p>",
      },
      {
        name: "Serrer les dents",
        condition: "Passif / Continu lorsque vous subissez l'Épuisement.",
        description:
          "<p>Vous ignorez tous les effets de l'<strong>épuisement</strong>. Quand vous subissez cet <strong>ÉTAT</strong>, cochez-le, mais ne tenez pas compte de ses effets négatifs.</p>",
        effects: [
          {
            name: "Serrer les dents (Immunité Épuisement)",
            img: "icons/skills/wounds/blood-cells-red.webp",
            transfer: true,
            changes: [
              {
                key: "system.immunites.epuisement",
                type: "override",
                value: "true",
              },
            ],
          },
        ],
      },
      {
        name: "Atomes crochus",
        condition: "Passif / Continu modifiant la limite d'utilisation des Liens.",
        description:
          "<p>Vous pouvez utiliser vos <strong>LIENS</strong> deux fois par <strong>ACTE</strong>.</p>",
      },
      {
        name: "Sur la brèche",
        condition: "Subir l'état Angoisse (nécessite une Action).",
        description:
          "<p>Vous pouvez décider de subir l’<strong>angoisse</strong> pour obtenir une <strong>RÉUSSITE</strong> de <strong>Précision</strong> sans besoin de lancer de dés. Cette APTITUDE nécessite une <strong>ACTION</strong>.</p>",
      },
    ],
  },
];

/* -------------------------------------------- */
/*  Données de référence : 7 Sombres Héritages & 63 Dons */
/* -------------------------------------------- */

const HERITAGES_DATA = [
  {
    key: "chantesang",
    name: "Chantesang",
    img: "icons/magic/death/blood-drop-hand-red.webp",
    approchesBonus: ["force", "influence"],
    suggestionsPersonnalite: [
      "séduction",
      "impulsivité",
      "féroce",
      "intimidation",
      "égocentrique",
      "tourments",
      "manipuler",
    ],
    suggestionsFormation: [
      "dominer",
      "faire semblant",
      "inciter",
      "prouesse physique",
      "endurance",
      "attirer l’attention",
      "bonnes manières",
    ],
    description:
      "<p>Lié aux <strong>Vampires</strong>, le sang maudit qui coule dans vos veines vous confère une grâce prédatrice et une soif inextinguible.</p>",
    pulsion: {
      resume: "Boire du sang humain",
      description:
        "<p>« Vous brûlez de boire du sang humain, un désir qui vous torture comme une flamme inextinguible. »</p>",
      paliers:
        "<p>Plus vos cases d'Héritage et de Dons sont cochées, plus l'odeur du sang alentour devient obsédante et douloureuse.</p>",
    },
    dons: [
      {
        name: "Pouls révélateur",
        necessiteAction: false,
        effetPositif:
          "<p>Vous vous concentrez sur le pouls du sujet. S’il en a un, vous savez s’il dit la vérité jusqu’à la fin de la <strong>SCÈNE</strong>.</p>",
        effetNegatif:
          "<p>Cependant, le bruit des pulsations vous trouble. Lancez 1d6 : avec un résultat de 1, subissez l’<strong>angoisse</strong>.</p>",
      },
      {
        name: "Pouvoir du sang",
        necessiteAction: true,
        effetPositif:
          "<p>Vos forces sont décuplées pendant un moment. Utilisez votre <strong>TOUR</strong> pour obtenir une <strong>RÉUSSITE</strong> automatique de <strong>Force</strong>.</p>",
        effetNegatif:
          "<p>Cependant, vous malmenez votre cœur et votre corps tout entier. Lancez 1d6 : avec un résultat de 1, subissez 1 <strong>BLESSURE</strong>.</p>",
      },
      {
        name: "Vol écarlate",
        necessiteAction: false,
        effetPositif:
          "<p>Vous vous faufilez dans l’esprit du sujet pour dérober un secret. Vous ne pouvez pas poser de question spécifique : c’est l’Obscurité qui vous révèle ce que vous apprenez.</p>",
        effetNegatif:
          "<p>Cependant, vous n’êtes pas aussi habile qu’un vrai Vampire. Lancez 1d6 : avec un résultat de 1, le sujet se rend compte que l’on envahit ses pensées.</p>",
      },
      {
        name: "Piste cramoisie",
        necessiteAction: false,
        effetPositif:
          "<p>Vous vous concentrez sur l’odeur du sang d’un sujet : tant que ce <strong>DON</strong> est coché, vous pouvez le suivre à la trace et savez dans quelle direction il se trouve sans besoin de lancer de dés.</p>",
        effetNegatif:
          "<p>Cependant, pister ce sang tourne à l’obsession. Vous subissez un malus de <strong>−1</strong> à tous les <strong>TESTS</strong> de <strong>Raison</strong> tant que ce <strong>DON</strong> est coché.</p>",
        effects: [
          {
            name: "Obsession du sang (Piste cramoisie)",
            img: "icons/svg/blood.svg",
            transfer: true,
            disabled: true,
            changes: [
              {
                key: "system.modificateurs.raison",
                type: "add",
                value: "-1",
              },
            ],
          },
        ],
      },
      {
        name: "Brume rouge",
        necessiteAction: false,
        effetPositif:
          "<p>Vous vous transformez brièvement en brume, ce qui vous permet de <strong>RÉAGIR</strong> à une attaque physique unique sans lancer les dés ou de vous faufiler par une grille ou entre des barreaux.</p>",
        effetNegatif:
          "<p>Cependant, changer de forme vous épuise. Lancez 1d6 : avec un résultat de 1, vous subissez l’<strong>épuisement</strong>.</p>",
      },
      {
        name: "Sombre séduction",
        necessiteAction: false,
        effetPositif:
          "<p>Vous suscitez des émotions viscérales chez un sujet. Vous bénéficiez d’un bonus de <strong>+1</strong> aux <strong>TESTS</strong> d’<strong>Influence</strong> effectués contre lui jusqu’à la fin de la <strong>SCÈNE</strong>.</p>",
        effetNegatif:
          "<p>Cependant, le sujet vous distrait. Tant que ce <strong>DON</strong> est coché et le sujet présent, vous subissez le <strong>désavantage</strong> aux <strong>TESTS</strong> de <strong>Précision</strong>.</p>",
      },
      {
        name: "Sculpteur de sang",
        necessiteAction: false,
        effetPositif:
          "<p>Vous faites couler votre sang pour lui donner la forme de l’arme de votre choix. Vous bénéficiez de l’<strong>avantage</strong> à tous les <strong>TESTS</strong> où vous l’utilisez pendant cette <strong>SCÈNE</strong>.</p>",
        effetNegatif:
          "<p>Cependant, vous subissez 1 <strong>BLESSURE</strong> à cause de l’importante perte de sang.</p>",
      },
      {
        name: "Précognition du sang",
        necessiteAction: false,
        effetPositif:
          "<p>En percevant le flux sanguin d’un sujet, vous anticipez ses mouvements. Vous bénéficiez d’un bonus de <strong>+1</strong> à tous les <strong>TESTS</strong> physiques contre lui durant la <strong>SCÈNE</strong>.</p>",
        effetNegatif:
          "<p>Cependant, son sang vous tente. Vous subissez le <strong>désavantage</strong> aux <strong>TESTS</strong> de <strong>Volonté</strong> contre le sujet jusqu’à la fin de la <strong>SCÈNE</strong>.</p>",
      },
      {
        name: "Arythmie",
        necessiteAction: false,
        effetPositif:
          "<p>Vous arrêtez brièvement le cœur du sujet : la prochaine fois qu’il veut agir, rien ne se passe. Si le sujet n’a pas de pouls, ce <strong>DON</strong> n’exerce aucun effet.</p>",
        effetNegatif:
          "<p>Cependant, l’effort nécessite une concentration intense. Vous subissez aussitôt l’<strong>épuisement</strong>.</p>",
      },
    ],
  },
  {
    key: "cherchesylve",
    name: "Cherchesylve",
    img: "icons/magic/nature/root-vine-entangled-hands.webp",
    approchesBonus: ["force", "volonte"],
    suggestionsPersonnalite: [
      "fruste",
      "colérique",
      "instinct",
      "montre de l’affection",
      "vulnérable",
      "rester évasif",
      "sensible",
    ],
    suggestionsFormation: [
      "herboristerie",
      "se défendre",
      "détruire",
      "ressources naturelles",
      "main verte",
      "prendre soin",
      "trouver un abri",
    ],
    description:
      "<p>Lié aux <strong>Sylvans</strong>, vous portez en vous la sève ancienne et la fureur sauvage des bois indomptés.</p>",
    pulsion: {
      resume: "Détruire les symboles de la civilisation",
      description:
        "<p>« Vous ressentez le besoin de détruire les symboles de la civilisation ou de la beauté humaine pour réaffirmer votre loyauté envers la nature. »</p>",
      paliers:
        "<p>Plus votre héritage s'éveille, plus la pierre taillée et les œuvres humaines vous oppressent.</p>",
    },
    dons: [
      {
        name: "Racines profondes",
        necessiteAction: false,
        effetPositif:
          "<p>Vous vous harmonisez avec la nature qui vous entoure. Vous bénéficiez de l’<strong>avantage</strong> aux <strong>TESTS</strong> de <strong>Volonté</strong> et ignorez les effets de l’<strong>angoisse</strong> jusqu’à la fin de la <strong>SCÈNE</strong>.</p>",
        effetNegatif:
          "<p>Cependant, le lien qui vous unit à la terre vous ralentit. Vous subissez un malus de <strong>−1</strong> aux <strong>TESTS</strong> de <strong>Force</strong> jusqu’à la fin de la <strong>SCÈNE</strong>.</p>",
      },
      {
        name: "Vent purificateur",
        necessiteAction: false,
        effetPositif:
          "<p>Vous purifiez une petite zone — une clairière, un bosquet ou un court ruisseau — de tous les venins, effets toxiques et substances dangereuses.</p>",
        effetNegatif:
          "<p>Cependant, votre corps risque d’absorber une partie des contaminants. Lancez 1d6 : avec un résultat de 1, vous subissez 1 <strong>BLESSURE</strong>.</p>",
      },
      {
        name: "Peau d’écorce",
        necessiteAction: false,
        effetPositif:
          "<p>Ignorez les 2 prochaines <strong>BLESSURES</strong> que vous devriez subir.</p>",
        effetNegatif:
          "<p>Cependant, vous adoptez une apparence troublante. Vous subissez le <strong>désavantage</strong> aux <strong>TESTS</strong> d’<strong>Influence</strong> tant que ce <strong>DON</strong> est coché.</p>",
      },
      {
        name: "Concerto de la terre",
        necessiteAction: false,
        effetPositif:
          "<p>Vous faites pousser des plantes ou des lianes capables d’altérer la structure d’un bâtiment, en le renforçant ou en le fragilisant (à vous de choisir).</p>",
        effetNegatif:
          "<p>Cependant, vous risquez de vous laisser gagner par la haine qu’éprouve la nature envers les constructions. Lancez 1d6 : avec un résultat de 1, vous rendez le bâtiment entièrement inutilisable et blessez toutes les personnes qui l’occupent. Si un ou une Paria se trouve à l’intérieur, il subit 1 <strong>BLESSURE</strong>.</p>",
      },
      {
        name: "Floraison luxuriante",
        necessiteAction: false,
        effetPositif:
          "<p>Vous vous concentrez sur un lieu que vous faites fleurir, provoquant une croissance végétale qui prendrait normalement des mois, et ce même en l’absence de soleil.</p>",
        effetNegatif:
          "<p>Cependant, vous risquez de perdre le contrôle de cette floraison. Lancez 1d6 : avec un résultat de 1, l’endroit devient tellement sauvage qu’il est inhabitable pour les humains.</p>",
      },
      {
        name: "Enjambées infaillibles",
        necessiteAction: false,
        effetPositif:
          "<p>Tant que ce <strong>DON</strong> est coché, vous vous déplacez sans effort en terrain naturel, même s’il est traître, difficile ou accidenté.</p>",
        effetNegatif:
          "<p>Cependant, l’étreinte de la nature vous isole et vous refusez le contact humain. Tant que ce <strong>DON</strong> est coché, vous ne pouvez pas utiliser vos <strong>LIENS</strong>.</p>",
        effects: [
          {
            name: "Isolement sylvestre (Enjambées infaillibles)",
            img: "icons/magic/nature/leaf-glow-green.webp",
            transfer: true,
            disabled: true,
            changes: [
              {
                key: "system.blocages.liens",
                type: "override",
                value: "true",
              },
            ],
          },
        ],
      },
      {
        name: "Courroux de la terre",
        necessiteAction: true,
        effetPositif:
          "<p>Utilisez votre <strong>TOUR</strong> pour lancer une attaque au moyen des éléments de la nature. Vous obtenez immédiatement une <strong>RÉUSSITE</strong> à un <strong>TEST</strong> de <strong>Force</strong>.</p>",
        effetNegatif:
          "<p>Cependant, le chaos de la nature vous grise et risque de vous faire perdre le contrôle. Lancez 1d6 : avec un résultat de 1, vous subissez la <strong>colère</strong>.</p>",
      },
      {
        name: "Puissance des montagnes",
        necessiteAction: false,
        effetPositif:
          "<p>Votre puissance augmente. Vous bénéficiez d’un bonus de <strong>+1</strong> aux <strong>TESTS</strong> de <strong>Force</strong> et ignorez les effets de l’<strong>épuisement</strong>.</p>",
        effetNegatif:
          "<p>Cependant, votre propre puissance vous effraie. Lancez 1d6 : avec un résultat de 1, vous subissez la <strong>peur</strong>.</p>",
      },
      {
        name: "Écho originel",
        necessiteAction: false,
        effetPositif:
          "<p>Vous entrez en harmonie avec un lieu naturel et recevez une vision et des sensations qui révèlent son état actuel, donnant un indice sur ce qui s’y est produit.</p>",
        effetNegatif:
          "<p>Cependant, si un événement épouvantable l’affecte, vous risquez d’éprouver la douleur de l’endroit. Lancez 1d6 : avec un résultat de 1, vous subissez 1 <strong>BLESSURE</strong> ou un <strong>ÉTAT</strong> lié à la condition de ce lieu, au choix de l’Obscurité.</p>",
      },
    ],
  },
  {
    key: "danselombre",
    name: "Danselombre",
    img: "icons/magic/unholy/silhouette-evil-horned-giant.webp",
    approchesBonus: ["volonte", "subterfuge"],
    suggestionsPersonnalite: [
      "insensible",
      "déconcerter",
      "esprit de revanche",
      "prudence",
      "cruauté",
      "agir avec réserve",
      "vigilance",
    ],
    suggestionsFormation: [
      "intimider",
      "se fondre dans le décor",
      "art des illusions",
      "espionner",
      "maîtrise de soi",
      "troubler",
      "terrifier",
    ],
    description:
      "<p>Lié aux <strong>Ombres</strong>, votre silhouette semble toujours légèrement décalée de la lumière, animée d'une faim glaciale.</p>",
    pulsion: {
      resume: "Terrifier et traumatiser autrui",
      description:
        "<p>« Vous ressentez le besoin de terrifier autrui, de traumatiser définitivement les autres pour faire taire un moment la faim qui tenaille les Ombres. »</p>",
      paliers:
        "<p>Plus votre héritage est sollicité, plus les ténèbres autour de vous s'allongent et réclament l'effroi des mortels.</p>",
    },
    dons: [
      {
        name: "Faim des Ombres",
        necessiteAction: false,
        effetPositif:
          "<p>Votre ombre dévore les émotions négatives. Guérissez un <strong>ÉTAT</strong> chez vous ou chez un allié ; en outre, vous bénéficiez d’un bonus de <strong>+1</strong> aux <strong>TESTS</strong> de <strong>Raison</strong> jusqu’à la fin de la <strong>SCÈNE</strong>.</p>",
        effetNegatif:
          "<p>Cependant, les Ombres risquent de jaillir de votre corps et de vous déchirer la peau. Lancez 1d6 : avec un résultat de 1, vous pleurez des larmes noires et subissez 1 <strong>BLESSURE</strong>.</p>",
      },
      {
        name: "Gelures",
        necessiteAction: false,
        effetPositif:
          "<p>Vous aspirez la chaleur d’une petite zone ou gelez un objet. Un sujet qui serait en contact avec l’objet doit le lâcher sous peine de subir 1 <strong>BLESSURE</strong>.</p>",
        effetNegatif:
          "<p>Cependant, vous risquez vous aussi de perdre de la chaleur corporelle. Lancez 1d6 : avec un résultat de 1, vous subissez l’<strong>épuisement</strong>.</p>",
      },
      {
        name: "Sombres secrets",
        necessiteAction: false,
        effetPositif:
          "<p>Vous communiez avec les Ombres qui vous murmurent quelles émotions saturent la zone qui vous entoure.</p>",
        effetNegatif:
          "<p>Cependant, ces émotions vous collent à la peau. Lancez 1d6 : avec un résultat de 1, vous subissez l’<strong>angoisse</strong>.</p>",
      },
      {
        name: "Sombre passager",
        necessiteAction: false,
        effetPositif:
          "<p>Votre ombre abrite un passager entièrement composé d’ombre lui-même. Choisissez sa forme la première fois que vous activez ce <strong>DON</strong>. Cochez ce <strong>DON</strong> pour recevoir de l’aide dans une <strong>ACTION</strong> ou demander une petite faveur modeste (tirer un levier, espionner quelqu’un, etc.).</p>",
        effetNegatif:
          "<p>Cependant, tant que ce <strong>DON</strong> est coché, vous ne pouvez pas utiliser vos <strong>liens</strong>.</p>",
        effects: [
          {
            name: "Emprise du Sombre passager",
            img: "icons/magic/unholy/hand-claw-glow-purple.webp",
            transfer: true,
            disabled: true,
            changes: [
              {
                key: "system.blocages.liens",
                type: "override",
                value: "true",
              },
            ],
          },
        ],
      },
      {
        name: "Tentacules obscurs",
        necessiteAction: false,
        effetPositif:
          "<p>Vous animez les Ombres afin qu’elles se battent pour vous. Elles agissent avec 2d8 et obéissent à vos ordres pendant une <strong>SCÈNE</strong>. Au début de votre <strong>TOUR</strong>, donnez-leur un ordre ou renvoyez-les. Donner des ordres ne vous coûte pas d’<strong>ACTION</strong>.</p>",
        effetNegatif:
          "<p>Cependant, vous risquez de perdre le contrôle. Lancez 1d6 au début de chaque <strong>TOUR</strong> où elles restent actives. Avec un résultat de 1, l’Obscurité en prend le contrôle à votre place.</p>",
      },
      {
        name: "Terreurs nocturnes",
        necessiteAction: false,
        effetPositif:
          "<p>Vous manifestez les peurs d’un sujet dans son esprit pour détourner son attention, le terroriser, ou pire encore (l’Obscurité choisit l’effet).</p>",
        effetNegatif:
          "<p>Cependant, vous risquez d’invoquer vos propres craintes. Lancez 1d6 : avec un résultat de 1, vous subissez la <strong>peur</strong>.</p>",
      },
      {
        name: "Cape d'ombre",
        necessiteAction: false,
        effetPositif:
          "<p>Vous dissimulez un sujet, le rendant invisible tant qu’il n’attire pas l’attention sur lui.</p>",
        effetNegatif:
          "<p>Cependant, les Ombres sont voraces. Lancez 1d6 : avec un résultat de 1, le sujet subit 1 <strong>BLESSURE</strong>.</p>",
      },
      {
        name: "Réflexes des Ombres",
        necessiteAction: false,
        effetPositif:
          "<p>Votre ombre <strong>RÉAGIT</strong> à votre place. Vous réussissez instantanément une <strong>RÉACTION</strong> de <strong>Volonté</strong>, de <strong>Raison</strong> ou de <strong>Précision</strong> sans lancer les dés.</p>",
        effetNegatif:
          "<p>Cependant, tant que ce <strong>DON</strong> est coché, votre ombre se déplace de son propre chef, ce qui dévoile votre nature et vous inflige un malus de <strong>−1</strong> aux <strong>TESTS</strong> d’<strong>Influence</strong>.</p>",
        effects: [
          {
            name: "Ombre autonome (Réflexes des Ombres)",
            img: "icons/magic/unholy/silhouette-robe-evil-power.webp",
            transfer: true,
            disabled: true,
            changes: [
              {
                key: "system.modificateurs.influence",
                type: "add",
                value: "-1",
              },
            ],
          },
        ],
      },
      {
        name: "Marche des Ombres",
        necessiteAction: false,
        effetPositif:
          "<p>Vous disparaissez dans votre ombre pour émerger dans une autre, située dans votre ligne de vue.</p>",
        effetNegatif:
          "<p>Cependant, les Ombres risquent de vous retenir. Lancez 1d6 : avec un résultat de 1, l’Obscurité choisit si vous ne réapparaissez qu’au début de votre prochain <strong>TOUR</strong> ou au mauvais endroit.</p>",
      },
    ],
  },
  {
    key: "marchespectre",
    name: "Marchespectre",
    img: "icons/magic/death/skull-energy-light-blue.webp",
    approchesBonus: ["volonte", "influence"],
    suggestionsPersonnalite: [
      "torturé·e",
      "introversion",
      "capable d’empathie",
      "maniaque",
      "silence",
      "visionnaire",
      "prudence",
    ],
    suggestionsFormation: [
      "exorcisme",
      "saintes Écritures",
      "rites funéraires",
      "occultisme",
      "écouter",
      "interpréter les présages",
      "vie après la mort",
    ],
    description:
      "<p>Lié aux <strong>Déchus</strong>, vous marchez sur la frontière ténue entre le monde des vivants et le royaume des morts sans repos.</p>",
    pulsion: {
      resume: "Obéir à la volonté et à la vengeance des esprits",
      description:
        "<p>« Obéir à la volonté des esprits, en vous laissant consumer par leur soif de vengeance et leurs exigences sans fin. »</p>",
      paliers:
        "<p>Plus votre héritage s'éveille, plus les voix des défunts couvrent celles des vivants.</p>",
    },
    dons: [
      {
        name: "Pâles murmures",
        necessiteAction: false,
        effetPositif:
          "<p>Vous prenez contact avec un esprit et pouvez lui poser une question à laquelle il doit répondre sincèrement.</p>",
        effetNegatif:
          "<p>Cependant, vous pâlissez et adoptez une apparence troublante. Vous subissez un malus de <strong>−1</strong> aux <strong>TESTS</strong> d’<strong>Influence</strong> tant que ce <strong>DON</strong> est coché.</p>",
        effects: [
          {
            name: "Teint cadavérique (Pâles murmures)",
            img: "icons/magic/death/undead-ghost-scream-teal.webp",
            transfer: true,
            disabled: true,
            changes: [
              {
                key: "system.modificateurs.influence",
                type: "add",
                value: "-1",
              },
            ],
          },
        ],
      },
      {
        name: "Présence éthérée",
        necessiteAction: false,
        effetPositif:
          "<p>Vous matérialisez un esprit qui gêne un sujet ou dérange de petits objets dans une zone de votre choix jusqu’à la fin de votre prochain <strong>TOUR</strong>.</p>",
        effetNegatif:
          "<p>Cependant, vous vous exposez aux tourments de l’esprit invoqué. Lancez 1d6 : avec un résultat de 1, vous subissez la <strong>peur</strong>.</p>",
      },
      {
        name: "Marche spectrale",
        necessiteAction: false,
        effetPositif:
          "<p>Vous devenez intangible pendant un moment. Vous pouvez <strong>RÉAGIR</strong> aux attaques physiques sans lancer les dés ou traverser des obstacles, tels qu’une porte ou un mur.</p>",
        effetNegatif:
          "<p>Cependant, vous risquez de laisser un peu de vous-même dans l’au-delà. Soulignez l’un de vos traits de <strong>PERSONNALITÉ</strong> : tant que ce <strong>DON</strong> est coché, vous ne pouvez pas l’utiliser.</p>",
      },
      {
        name: "Ultime étincelle",
        necessiteAction: false,
        effetPositif:
          "<p>Vous revivez par les cinq sens les derniers moments de la vie d’un sujet, depuis son point de vue.</p>",
        effetNegatif:
          "<p>Cependant, vous risquez également de ressentir le traumatisme associé, très réaliste. Lancez 1d6 : avec un résultat de 1, vous subissez 1 <strong>BLESSURE</strong>.</p>",
      },
      {
        name: "Possession",
        necessiteAction: false,
        effetPositif:
          "<p>Vous invoquez un esprit que vous accueillez dans votre corps mortel. Augmentez d’un cran le dé d’une de vos <strong>APPROCHES</strong> (maximum d10) pendant la <strong>SCÈNE</strong> en cours.</p>",
        effetNegatif:
          "<p>Cependant, l’esprit se nourrit de votre énergie. Lancez 1d6 : avec un résultat de 1, vous subissez l’<strong>épuisement</strong>.</p>",
      },
      {
        name: "Deuxième chance",
        necessiteAction: false,
        effetPositif:
          "<p>Cochez ce <strong>DON</strong> pour éviter de subir n’importe quel effet (<strong>BLESSURE</strong> comprise) qui vous mettrait <strong>HORS JEU</strong>.</p>",
        effetNegatif:
          "<p>Cependant, la mort exige son dû. Lancez 1d6 : avec un résultat de 1, un allié choisi par l’Obscurité subit l’effet à votre place.</p>",
      },
      {
        name: "Vision du trépas",
        necessiteAction: false,
        effetPositif:
          "<p>Vous infligez instantanément 1 <strong>BLESSURE</strong> à un sujet visible en lui faisant éprouver les tourments de l’au-delà.</p>",
        effetNegatif:
          "<p>Cependant, vous risquez de vous abandonner à la soif de vengeance des esprits. Lancez 1d6 : avec un résultat de 1, vous subissez la <strong>colère</strong>.</p>",
      },
      {
        name: "Cœur arrêté",
        necessiteAction: false,
        effetPositif:
          "<p>Tant que ce <strong>DON</strong> est coché, vous n’avez besoin ni de manger, ni de boire, ni de dormir et vous ignorez les effets de l’<strong>épuisement</strong> (mais vous le cochez malgré tout si vous le subissez).</p>",
        effetNegatif:
          "<p>Cependant, vous vous sentez entièrement déconnecté de la vie. Tant que ce <strong>DON</strong> est coché, vous ne pouvez pas utiliser vos <strong>MOBILES</strong>.</p>",
        effects: [
          {
            name: "Cœur arrêté (Immunité Épuisement / Blocage Mobiles)",
            img: "icons/magic/death/undead-skeleton-rags-blue.webp",
            transfer: true,
            disabled: true,
            changes: [
              {
                key: "system.immunites.epuisement",
                type: "override",
                value: "true",
              },
              {
                key: "system.blocages.mobiles",
                type: "override",
                value: "true",
              },
            ],
          },
        ],
      },
      {
        name: "Martyre",
        necessiteAction: false,
        effetPositif:
          "<p>Guérissez instantanément 1 des <strong>BLESSURES</strong> d’un allié. S’il était <strong>HORS JEU</strong>, retirez sa dernière <strong>BLESSURE</strong> et ramenez-le en jeu.</p>",
        effetNegatif:
          "<p>Cependant, vous sacrifiez votre propre énergie vitale pour accomplir ce miracle : vous subissez immédiatement 1 <strong>BLESSURE</strong>.</p>",
      },
    ],
  },
  {
    key: "masquegriffe",
    name: "Masquegriffe",
    img: "icons/creatures/claws/claw-talons-glowing-orange.webp",
    approchesBonus: ["force", "precision"],
    suggestionsPersonnalite: [
      "sauvage",
      "alpha",
      "comportement violent",
      "irritable",
      "protéger",
      "indépendance",
      "rebelle",
    ],
    suggestionsFormation: [
      "menacer",
      "pister",
      "chasser",
      "lutte à mains nues",
      "explorer",
      "éviter les obstacles",
      "tendre des embuscades",
    ],
    description:
      "<p>Lié aux <strong>Férals</strong>, une bête tapie sous votre peau aiguise vos sens et réclame la chasse.</p>",
    pulsion: {
      resume: "Chasser des humains comme des proies",
      description:
        "<p>« Vous ressentez le besoin de chasser des humains, une pulsion sauvage qui vous pousse à les considérer comme des proies. »</p>",
      paliers:
        "<p>Plus votre héritage s'éveille, plus votre instinct de prédateur prend le pas sur votre humanité.</p>",
    },
    dons: [
      {
        name: "Forme bestiale",
        necessiteAction: false,
        effetPositif:
          "<p>Vous développez des aspects animaux. Vous bénéficiez d’un bonus de <strong>+1</strong> aux <strong>TESTS</strong> de <strong>Force</strong> et ignorez les effets de l’<strong>épuisement</strong> pendant cette <strong>SCÈNE</strong>.</p>",
        effetNegatif:
          "<p>Cependant, vous risquez de vous laisser emporter par vos instincts de chasseur. Lancez 1d6 : avec un résultat de 1, vous subissez la <strong>colère</strong>.</p>",
      },
      {
        name: "Sixième sens",
        necessiteAction: false,
        effetPositif:
          "<p>Votre instinct vous avertit des menaces proches : l’Obscurité vous donne un indice concernant leur nature et vous savez sans l’ombre d’un doute s’il s’agit de Nuisibles.</p>",
        effetNegatif:
          "<p>Cependant, le danger que vous percevez vous met à cran. Lancez 1d6 : avec un résultat de 1, vous subissez l’<strong>angoisse</strong>.</p>",
      },
      {
        name: "Vision de prédateur",
        necessiteAction: false,
        effetPositif:
          "<p>Vous percevez les plus infimes détails, même dans le noir ; vous bénéficiez d’un bonus de <strong>+1</strong> aux <strong>TESTS</strong> de <strong>Précision</strong> pendant cette <strong>SCÈNE</strong>.</p>",
        effetNegatif:
          "<p>Cependant, la surcharge sensorielle vous trouble. Vous subissez un malus de <strong>−1</strong> aux <strong>TESTS</strong> de <strong>Raison</strong> tant que ce <strong>DON</strong> est coché.</p>",
        effects: [
          {
            name: "Surcharge sensorielle (Vision de prédateur)",
            img: "icons/creatures/eyes/humanoid-single-yellow.webp",
            transfer: true,
            disabled: true,
            changes: [
              {
                key: "system.modificateurs.raison",
                type: "add",
                value: "-1",
              },
            ],
          },
        ],
      },
      {
        name: "Protection de la meute",
        necessiteAction: false,
        effetPositif:
          "<p>Vous subissez 1 <strong>BLESSURE</strong> à la place d’un allié. De plus, vous bénéficiez d’un bonus de <strong>+1</strong> aux <strong>TESTS</strong> de <strong>Volonté</strong> pendant cette <strong>SCÈNE</strong>.</p>",
        effetNegatif:
          "<p>Cependant, votre attention se limite à la personne qui vous a fait du mal. Jusqu’à la fin de la <strong>SCÈNE</strong>, vous subissez un malus de <strong>−1</strong> aux <strong>TESTS</strong> qui ne la prennent pas pour cible. Cet effet disparaît dès que vous l’éliminez.</p>",
      },
      {
        name: "Voix du superprédateur",
        necessiteAction: false,
        effetPositif:
          "<p>Vous arrivez à calmer un animal, même furieux, et le persuadez même de vous aider. Il vous obéit de son mieux et va jusqu’à vous défendre.</p>",
        effetNegatif:
          "<p>Cependant, s’il arrive quelque chose de néfaste à cet animal, vous subissez aussitôt la <strong>colère</strong>.</p>",
      },
      {
        name: "Guérison accélérée",
        necessiteAction: false,
        effetPositif:
          "<p>Vous guérissez instantanément de 1 <strong>BLESSURE</strong> grâce à votre métabolisme exceptionnel.</p>",
        effetNegatif:
          "<p>Cependant, la rapidité de votre métabolisme vous creuse l’estomac. Lancez 1d6 : avec un résultat de 1, vous subissez l’<strong>épuisement</strong>.</p>",
      },
      {
        name: "Déplacement exceptionnel",
        necessiteAction: false,
        effetPositif:
          "<p>Tant que ce <strong>DON</strong> est coché, vous pouvez atteindre des lieux inaccessibles autrement en bondissant, en planant, en rampant ou en vous déplaçant comme un prédateur.</p>",
        effetNegatif:
          "<p>Cependant, vous adoptez alors un aspect plus bestial qu’humain. Vous subissez le <strong>désavantage</strong> aux <strong>TESTS</strong> d’<strong>Influence</strong> tant que ce <strong>DON</strong> est coché.</p>",
      },
      {
        name: "Instinct exceptionnel",
        necessiteAction: false,
        effetPositif:
          "<p>Vous réussissez automatiquement une <strong>RÉACTION</strong> de <strong>Force</strong>, de <strong>Volonté</strong> ou de <strong>Précision</strong>.</p>",
        effetNegatif:
          "<p>Cependant, vous avez du mal à vous retenir de riposter. Vous subissez le <strong>désavantage</strong> aux <strong>TESTS</strong> de <strong>Raison</strong> tant que ce <strong>DON</strong> est coché.</p>",
      },
      {
        name: "Cuir de bête",
        necessiteAction: false,
        effetPositif:
          "<p>Votre peau devient aussi résistante que celle d’un Féral. Les armes ordinaires ne peuvent pas vous infliger de <strong>BLESSURES</strong> pendant cette <strong>SCÈNE</strong>.</p>",
        effetNegatif:
          "<p>Cependant, vous devenez vulnérable à l’argent et à l’argentacier. Vous subissez le <strong>désavantage</strong> aux <strong>TESTS</strong> qui les impliquent pendant cette <strong>SCÈNE</strong>.</p>",
      },
    ],
  },
  {
    key: "porteruine",
    name: "Porteruine",
    img: "icons/magic/symbols/runes-star-pentagon-orange.webp",
    approchesBonus: ["raison", "volonte"],
    suggestionsPersonnalite: [
      "rancune",
      "esprit de revanche",
      "malveillance",
      "fatalisme",
      "trouble mental",
      "ambiguïté",
      "impassibilité",
    ],
    suggestionsFormation: [
      "lignes de la main",
      "interprétation",
      "rituels interdits",
      "résignation",
      "manipuler",
      "corrompre",
      "sixième sens",
    ],
    description:
      "<p>Lié aux <strong>Arcanés</strong>, vous tissez des malédictions subtiles et contemplez les fils brisés du destin.</p>",
    pulsion: {
      resume: "Conduire les autres vers le malheur",
      description:
        "<p>« Conduire les autres vers le malheur en les regardant s’acheminer vers le pire destin possible. »</p>",
      paliers:
        "<p>Plus votre héritage s'éveille, plus la poisse et les mauvais présages s'accumulent autour de vous.</p>",
    },
    dons: [
      {
        name: "Mauvais présage",
        necessiteAction: false,
        effetPositif:
          "<p>Vous demandez à l’Obscurité de révéler la menace la plus pressante qui pèse sur un sujet. Elle vous la montrera sous la forme d’une brève vision.</p>",
        effetNegatif:
          "<p>Cependant, cette vision risque de vous effrayer. Lancez 1d6 : avec un résultat de 1, vous subissez la <strong>peur</strong>.</p>",
      },
      {
        name: "Destins croisés",
        necessiteAction: false,
        effetPositif:
          "<p>Vous devenez brièvement une version de vous-même qui a connu une vie meilleure. Pendant une <strong>SCÈNE</strong>, augmentez d’un cran le dé d’une <strong>APPROCHE</strong> de votre choix (maximum d10).</p>",
        effetNegatif:
          "<p>Cependant, vous risquez de regretter le bonheur que vous n’avez jamais eu. Lancez 1d6 : avec un résultat de 1, vous subissez la <strong>colère</strong>.</p>",
      },
      {
        name: "Cieux hostiles",
        necessiteAction: false,
        effetPositif:
          "<p>Votre présence détériore la météo dans une zone et invoque le brouillard, la pluie ou le vent.</p>",
        effetNegatif:
          "<p>Cependant, vous risquez aussi d’attirer la foudre. Lancez 1d6 : avec un résultat de 1, un sujet aléatoire de la <strong>SCÈNE</strong> (choisi par l’Obscurité) subit 1 <strong>BLESSURE</strong>.</p>",
      },
      {
        name: "Sinistre diversion",
        necessiteAction: false,
        effetPositif:
          "<p>Après avoir pris connaissance du résultat du dé d’Obscurité, vous forcez l’Obscurité à le relancer.</p>",
        effetNegatif:
          "<p>Cependant, si le nouveau résultat est supérieur au précédent, le malheur vous frappe : vous subissez 1 <strong>BLESSURE</strong> en plus des autres effets du dé d’Obscurité.</p>",
      },
      {
        name: "Échos de la ruine",
        necessiteAction: false,
        effetPositif:
          "<p>Vous attirez le malheur sur un sujet, qui subit quelques coups de malchance mineurs pendant toute la <strong>SCÈNE</strong>. Vous bénéficiez de l’<strong>avantage</strong> aux <strong>TESTS</strong> de <strong>Subterfuge</strong> effectués contre lui.</p>",
        effetNegatif:
          "<p>Cependant, le fatalisme vous gagne. Vous subissez un malus de <strong>−1</strong> aux <strong>TESTS</strong> de <strong>Volonté</strong> tant que ce <strong>DON</strong> est coché.</p>",
        effects: [
          {
            name: "Fatalisme (Échos de la ruine)",
            img: "icons/magic/unholy/orb-beam-pink.webp",
            transfer: true,
            disabled: true,
            changes: [
              {
                key: "system.modificateurs.volonte",
                type: "add",
                value: "-1",
              },
            ],
          },
        ],
      },
      {
        name: "Inscription de souvenir",
        necessiteAction: false,
        effetPositif:
          "<p>Vous imprégnez un petit objet, une boisson ou un morceau de nourriture d’un souvenir. La première personne à toucher ou consommer le support perçoit le souvenir tel que vous l’y avez gravé.</p>",
        effetNegatif:
          "<p>Cependant, vous risquez d’oublier vous-même ce souvenir. Lancez 1d6 : avec un résultat de 1, le souvenir passe entièrement dans l’objet et vous l’oubliez.</p>",
      },
      {
        name: "Bénédiction malfaisante",
        necessiteAction: false,
        effetPositif:
          "<p>Choisissez un sujet et subissez 1 <strong>BLESSURE</strong>. C’est le sujet qui la subit à votre place.</p>",
        effetNegatif:
          "<p>Cependant, l’effet risque de ne pas se transférer entièrement. Lancez 1d6 : avec un résultat de 1, vous subissez tous les deux la <strong>BLESSURE</strong>.</p>",
      },
      {
        name: "Miroir des malheurs",
        necessiteAction: false,
        effetPositif:
          "<p>Redirigez 1 <strong>BLESSURE</strong>, un <strong>ÉTAT</strong> ou tout autre effet négatif que vient de subir un allié vers un autre sujet de votre choix.</p>",
        effetNegatif:
          "<p>Cependant, lancez 1d6 : avec un résultat de 1, l’effet ne prend pas pour cible le sujet choisi, c’est l’Obscurité qui décide qui le subit.</p>",
      },
      {
        name: "Rêve prophétique",
        necessiteAction: false,
        effetPositif:
          "<p>Avant de dormir, demandez à l’Obscurité de vous envoyer une vision concernant le sujet de votre choix. Elle vous révélera quelque chose d’important sous la forme d’une prémonition onirique.</p>",
        effetNegatif:
          "<p>Cependant, le songe vous trouble. Vous subissez l’<strong>épuisement</strong>.</p>",
      },
    ],
  },
  {
    key: "tramesort",
    name: "Tramesort",
    img: "icons/sundries/gaming/dice-runed-brown.webp",
    approchesBonus: ["influence", "subterfuge"],
    suggestionsPersonnalite: [
      "extravagance",
      "téméraire",
      "imprévisible",
      "moquerie",
      "imprudence",
      "espiègle",
      "provocation",
    ],
    suggestionsFormation: [
      "prendre des risques",
      "deviner",
      "détourner l’attention",
      "mentir",
      "exploiter la situation",
      "troubler",
      "parier",
    ],
    description:
      "<p>Lié aux <strong>Enchantés</strong>, vous jouez avec les illusions, les pactes et les caprices du hasard.</p>",
    pulsion: {
      resume: "Mettre en jeu votre destin ou celui de vos proches",
      description:
        "<p>« Mettre en jeu votre destin ou celui des personnes que vous aimez, en sachant fort bien que cette prise de risque entraînera des conséquences néfastes. »</p>",
      paliers:
        "<p>Plus votre héritage s'éveille, plus le goût du pari irréfléchi et de la duperie vous consume.</p>",
    },
    dons: [
      {
        name: "Destin favorable",
        necessiteAction: false,
        effetPositif:
          "<p>Vous faites basculer le sort en votre faveur. Vous bénéficiez de l’<strong>avantage</strong> à un <strong>TEST</strong> de votre choix.</p>",
        effetNegatif:
          "<p>Cependant, il arrive que le destin riposte. Lancez 1d6 : avec un résultat impair, l’Obscurité choisit en secret l’un de vos alliés, qui subit le <strong>désavantage</strong> à son prochain test.</p>",
      },
      {
        name: "Paradoxe enchanté",
        necessiteAction: false,
        effetPositif:
          "<p>Vous biaisez brièvement les lois de la physique : vous tombez plus lentement que vous ne devriez, vous vous faufilez par un espace trop étroit pour vous ou vous déplacez un objet trop lourd.</p>",
        effetNegatif:
          "<p>Cependant, votre esprit se rebelle contre l’absurdité du phénomène. Lancez 1d6 : avec un résultat de 1, vous subissez la <strong>confusion</strong>.</p>",
      },
      {
        name: "Forme trompeuse",
        necessiteAction: false,
        effetPositif:
          "<p>Pendant la <strong>SCÈNE</strong> en cours, vous adoptez la forme d’un petit animal, comme un chat, une pie ou un renard. Vous pouvez reprendre forme humaine à tout moment.</p>",
        effetNegatif:
          "<p>Cependant, quand vous reprenez forme humaine, lancez 1d6 : avec un résultat impair, vous subissez un malus de <strong>−1</strong> aux <strong>TESTS</strong> de <strong>Raison</strong> et vous conservez un trait caractéristique du comportement de l’animal jusqu’à ce que ce <strong>DON</strong> soit décoché.</p>",
      },
      {
        name: "Voix trompeuses",
        necessiteAction: false,
        effetPositif:
          "<p>Vous créez des bruits irritants qui distraient un sujet. Vous bénéficiez d’un bonus de <strong>+1</strong> aux <strong>TESTS</strong> de <strong>Précision</strong> effectués contre lui jusqu’à la fin de la <strong>SCÈNE</strong>.</p>",
        effetNegatif:
          "<p>Cependant, entretenir l’illusion vous fatigue. Vous subissez l’<strong>épuisement</strong> à la fin de la <strong>SCÈNE</strong>.</p>",
      },
      {
        name: "Pacte avec les Enchantés",
        necessiteAction: false,
        effetPositif:
          "<p>Activez ce <strong>DON</strong> quand vous passez un marché avec un sujet. S’il en enfreint les termes, vous le savez aussitôt et il subit 1 <strong>BLESSURE</strong>.</p>",
        effetNegatif:
          "<p>Cependant, si vous enfreignez les termes du marché, vous subissez les mêmes effets.</p>",
      },
      {
        name: "Sans scrupules",
        necessiteAction: false,
        effetPositif:
          "<p>Vous bénéficiez de l’<strong>avantage</strong> aux <strong>TESTS</strong> de <strong>Subterfuge</strong> et ignorez les effets de la <strong>honte</strong> jusqu’à la fin de la <strong>SCÈNE</strong>.</p>",
        effetNegatif:
          "<p>Cependant, votre résistance morale s’évanouit. Vous subissez un malus de <strong>−1</strong> aux <strong>TESTS</strong> de <strong>Volonté</strong> tant que ce <strong>DON</strong> est coché.</p>",
        effects: [
          {
            name: "Moralité dissoute (Sans scrupules)",
            img: "icons/magic/control/debuff-chains-purple.webp",
            transfer: true,
            disabled: true,
            changes: [
              {
                key: "system.modificateurs.volonte",
                type: "add",
                value: "-1",
              },
            ],
          },
        ],
      },
      {
        name: "Miroir arcanique",
        necessiteAction: false,
        effetPositif:
          "<p>Vous adoptez l’apparence de quelqu’un que vous avez vu au moins une fois. L’effet dure toute la <strong>SCÈNE</strong> en cours.</p>",
        effetNegatif:
          "<p>Cependant, la personnalité du sujet risque de déteindre sur vous. Lancez 1d6 : avec un résultat de 1, vous ne pouvez plus utiliser vos <strong>MOBILES</strong> tant que ce <strong>DON</strong> est coché.</p>",
      },
      {
        name: "Secrets et mensonges",
        necessiteAction: false,
        effetPositif:
          "<p>Les Enchantés vous chuchotent le nom véritable d’un individu et vous révèlent s’il est réellement ce qu’il prétend être.</p>",
        effetNegatif:
          "<p>Cependant, les Enchantés peuvent aussi vous tromper. L’Obscurité lance 1d6 : avec un résultat de 1, elle peut vous mentir et vous n’avez aucun moyen de le savoir.</p>",
      },
      {
        name: "Or des fous",
        necessiteAction: false,
        effetPositif:
          "<p>Vous modifiez l’apparence d’un objet pendant une <strong>SCÈNE</strong> en le faisant paraître bien plus (ou bien moins) précieux, raffiné ou élégant qu’il ne l’est vraiment.</p>",
        effetNegatif:
          "<p>Cependant, les Enchantés vous jouent parfois de mauvais tours. L’Obscurité lance 1d6 : avec un résultat de 1, elle peut faire cesser l’illusion au moment le plus inopportun.</p>",
      },
    ],
  },
];

/* -------------------------------------------- */
/*  Données de référence : Ressources (Permanentes & Consommables) */
/* -------------------------------------------- */

const RESSOURCES_DATA = [
  {
    name: "Arme d'argentacier",
    img: "icons/weapons/swords/sword-guard-steel-white.webp",
    system: {
      categorie: "permanente",
      quantite: 1,
      consommee: false,
      familleCible: "ferals",
      description:
        "<p>Fabriquée par les maîtres forgerons de l’ordre du Crépuscule selon un procédé mystérieux qui la rend exceptionnellement tranchante et durable. Réduit la difficulté des tests face aux <strong>Férals</strong> (vulnérables à l’argent et à l’argentacier).</p>",
    },
    effects: [
      {
        name: "Arme d'argentacier (Vulnérabilité Férals)",
        img: "icons/weapons/swords/sword-guard-steel-white.webp",
        transfer: true,
        disabled: false,
        flags: { vileborn: { targetFamily: "ferals", difficultyReduction: 1 } },
        changes: [],
      },
    ],
  },
  {
    name: "Arme de fer froid",
    img: "icons/weapons/swords/greatsword-crossguard-steel.webp",
    system: {
      categorie: "permanente",
      quantite: 1,
      consommee: false,
      familleCible: "enchantes",
      description:
        "<p>Forgée sans chaleur ardente selon les rites de l'Ordre. Réduit la difficulté des tests face aux <strong>Enchantés</strong>, qui craignent le contact du fer froid.</p>",
    },
    effects: [
      {
        name: "Arme de fer froid (Vulnérabilité Enchantés)",
        img: "icons/weapons/swords/greatsword-crossguard-steel.webp",
        transfer: true,
        disabled: false,
        flags: { vileborn: { targetFamily: "enchantes", difficultyReduction: 1 } },
        changes: [],
      },
    ],
  },
  {
    name: "Pendentif en véralux",
    img: "icons/equipment/neck/amulet-round-gold-yellow.webp",
    system: {
      categorie: "permanente",
      quantite: 1,
      consommee: false,
      familleCible: "ombres",
      description:
        "<p>Pendentif qui emprisonne la dernière étincelle de vie arrachée aux yeux d’un mourant, émettant une lumière pure à laquelle toutes les <strong>Ombres</strong> sont vulnérables (réduit la difficulté contre elles).</p>",
    },
    effects: [
      {
        name: "Lumière de véralux (Vulnérabilité Ombres)",
        img: "icons/equipment/neck/amulet-round-gold-yellow.webp",
        transfer: true,
        disabled: false,
        flags: { vileborn: { targetFamily: "ombres", difficultyReduction: 1 } },
        changes: [],
      },
    ],
  },
  {
    name: "Symbole luminarien bénit",
    img: "icons/commodities/treasure/medal-sun-gold.webp",
    system: {
      categorie: "permanente",
      quantite: 1,
      consommee: false,
      familleCible: "arcanes",
      description:
        "<p>Symbole consacré par un dévot à la foi puissante et sincère, particulièrement efficace contre les <strong>Arcanés</strong> (réduit la difficulté des tests face à eux).</p>",
    },
    effects: [
      {
        name: "Symbole luminarien (Vulnérabilité Arcanés)",
        img: "icons/commodities/treasure/medal-sun-gold.webp",
        transfer: true,
        disabled: false,
        flags: { vileborn: { targetFamily: "arcanes", difficultyReduction: 1 } },
        changes: [],
      },
    ],
  },
  {
    name: "Monture élevée chez l'Ordre",
    img: "icons/environment/creatures/horse-brown.webp",
    system: {
      categorie: "permanente",
      quantite: 1,
      consommee: false,
      familleCible: "tous",
      description:
        "<p>Monture formée depuis son plus jeune âge au sein de l'ordre du Crépuscule à ne pas connaître la peur en présence de Nuisibles. Réduit la difficulté des tests de poursuite, de fuite ou d'équitation face aux créatures de l'Obscurité.</p>",
    },
    effects: [],
  },
  {
    name: "Charge dispersive",
    img: "icons/weapons/thrown/bomb-fuse-black-pink.webp",
    system: {
      categorie: "consommable",
      quantite: 1,
      consommee: false,
      familleCible: "tous",
      description:
        "<p>Engin explosif qui répand de la poudre ou des fragments dans une vaste zone (salpêtre, argent, fer froid ou liquide inflammable). À barrer après utilisation.</p>",
    },
    effects: [],
  },
  {
    name: "Eau bénite",
    img: "icons/consumables/potions/bottle-bulb-corked-blue.webp",
    system: {
      categorie: "consommable",
      quantite: 1,
      consommee: false,
      familleCible: "arcanes",
      description:
        "<p>Fonctionne de manière similaire à un symbole luminarien bénit (particulièrement efficace contre les <strong>Arcanés</strong>), mais s’épuise après une seule utilisation.</p>",
    },
    effects: [
      {
        name: "Eau bénite consacrée (Vulnérabilité Arcanés)",
        img: "icons/consumables/potions/bottle-bulb-corked-blue.webp",
        transfer: true,
        disabled: false,
        flags: { vileborn: { targetFamily: "arcanes", difficultyReduction: 1 } },
        changes: [],
      },
    ],
  },
  {
    name: "Mixture d'ombréchine",
    img: "icons/consumables/potions/potion-vial-corked-purple.webp",
    system: {
      categorie: "consommable",
      quantite: 1,
      consommee: false,
      familleCible: "",
      description:
        "<p>Permet à la personne qui la consomme d’<strong>ignorer les effets d’un état particulier jusqu’à la fin de la scène</strong>. À la fin de la scène, l'utilisateur subit automatiquement l’<strong>épuisement</strong>. À barrer après usage.</p>",
    },
    effects: [
      {
        name: "Mixture d'ombréchine (Immunité temporaire d'état)",
        img: "icons/consumables/potions/potion-vial-corked-purple.webp",
        transfer: true,
        disabled: false,
        flags: {
          vileborn: {
            endOfScene: true,
            onExpireState: "epuisement",
          },
        },
        changes: [],
      },
    ],
  },
  {
    name: "Dose de Rêverie",
    img: "icons/consumables/potions/potion-bottle-skull-label-red.webp",
    system: {
      categorie: "consommable",
      quantite: 1,
      consommee: false,
      familleCible: "",
      description:
        "<p>Substance alchimique synthétisée à partir du sang des Nuisibles. Guérit <strong>toutes les blessures</strong> et efface <strong>toutes les cases cochées</strong> d'Héritage et de Dons, mais expose à un jet d'addiction (Inhalation : 1d12 ; Ingestion : 1d8 ; Injection : 1d6 — sur 1, +1 pt d'addiction).</p>",
    },
    effects: [],
  },
];

/* -------------------------------------------- */
/*  Données de référence : Nuisibles & Défis du livre de base */
/* -------------------------------------------- */

const DEFIS_DATA = [
  {
    name: "Mégère (Arcanée)",
    img: "icons/creatures/magical/spirit-undead-horned-blue.webp",
    system: {
      categorie: "arcanes",
      estNuisible: true,
      description:
        "<p>Sorcière corrompue par les rituels interdits de l'Obscurité, tissant malédictions et illusions dans les brumes.</p>",
      progression: { value: 0, max: 6 },
      modificateursDifficulte: {
        force: 0,
        volonte: 1,
        influence: 1,
        raison: 0,
        precision: 0,
        subterfuge: 1,
      },
      paliersObscurite: [
        {
          seuilMin: 6,
          seuilMax: 8,
          label: "6-8 — Murmures empoisonnés",
          effet: "Le Paria subit l'état Angoisse.",
        },
        {
          seuilMin: 9,
          seuilMax: 11,
          label: "9-11 — Maléfice fulgurant",
          effet: "Le Paria subit 1 Blessure et l'état Confusion.",
        },
        {
          seuilMin: 12,
          seuilMax: 12,
          label: "12 — Invocation de l'abîme",
          effet: "Toutes les difficultés augmentent de +1 jusqu'à la fin de la scène.",
        },
      ],
      declencheurs: [
        {
          caseNumero: 3,
          titre: "Voile de brume maudite",
          effet: "La Mégère brouille les sens : +1 en difficulté de Précision et Raison.",
          declenche: false,
        },
        {
          caseNumero: 6,
          titre: "Dernier sortilège",
          effet: "Avant de succomber, elle inflige l'état Honte ou Peur à son assaillant.",
          declenche: false,
        },
      ],
      reglesSpeciales:
        "<p><strong>Vulnérabilité :</strong> Les symboles luminariens bénits et l'eau bénite réduisent la difficulté des tests de 1.</p>",
    },
  },
  {
    name: "Sorcière (Arcané)",
    img: "icons/creatures/magical/spirit-undead-horned-blue.webp",
    system: {
      categorie: "arcanes",
      estNuisible: true,
      description:
        "<p>Les Sorcières sont si anciennes et puissantes qu'elles ne conservent plus aucune trace d'humanité. Leur simple présence gâte les récoltes, rend malades des villages entiers et plonge la population dans le désespoir.</p>",
      progression: { value: 0, max: 11 },
      modificateursDifficulte: {
        force: 0,
        volonte: 3,
        influence: 2,
        raison: 1,
        precision: 0,
        subterfuge: 3,
      },
      paliersObscurite: [
        {
          seuilMin: 7,
          seuilMax: 9,
          label: "7-9 — Détourne ton attention",
          effet:
            "La ou le Paria qui vient d’AGIR doit réussir une RÉACTION de Raison (5) pour éviter de subir la confusion.",
        },
        {
          seuilMin: 10,
          seuilMax: 11,
          label: "10-11 — Nuée de corbeaux ou d’insectes",
          effet:
            "Tous les Parias doivent réussir une RÉACTION de Précision ou de Force (5) pour éviter de subir 1 BLESSURE.",
        },
        {
          seuilMin: 12,
          seuilMax: 12,
          label: "12 — Dévore une partie de ton identité",
          effet:
            "La ou le Paria qui vient d’AGIR doit réussir une RÉACTION de Volonté (6) pour éviter d’effacer un trait de PERSONNALITÉ. L'emplacement pourra recevoir un nouveau trait ultérieurement, mais cette partie de lui-même ne reviendra jamais.",
        },
      ],
      declencheurs: [
        {
          caseNumero: 2,
          titre: "Brouillard impénétrable",
          effet:
            "La DIFFICULTÉ des TESTS qui reposent sur la vue augmente de 1.",
          declenche: false,
        },
        {
          caseNumero: 5,
          titre: "Décharge d’énergie obscure",
          effet:
            "Tous les Parias subissent l'épuisement et doivent réussir une RÉACTION de Volonté (5) pour éviter de subir 1 BLESSURE.",
          declenche: false,
        },
        {
          caseNumero: 9,
          titre: "Invisible dans le décor",
          effet:
            "La Sorcière se fond parfaitement dans le décor et devient tout à fait invisible.",
          declenche: false,
        },
        {
          caseNumero: 11,
          titre: "Malédiction avant de mourir",
          effet:
            "L’Obscurité reçoit une COMPLICATION qu'elle peut utiliser contre la ou le Paria qui a porté le coup fatal à tout moment par la suite.",
          declenche: false,
        },
      ],
      reglesSpeciales: "",
    },
  },
  {
    name: "Succube (Arcané)",
    img: "icons/creatures/magical/spirit-undead-horned-blue.webp",
    system: {
      categorie: "arcanes",
      estNuisible: true,
      description:
        "<p>De toutes les personnes qui s'abandonnent à l’Obscurité, les Succubes sont les plus ignobles. Malveillants et trompeurs, ils abandonnent leur humanité en échange de bribes de pouvoir.</p>",
      progression: { value: 0, max: 5 },
      modificateursDifficulte: {
        force: 0,
        volonte: 1,
        influence: 0,
        raison: 1,
        precision: 0,
        subterfuge: 1,
      },
      paliersObscurite: [
        {
          seuilMin: 6,
          seuilMax: 9,
          label: "6-9 — Décharge d’énergie obscure",
          effet:
            "Tous les Parias subissent l'épuisement et doivent réussir une RÉACTION de Volonté (5) pour éviter de subir 1 BLESSURE.",
        },
        {
          seuilMin: 10,
          seuilMax: 12,
          label: "10-12 — Nuée de corbeaux ou d’insectes",
          effet:
            "Tous les Parias doivent réussir une RÉACTION de Précision ou de Force (5) pour éviter de subir 1 BLESSURE.",
        },
      ],
      declencheurs: [
        {
          caseNumero: 2,
          titre: "Brouillard impénétrable",
          effet:
            "La DIFFICULTÉ des TESTS qui reposent sur la vue augmente de 1.",
          declenche: false,
        },
        {
          caseNumero: 4,
          titre: "Tentative de fuite",
          effet:
            "Si les Parias n’obtiennent pas la 5e RÉUSSITE d'ici la fin du prochain TOUR, il s'échappe.",
          declenche: false,
        },
      ],
      reglesSpeciales: "",
    },
  },
  {
    name: "Poltergeist (Déchu)",
    img: "icons/magic/death/undead-ghost-scream-teal.webp",
    system: {
      categorie: "dechus",
      estNuisible: true,
      description:
        "<p>Esprit tourmenté projetant meubles, éclats de verre et objets tranchants dans une rage aveugle.</p>",
      progression: { value: 0, max: 5 },
      modificateursDifficulte: {
        force: 2,
        volonte: 0,
        influence: 1,
        raison: 0,
        precision: 1,
        subterfuge: 0,
      },
      paliersObscurite: [
        {
          seuilMin: 6,
          seuilMax: 9,
          label: "6-9 — Projection violente",
          effet: "Un objet percute le Paria : 1 Blessure.",
        },
        {
          seuilMin: 10,
          seuilMax: 12,
          label: "10-12 — Hurlement d'outre-tombe",
          effet: "Tous les Parias présents subissent l'état Peur.",
        },
      ],
      declencheurs: [
        {
          caseNumero: 3,
          titre: "Tempête télékinétique",
          effet: "La pièce entière se soulève : chaque Paria doit réussir une Réaction de Précision ou subir 1 Blessure.",
          declenche: false,
        },
      ],
      reglesSpeciales:
        "<p><strong>Intangible :</strong> Insensible aux attaques physiques ordinaires tant que du salpêtre, un rituel d'exorcisme ou un pouvoir spectral ne l'a pas matérialisé.</p>",
    },
  },
  {
    name: "Revenant (Déchu)",
    img: "icons/magic/death/undead-ghost-scream-teal.webp",
    system: {
      categorie: "dechus",
      estNuisible: true,
      description:
        "<p>Les Revenants sont des individus qui ont été tués injustement et reviennent dans le monde des vivants pour assouvir leur vengeance contre leurs meurtriers. Violents et implacables, ils déchaînent toute leur fureur contre tout ce qu’ils croisent, sans se soucier du mal qu’ils peuvent causer.</p>",
      progression: { value: 0, max: 7 },
      modificateursDifficulte: {
        force: 1,
        volonte: 2,
        influence: 1,
        raison: 1,
        precision: 1,
        subterfuge: 0,
      },
      paliersObscurite: [
        {
          seuilMin: 6,
          seuilMax: 7,
          label: "6-7 — Images de son lynchage",
          effet:
            "Tous les Parias doivent réussir une RÉACTION de Volonté (6) pour éviter l'angoisse.",
        },
        {
          seuilMin: 8,
          seuilMax: 10,
          label: "8-10 — Jet violent d’objets",
          effet:
            "La ou le Paria qui vient d’AGIR subit 1 BLESSURE.",
        },
        {
          seuilMin: 11,
          seuilMax: 12,
          label: "11-12 — Douleur de son injuste trépas",
          effet:
            "D’horribles blessures vous déchirent la chair : tous les Parias subissent 1 BLESSURE. Ils doivent aussi réussir une RÉACTION de Volonté (6) pour éviter la peur.",
        },
      ],
      declencheurs: [
        {
          caseNumero: 3,
          titre: "Devient immatériel",
          effet:
            "S’il n'était pas déjà immatériel, le Revenant quitte son corps et le devient.",
          declenche: false,
        },
        {
          caseNumero: 6,
          titre: "Sape la force vitale",
          effet:
            "Le Revenant sape la force vitale des Parias par sa seule présence. Tous les Parias subissent l'épuisement.",
          declenche: false,
        },
      ],
      reglesSpeciales:
        "<p>Un Revenant se manifeste souvent en habitant son propre cadavre. Par conséquent, il est généralement tangible, mais peut abandonner cette enveloppe à volonté pour devenir immatériel.</p>",
    },
  },
  {
    name: "Martyr gardien (Déchu)",
    img: "icons/magic/death/undead-ghost-scream-teal.webp",
    system: {
      categorie: "dechus",
      estNuisible: true,
      description:
        "<p>Les Martyrs gardiens comptent parmi les rares Déchus qui le sont devenus par choix. Voués à protéger un lieu ou un objet, ils subissent une momification délibérée qui transforme leur propre cadavre en enveloppe à laquelle ils sont liés. Leur tâche non résolue est la défense constante de ce qu’ils ont juré de protéger.</p>",
      progression: { value: 0, max: 10 },
      modificateursDifficulte: {
        force: 2,
        volonte: 2,
        influence: 2,
        raison: 1,
        precision: 0,
        subterfuge: 2,
      },
      paliersObscurite: [
        {
          seuilMin: 5,
          seuilMax: 6,
          label: "5-6 — Images de momification volontaire",
          effet:
            "Tous les Parias doivent réussir une RÉACTION de Volonté (6) pour éviter la peur.",
        },
        {
          seuilMin: 7,
          seuilMax: 9,
          label: "7-9 — Sape l’essence vitale",
          effet:
            "La ou le Paria qui vient d’AGIR subit l’épuisement.",
        },
        {
          seuilMin: 10,
          seuilMax: 12,
          label: "10-12 — Assaut et jets d’objets",
          effet:
            "La ou le Paria qui vient d’AGIR subit 1 BLESSURE.",
        },
      ],
      declencheurs: [
        {
          caseNumero: 3,
          titre: "Assaut direct",
          effet:
            "Le Martyr gardien se jette sur un ou une Paria et lui inflige 1 BLESSURE.",
          declenche: false,
        },
        {
          caseNumero: 6,
          titre: "Effet du Dé d’Obscurité au choix",
          effet:
            "Active 1 effet du dé d’obscurité au choix.",
          declenche: false,
        },
        {
          caseNumero: 9,
          titre: "Changement de style de combat",
          effet:
            "Change de style de combat : +1 à la DIFFICULTÉ des TESTS de précision.",
          declenche: false,
        },
        {
          caseNumero: 10,
          titre: "Affranchissement du serment",
          effet:
            "Remercie les Parias de l’avoir affranchi de son serment. Chaque Paria guérit 1 de ses BLESSURES.",
          declenche: false,
        },
      ],
      reglesSpeciales:
        "<p>Un Martyr gardien est définitivement lié à son cadavre et ne peut jamais devenir immatériel.</p>",
    },
  },
  {
    name: "Enchaîné (Enchanté)",
    img: "icons/sundries/gaming/dice-runed-brown.webp",
    system: {
      categorie: "enchantes",
      estNuisible: true,
      description:
        "<p>Les Enchaînés sont des humains qui ont délibérément conclu un pacte avec un Enchanté pour obtenir un fragment de son pouvoir. Bien qu’ils paraissent humains, ils ne sont plus animés que par une avidité sans fin.</p>",
      progression: { value: 0, max: 5 },
      modificateursDifficulte: {
        force: 0,
        volonte: 1,
        influence: 1,
        raison: 1,
        precision: 0,
        subterfuge: 1,
      },
      paliersObscurite: [
        {
          seuilMin: 7,
          seuilMax: 10,
          label: "7-10 — Illusions désorientantes",
          effet:
            "Tous les Parias doivent réussir une RÉACTION de Raison (6) pour éviter la confusion.",
        },
        {
          seuilMin: 11,
          seuilMax: 12,
          label: "11-12 — Charge surnaturelle",
          effet:
            "Se jette sur toi avec une vitesse et une force surnaturelles et t’inflige 1 BLESSURE. Son corps, qui n'est manifestement pas conçu pour encaisser un tel impact, se fissure et se distend.",
        },
      ],
      declencheurs: [
        {
          caseNumero: 5,
          titre: "Possession et offre de pacte",
          effet:
            "Est brièvement possédé par l’Enchanté qui l’a corrompu. S’exprimant par sa voix, ce dernier offre un pacte aux Parias : ils sauront toujours où il se trouve, mais, en retour, lui-même verra et entendra par leurs sens. Les personnes qui acceptent savent effectivement où se trouve l’Enchanté, mais sont soumises aux règles spéciales pacte contraignant et perception à distance.",
          declenche: false,
        },
      ],
      reglesSpeciales:
        "<p><strong>Pacte contraignant :</strong> Enfreindre les termes d’un pacte passé avec un Enchanté lui permet de vous infliger 1 BLESSURE ou un ÉTAT de son choix par jour, où que vous soyez.</p><p><strong>Perception à distance :</strong> Un Enchanté peut voir et entendre par les sens de n'importe quelle personne avec laquelle il a passé un pacte. Bloquer ce pouvoir pendant une SCÈNE nécessite un TEST de Volonté difficile (6).</p>",
    },
  },
  {
    name: "Ravisseur (Enchanté)",
    img: "icons/sundries/gaming/dice-runed-brown.webp",
    system: {
      categorie: "enchantes",
      estNuisible: true,
      description:
        "<p>Les Ravisseurs volent des nouveau-nés au berceau et les remplacent par des Simulacres, identiques en apparence, mais hostiles et insupportables. Plus tard, ils reviennent auprès des parents désespérés par leur enfant qui paraît avoir cessé de les aimer et affirment que le bébé est sous l'emprise d'une malédiction. Ils offrent de lui rendre sa personnalité originelle à condition que les parents acceptent d’obéir à leurs demandes à l'avenir.</p>",
      progression: { value: 0, max: 9 },
      modificateursDifficulte: {
        force: 0,
        volonte: 2,
        influence: 0,
        raison: 2,
        precision: 0,
        subterfuge: 2,
      },
      paliersObscurite: [
        {
          seuilMin: 6,
          seuilMax: 8,
          label: "6-8 — Complication choisie par l’Obscurité",
          effet:
            "Déclenche une COMPLICATION choisie par l’Obscurité.",
        },
        {
          seuilMin: 9,
          seuilMax: 12,
          label: "9-12 — Illusions désorientantes",
          effet:
            "Conjure des illusions qui désorientent les sens. Tous les Parias doivent réussir une RÉACTION de Raison (6) pour éviter la confusion.",
        },
      ],
      declencheurs: [],
      reglesSpeciales:
        "<p><strong>Démasquer un Ravisseur :</strong> Toucher le Simulacre d’un Ravisseur avec du fer froid en révèle immédiatement la véritable forme, celle d’une grosse créature d'apparence semblable à un fœtus et aux traits hideux, mais inoffensive.</p><p><strong>Résoudre ce défi :</strong> Les RÉUSSITES requises pour venir à bout de ce DÉFI ne se limitent pas à la confrontation directe. Utilisez les premières RÉUSSITES pour calmer et raisonner les parents, les suivantes pour raconter une enquête ou un plan visant à localiser le Ravisseur et l'enfant, les dernières pour la confrontation finale.</p>",
    },
  },
  {
    name: "Murmure (Enchanté)",
    img: "icons/sundries/gaming/dice-runed-brown.webp",
    system: {
      categorie: "enchantes",
      estNuisible: true,
      description:
        "<p>Les Murmures sont des Enchantés au pouvoir immense, passés maîtres dans l'art d'exploiter l'avarice humaine et de réduire leurs victimes en esclavage. Ils s'accompagnent souvent d'une horde de serviteurs dévoués, prêts à tout pour les protéger.</p>",
      progression: { value: 0, max: 11 },
      modificateursDifficulte: {
        force: 0,
        volonte: 2,
        influence: 2,
        raison: 2,
        precision: 1,
        subterfuge: 2,
      },
      paliersObscurite: [
        {
          seuilMin: 5,
          seuilMax: 7,
          label: "5-7 — Illusions désorientantes",
          effet:
            "Conjure des illusions qui désorientent vos perceptions. Tous les Parias doivent réussir une RÉACTION de Raison (6) pour éviter la confusion.",
        },
        {
          seuilMin: 8,
          seuilMax: 11,
          label: "8-11 — Souffrance des serviteurs",
          effet:
            "Te montre la souffrance de celles et ceux qui le servent. La ou le Paria qui vient d’AGIR coche la honte ou la colère (selon son choix).",
        },
        {
          seuilMin: 12,
          seuilMax: 12,
          label: "12 — Vol d’un secret",
          effet:
            "Vole dans tes pensées un secret que tu cherchais à cacher à tout prix. La ou le Paria qui vient d’AGIR révèle ce secret à l’Obscurité.",
        },
      ],
      declencheurs: [
        {
          caseNumero: 2,
          titre: "Riposte ou déchaînement",
          effet:
            "Riposte ou se déchaîne contre un ou une Paria, lui infligeant 1 BLESSURE.",
          declenche: false,
        },
        {
          caseNumero: 5,
          titre: "Ordre d’attaque aux serviteurs",
          effet:
            "Ordonne à ses serviteurs d’attaquer. Tous les Parias doivent réussir une RÉACTION de Force (5) pour éviter de subir 1 BLESSURE.",
          declenche: false,
        },
        {
          caseNumero: 9,
          titre: "Apparence d’un fidèle",
          effet:
            "Prend l'apparence de l’un ou l’une de ses fidèles. Dorénavant, si un ou une Paria le frappe et obtient un résultat impair, il touche la mauvaise cible. En cas de résultat pair, l'effet prend fin.",
          declenche: false,
        },
        {
          caseNumero: 11,
          titre: "Offre d’un secret et pacte",
          effet:
            "Offre de révéler un secret relatif à la véritable nature de l’Obscurité, mais exige en échange de le laisser partir et d'accepter les effets des règles spéciales pacte contraignant et perception à distance.",
          declenche: false,
        },
      ],
      reglesSpeciales: "",
    },
  },
  {
    name: "Inachevé (Féral)",
    img: "icons/creatures/mammals/wolf-howl-moon-purple.webp",
    system: {
      categorie: "ferals",
      estNuisible: true,
      description:
        "<p>Ces êtres pathétiques sont piégés à mi-chemin entre leur forme humaine et leur forme bestiale. Leurs muscles et leurs tendons sont déchirés, leurs os décalés, leurs dents semblables à celles d'une bête. Fous de douleur et affamés, ils se jettent sans réfléchir sur toute personne à portée.</p>",
      progression: { value: 0, max: 6 },
      modificateursDifficulte: {
        force: 2,
        volonte: 0,
        influence: 0,
        raison: 0,
        precision: 1,
        subterfuge: 0,
      },
      paliersObscurite: [
        {
          seuilMin: 8,
          seuilMax: 11,
          label: "8-11 — Tourbillon de griffes et de crocs",
          effet:
            "Se jette sur toi dans un tourbillon de griffes et de crocs. La ou le Paria qui vient d’AGIR subit l’épuisement et 1 BLESSURE.",
        },
        {
          seuilMin: 12,
          seuilMax: 12,
          label: "12 — Morsure qui ne lâche pas",
          effet:
            "Te mord et ne te lâche pas. La ou le Paria qui vient d’AGIR subit 1 BLESSURE et doit réussir une RÉACTION de Force (5) pour se dégager, sous peine de devoir RÉAGIR de nouveau au début de son prochain TOUR pour éviter 1 BLESSURE supplémentaire.",
        },
      ],
      declencheurs: [
        {
          caseNumero: 6,
          titre: "Déchire sa propre chair",
          effet:
            "Fou de douleur, déchire sa propre chair et se tranche la carotide. Tous les Parias doivent réussir une RÉACTION de Volonté (6) pour éviter de subir l'angoisse ou la peur (selon leur choix).",
          declenche: false,
        },
      ],
      reglesSpeciales: "",
    },
  },
  {
    name: "Prédateur (Féral)",
    img: "icons/creatures/mammals/wolf-howl-moon-purple.webp",
    system: {
      categorie: "ferals",
      estNuisible: true,
      description:
        "<p>Les Prédateurs sont des Férals sous forme complète. D'ordinaire humains, ils se transforment sous la lumière de la pleine lune en monstres terrifiants et affamés de chair humaine. Dotés d’une force quasiment invincible, ils sont animés par une faim insatiable.</p>",
      progression: { value: 0, max: 8 },
      modificateursDifficulte: {
        force: 2,
        volonte: 1,
        influence: 0,
        raison: 0,
        precision: 2,
        subterfuge: 0,
      },
      paliersObscurite: [
        {
          seuilMin: 6,
          seuilMax: 7,
          label: "6-7 — Contre chacun de tes coups",
          effet:
            "Contre chacun de tes coups sans te laisser souffler. La ou le Paria qui vient d’AGIR subit l'épuisement.",
        },
        {
          seuilMin: 8,
          seuilMax: 11,
          label: "8-11 — Assaut griffes et crocs",
          effet:
            "Se jette sur toi, tous crocs et griffes dehors. La ou le Paria qui vient d’AGIR subit la peur et 1 BLESSURE.",
        },
        {
          seuilMin: 12,
          seuilMax: 12,
          label: "12 — Morsure tenace",
          effet:
            "Te mord et ne te lâche pas. La ou le Paria qui vient d’AGIR subit 1 BLESSURE et doit réussir une RÉACTION de Force (5) pour se dégager, sous peine de devoir RÉAGIR de nouveau au début de son prochain TOUR pour éviter 1 BLESSURE supplémentaire.",
        },
      ],
      declencheurs: [
        {
          caseNumero: 3,
          titre: "Grondement et hurlement",
          effet:
            "Émet un bruit à mi-chemin entre le grondement et le hurlement. Tous les Parias doivent réussir une RÉACTION de Volonté (5) pour éviter de subir la peur.",
          declenche: false,
        },
        {
          caseNumero: 6,
          titre: "Projection brutale",
          effet:
            "Saisit un ou une Paria qu’il soulève et jette contre un ou une autre avec une force brutale. Les deux personnages subissent 1 BLESSURE.",
          declenche: false,
        },
      ],
      reglesSpeciales:
        "<p><strong>Forme humaine.</strong> Lorsqu'il n’est pas métamorphosé, le Féral ne se distingue nullement d’un être humain ordinaire. On peut alors l’emprisonner, voire le tuer avec 1 RÉUSSITE. Il ne conserve aucun souvenir de sa transformation, mais peut avoir quelques doutes en fonction de l’état dans lequel il se retrouve après.</p>",
    },
  },
  {
    name: "Amalgame (Féral)",
    img: "icons/creatures/mammals/wolf-howl-moon-purple.webp",
    system: {
      categorie: "ferals",
      estNuisible: true,
      description:
        "<p>Certains Férals se sont transformés si souvent qu'ils ont perdu toute trace d'humanité. Un Amalgame est une masse de chair, de crocs, d'os et de griffes. On distingue à peine son anatomie, uniquement mue par des pulsions féroces.</p>",
      progression: { value: 0, max: 11 },
      modificateursDifficulte: {
        force: 3,
        volonte: 1,
        influence: 1,
        raison: 0,
        precision: 2,
        subterfuge: 1,
      },
      paliersObscurite: [
        {
          seuilMin: 6,
          seuilMax: 7,
          label: "6-7 — Écrase à coups de griffes et de crocs",
          effet:
            "T’écrase à coups de griffes et de crocs. La ou le Paria qui vient d’AGIR subit l'épuisement.",
        },
        {
          seuilMin: 8,
          seuilMax: 11,
          label: "8-11 — Charge avec excroissances pointues ou tranchantes",
          effet:
            "Roule vers toi en tendant des membres aux excroissances pointues ou tranchantes. La ou le Paria qui vient d’AGIR subit la peur et 1 BLESSURE.",
        },
        {
          seuilMin: 12,
          seuilMax: 12,
          label: "12 — Saisit et broie",
          effet:
            "Te saisit et te broie. La ou le Paria qui vient d’AGIR subit 1 BLESSURE et doit réussir une RÉACTION de Force (5) pour se libérer, sous peine de devoir RÉAGIR de nouveau au début de son prochain TOUR pour éviter 1 BLESSURE supplémentaire.",
        },
      ],
      declencheurs: [
        {
          caseNumero: 1,
          titre: "Rampe avec d’horribles spasmes",
          effet:
            "Rampe vers vous, agité d’horribles spasmes. Tous les Parias doivent réussir une RÉACTION de Volonté (6) pour éviter la peur.",
          declenche: false,
        },
        {
          caseNumero: 5,
          titre: "Œil humain qui pleure de terreur",
          effet:
            "Braque sur toi l’un de ses nombreux yeux. C'est un œil humain qui pleure de terreur. La ou le Paria qui vient d’AGIR subit l'angoisse et la confusion.",
          declenche: false,
        },
        {
          caseNumero: 9,
          titre: "Se divise en deux masses distinctes",
          effet:
            "Se divise en deux masses distinctes. Le MODIFICATEUR à la DIFFICULTÉ des TESTS de Subterfuge passe à +2.",
          declenche: false,
        },
      ],
      reglesSpeciales: "",
    },
  },
  {
    name: "Incube (Ombre)",
    img: "icons/magic/unholy/silhouette-evil-horned-giant.webp",
    system: {
      categorie: "ombres",
      estNuisible: true,
      description:
        "<p>Les Incubes sont d’insidieuses et répugnantes créatures qui viennent ramper la nuit sur la poitrine des humains endormis pour provoquer d’horribles visions et alimenter leur terreur. Bien qu’il soit rare qu’un Incube tue ses victimes, sa présence les pousse parfois au bord de la folie.</p>",
      progression: { value: 0, max: 5 },
      modificateursDifficulte: {
        force: 0,
        volonte: 1,
        influence: 0,
        raison: 0,
        precision: 1,
        subterfuge: 1,
      },
      paliersObscurite: [
        {
          seuilMin: 8,
          seuilMax: 10,
          label: "8-10 — Contact glacial",
          effet:
            "Te saute dessus et son contact te glace jusqu’aux os. La ou le Paria qui vient d’agir subit 1 BLESSURE.",
        },
        {
          seuilMin: 11,
          seuilMax: 12,
          label: "11-12 — Cauchemars et hallucinations",
          effet:
            "S’accroche à toi, déchaînant cauchemars et hallucinations. La ou le Paria qui vient d’agir subit la peur et doit réussir une RÉACTION de Volonté (6) pour éviter de subir l’angoisse.",
        },
      ],
      declencheurs: [
        {
          caseNumero: 2,
          titre: "Réveil dans la panique",
          effet:
            "Réveille la personne qu’il hante, qui se met à gesticuler de panique. Les TESTS effectués contre cette personne sont faciles (4), mais elle tente d’attaquer quiconque s’approche d’elle.",
          declenche: false,
        },
      ],
      reglesSpeciales: "",
    },
  },
  {
    name: "Marionnettiste (Ombre)",
    img: "icons/magic/unholy/silhouette-evil-horned-giant.webp",
    system: {
      categorie: "ombres",
      estNuisible: true,
      description:
        "<p>Né du traumatisme infligé à une âme innocente, le Marionnettiste naît dans l'ombre de sa victime et prend le contrôle de son corps, comme s'il s'agissait d’un pantin inanimé. Il force l'hôte à revivre les maltraitances subies, attirant de nouveaux bourreaux qui ignorent qu'il s'agit d'un piège. Une fois que l'appât a joué son rôle, l'Ombre se révèle et dévore les bourreaux. Bien qu'on puisse y voir une forme de vengeance perverse, les Marionnettistes ne libèrent jamais leurs marionnettes. Ils les rongent peu à peu, sapant leurs forces chaque jour jusqu'à ce qu'elles meurent d'épuisement.</p>",
      progression: { value: 0, max: 7 },
      modificateursDifficulte: {
        force: 0,
        volonte: 2,
        influence: 0,
        raison: 1,
        precision: 0,
        subterfuge: 1,
      },
      paliersObscurite: [
        {
          seuilMin: 7,
          seuilMax: 9,
          label: "7-9 — Implore la pitié avec la voix de sa marionnette",
          effet:
            "Parle avec la voix de sa marionnette en implorant la pitié. Tous les Parias doivent réussir une RÉACTION de Volonté (6) pour éviter de subir l’angoisse, la confusion ou la honte (selon leur choix).",
        },
        {
          seuilMin: 10,
          seuilMax: 12,
          label: "10-12 — Pluie de filaments et griffes d’ombre",
          effet:
            "Libère une pluie de filaments et de griffes d’ombre. Tous les Parias doivent réussir une RÉACTION de Précision (6) pour éviter de subir 1 BLESSURE.",
        },
      ],
      declencheurs: [
        {
          caseNumero: 3,
          titre: "Froid surnaturel",
          effet:
            "Suscite un froid surnaturel. Tous les Parias doivent réussir une RÉACTION de Volonté (6) pour éviter l’épuisement.",
          declenche: false,
        },
        {
          caseNumero: 6,
          titre: "Objet tranchant à la gorge",
          effet:
            "Force sa marionnette à porter un objet tranchant à sa gorge.",
          declenche: false,
        },
      ],
      reglesSpeciales:
        "<p><strong>Le chemin ardu.</strong> 1 RÉUSSITE suffit pour tuer la marionnette et instantanément détruire le Marionnettiste. Venir à bout du DÉFI sans tuer la marionnette élimine le Marionnettiste et affranchit la victime de son emprise.</p>",
    },
  },
  {
    name: "Marionnettiste (Ombre)",
    img: "icons/magic/unholy/silhouette-evil-horned-giant.webp",
    system: {
      categorie: "ombres",
      estNuisible: true,
      description:
        "<p>Né du traumatisme infligé à une âme innocente, le Marionnettiste naît dans l'ombre de sa victime et prend le contrôle de son corps, comme s'il s'agissait d’un pantin inanimé. Il force l'hôte à revivre les maltraitances subies, attirant de nouveaux bourreaux qui ignorent qu'il s'agit d'un piège. Une fois que l'appât a joué son rôle, l'Ombre se révèle et dévore les bourreaux. Bien qu'on puisse y voir une forme de vengeance perverse, les Marionnettistes ne libèrent jamais leurs marionnettes. Ils les rongent peu à peu, sapant leurs forces chaque jour jusqu'à ce qu'elles meurent d'épuisement.</p>",
      progression: { value: 0, max: 7 },
      modificateursDifficulte: {
        force: 0,
        volonte: 2,
        influence: 0,
        raison: 1,
        precision: 0,
        subterfuge: 1,
      },
      paliersObscurite: [
        {
          seuilMin: 7,
          seuilMax: 9,
          label: "7-9 — Implore la pitié avec la voix de sa marionnette",
          effet:
            "Parle avec la voix de sa marionnette en implorant la pitié. Tous les Parias doivent réussir une RÉACTION de Volonté (6) pour éviter de subir l’angoisse, la confusion ou la honte (selon leur choix).",
        },
        {
          seuilMin: 10,
          seuilMax: 12,
          label: "10-12 — Pluie de filaments et griffes d’ombre",
          effet:
            "Libère une pluie de filaments et de griffes d’ombre. Tous les Parias doivent réussir une RÉACTION de Précision (6) pour éviter de subir 1 BLESSURE.",
        },
      ],
      declencheurs: [
        {
          caseNumero: 3,
          titre: "Froid surnaturel",
          effet:
            "Suscite un froid surnaturel. Tous les Parias doivent réussir une RÉACTION de Volonté (6) pour éviter l’épuisement.",
          declenche: false,
        },
        {
          caseNumero: 6,
          titre: "Objet tranchant à la gorge",
          effet:
            "Force sa marionnette à porter un objet tranchant à sa gorge.",
          declenche: false,
        },
      ],
      reglesSpeciales:
        "<p><strong>Le chemin ardu.</strong> 1 RÉUSSITE suffit pour tuer la marionnette et instantanément détruire le Marionnettiste. Venir à bout du DÉFI sans tuer la marionnette élimine le Marionnettiste et affranchit la victime de son emprise.</p>",
    },
  },
  {
    name: "Troll (Sylvan)",
    img: "icons/magic/nature/root-vine-entangled-hands.webp",
    system: {
      categorie: "sylvans",
      estNuisible: true,
      description:
        "<p>Les Trolls rôdent près des lieux de passage, comme les carrefours isolés ou les vieux ponts, près desquels ils guettent leurs proies. Doués d’une force effroyable et d’un intellect cruel, ils tendent des embuscades aux voyageurs, les dévorent et accumulent leurs biens comme de sinistres trophées.</p>",
      progression: { value: 0, max: 5 },
      modificateursDifficulte: {
        force: 1,
        volonte: 0,
        influence: 0,
        raison: 1,
        precision: 0,
        subterfuge: 1,
      },
      paliersObscurite: [
        {
          seuilMin: 6,
          seuilMax: 9,
          label: "6-9 — Jet de rocher ou de tronc",
          effet:
            "Vous jette un rocher [ou un tronc]. Tous les Parias doivent réussir une RÉACTION de Précision ou de Force (5) pour éviter de subir 1 BLESSURE.",
        },
        {
          seuilMin: 10,
          seuilMax: 12,
          label: "10-12 — Racines immobilisantes",
          effet:
            "Invoque des racines qui tentent de t’immobiliser les jambes. La ou le Paria qui vient d’AGIR subit 1 BLESSURE et doit RÉAGIR avec Précision (5), sous peine de ne pas pouvoir se déplacer au TOUR suivant.",
        },
      ],
      declencheurs: [
        {
          caseNumero: 1,
          titre: "Énigme dans une langue ancienne",
          effet:
            "Énonce une énigme étrange dans une langue ancienne. Tous les Parias doivent réussir une RÉACTION de Raison ou de Subterfuge (5) pour éviter la confusion.",
          declenche: false,
        },
        {
          caseNumero: 4,
          titre: "Violente rage",
          effet:
            "Entre dans une violente rage. Le MODIFICATEUR de la DIFFICULTÉ des TESTS de Force passe à +2.",
          declenche: false,
        },
      ],
      reglesSpeciales: "",
    },
  },
  {
    name: "Maresque (Sylvan)",
    img: "icons/magic/nature/root-vine-entangled-hands.webp",
    system: {
      categorie: "sylvans",
      estNuisible: true,
      description:
        "<p>Nés de la fusion de cadavres et de racines emmêlées, engendrés par la décomposition et la haine de la terre, les Maresques traînent en permanence leur carcasse difforme parmi les arbres, à la recherche de chair fraîche.</p>",
      progression: { value: 0, max: 8 },
      modificateursDifficulte: {
        force: 2,
        volonte: 1,
        influence: 0,
        raison: 1,
        precision: 1,
        subterfuge: 1,
      },
      paliersObscurite: [
        {
          seuilMin: 6,
          seuilMax: 9,
          label: "6-9 — Rampe avec des spasmes ignobles",
          effet:
            "Rampe vers toi dans une succession de spasmes ignobles. La ou le Paria qui vient d’AGIR subit la peur.",
        },
        {
          seuilMin: 10,
          seuilMax: 11,
          label: "10-11 — Racines immobilisantes",
          effet:
            "Invoque des racines qui tentent de t’immobiliser les jambes. La ou le Paria qui vient d’AGIR subit 1 BLESSURE et doit réussir une RÉACTION de Précision (5), sous peine de ne pas pouvoir se déplacer au TOUR suivant.",
        },
        {
          seuilMin: 12,
          seuilMax: 12,
          label: "12 — Se répand en une masse informe",
          effet:
            "Se répand en une masse informe et t’enveloppe. La ou le Paria qui vient d’AGIR subit 1 BLESSURE et doit réussir une RÉACTION de Force (5), sous peine de devoir RÉAGIR de nouveau au début de son prochain TOUR pour éviter 1 BLESSURE supplémentaire.",
        },
      ],
      declencheurs: [
        {
          caseNumero: 3,
          titre: "Nuage de spores toxiques",
          effet:
            "Libère un nuage de spores toxiques. Tous les Parias subissent l’épuisement.",
          declenche: false,
        },
        {
          caseNumero: 6,
          titre: "Se divise en deux masses distinctes",
          effet:
            "Se divise en deux masses distinctes. Le MODIFICATEUR de la DIFFICULTÉ des TESTS de Précision et de Subterfuge passe à +2.",
          declenche: false,
        },
      ],
      reglesSpeciales: "",
    },
  },
  {
    name: "Maresque (Sylvan)",
    img: "icons/magic/nature/root-vine-entangled-hands.webp",
    system: {
      categorie: "sylvans",
      estNuisible: true,
      description:
        "<p>Nés de la fusion de cadavres et de racines emmêlées, engendrés par la décomposition et la haine de la terre, les Maresques traînent en permanence leur carcasse difforme parmi les arbres, à la recherche de chair fraîche.</p>",
      progression: { value: 0, max: 8 },
      modificateursDifficulte: {
        force: 2,
        volonte: 1,
        influence: 0,
        raison: 1,
        precision: 1,
        subterfuge: 1,
      },
      paliersObscurite: [
        {
          seuilMin: 6,
          seuilMax: 9,
          label: "6-9 — Rampe avec des spasmes ignobles",
          effet:
            "Rampe vers toi dans une succession de spasmes ignobles. La ou le Paria qui vient d’AGIR subit la peur.",
        },
        {
          seuilMin: 10,
          seuilMax: 11,
          label: "10-11 — Racines immobilisantes",
          effet:
            "Invoque des racines qui tentent de t’immobiliser les jambes. La ou le Paria qui vient d’AGIR subit 1 BLESSURE et doit réussir une RÉACTION de Précision (5), sous peine de ne pas pouvoir se déplacer au TOUR suivant.",
        },
        {
          seuilMin: 12,
          seuilMax: 12,
          label: "12 — Se répand en une masse informe",
          effet:
            "Se répand en une masse informe et t’enveloppe. La ou le Paria qui vient d’AGIR subit 1 BLESSURE et doit réussir une RÉACTION de Force (5), sous peine de devoir RÉAGIR de nouveau au début de son prochain TOUR pour éviter 1 BLESSURE supplémentaire.",
        },
      ],
      declencheurs: [
        {
          caseNumero: 3,
          titre: "Nuage de spores toxiques",
          effet:
            "Libère un nuage de spores toxiques. Tous les Parias subissent l’épuisement.",
          declenche: false,
        },
        {
          caseNumero: 6,
          titre: "Se divise en deux masses distinctes",
          effet:
            "Se divise en deux masses distinctes. Le MODIFICATEUR de la DIFFICULTÉ des TESTS de Précision et de Subterfuge passe à +2.",
          declenche: false,
        },
      ],
      reglesSpeciales: "",
    },
  },
  {
    name: "Sang-neuf (Vampire)",
    img: "icons/magic/death/blood-drop-hand-red.webp",
    system: {
      categorie: "vampires",
      estNuisible: true,
      description:
        "<p>Ces Vampires récemment transformés se raccrochent encore à leur identité passée. Ce sont des créatures vicieuses qui deviennent agressives et dangereuses une fois acculées.</p>",
      progression: { value: 0, max: 6 },
      modificateursDifficulte: {
        force: 1,
        volonte: 1,
        influence: 0,
        raison: 0,
        precision: 1,
        subterfuge: 0,
      },
      paliersObscurite: [
        {
          seuilMin: 8,
          seuilMax: 11,
          label: "8-11 — Nuée de chauves-souris",
          effet:
            "Se transforme en nuée de chauves-souris. Tous les Parias doivent réussir une RÉACTION de Volonté (6) pour éviter la confusion.",
        },
        {
          seuilMin: 12,
          seuilMax: 12,
          label: "12 — Morsure et ponction d’énergie vitale",
          effet:
            "Te mord et suce ton sang pour se nourrir de ton énergie vitale. La ou le Paria qui vient d’AGIR subit l’épuisement et 1 BLESSURE.",
        },
      ],
      declencheurs: [
        {
          caseNumero: 5,
          titre: "Tentative de fuite",
          effet:
            "Tente de s’enfuir. Si les Parias n’obtiennent pas la 6e RÉUSSITE d’ici la fin du prochain TOUR, il s’échappe.",
          declenche: false,
        },
      ],
      reglesSpeciales: "",
    },
  },
  {
    name: "Sang-noble (Vampire)",
    img: "icons/magic/death/blood-drop-hand-red.webp",
    system: {
      categorie: "vampires",
      estNuisible: true,
      description:
        "<p>Les Sang-nobles sont des Vampires depuis des décennies. Raffinés et puissants, ils connaissent parfaitement leurs pouvoirs et leurs instincts. Calculateurs, jamais impulsifs, ce sont des adversaires mortels sur le plan mental aussi bien que physique.</p>",
      progression: { value: 0, max: 9 },
      modificateursDifficulte: {
        force: 0,
        volonte: 1,
        influence: 1,
        raison: 1,
        precision: 1,
        subterfuge: 2,
      },
      paliersObscurite: [
        {
          seuilMin: 6,
          seuilMax: 7,
          label: "6-7 — Nuée de chauves-souris",
          effet:
            "Se transforme en nuée de chauves-souris. Tous les Parias doivent réussir une RÉACTION de Volonté (6) pour éviter la confusion.",
        },
        {
          seuilMin: 8,
          seuilMax: 11,
          label: "8-11 — Morsure et ponction d’énergie vitale",
          effet:
            "Te mord et suce ton sang pour se nourrir de ton énergie vitale. La ou le Paria qui vient d’AGIR subit l'épuisement et 1 BLESSURE.",
        },
        {
          seuilMin: 12,
          seuilMax: 12,
          label: "12 — Dispersion en brume intangible",
          effet:
            "Se disperse sous forme de brume et devient intangible. Jusqu'à la fin du prochain TOUR, aucune interaction physique n’est possible, ni de sa part ni de celle des Parias.",
        },
      ],
      declencheurs: [
        {
          caseNumero: 3,
          titre: "Riposte fulgurante",
          effet:
            "Riposte en se jetant sur un ou une Paria, à qui il inflige 1 BLESSURE.",
          declenche: false,
        },
        {
          caseNumero: 6,
          titre: "Effet du Dé d’Obscurité au choix",
          effet:
            "Active 1 effet du dé d’Obscurité au choix.",
          declenche: false,
        },
        {
          caseNumero: 8,
          titre: "Tentative de fuite",
          effet:
            "Tente de s’enfuir. Si les Parias n’obtiennent pas la 9e RÉUSSITE d’ici la fin du prochain TOUR, il s'échappe.",
          declenche: false,
        },
      ],
      reglesSpeciales: "",
    },
  },
  {
    name: "Sang-vieux (Vampire)",
    img: "icons/magic/death/blood-drop-hand-red.webp",
    system: {
      categorie: "vampires",
      estNuisible: true,
      description:
        "<p>Les Sang-vieux représentent l’incarnation ultime du pouvoir vampirique. Ils ont assisté à l'avènement et à la chute d’empires tout entiers : pour eux, une vie humaine passe en un clin d'œil. Leur peau est de marbre, leur cœur n'est que pierre et leur non-vie se nourrit de sang.</p>",
      progression: { value: 0, max: 12 },
      modificateursDifficulte: {
        force: 1,
        volonte: 1,
        influence: 2,
        raison: 1,
        precision: 2,
        subterfuge: 2,
      },
      paliersObscurite: [
        {
          seuilMin: 4,
          seuilMax: 5,
          label: "4-5 — Nuée de chauves-souris",
          effet:
            "Se transforme en nuée de chauves-souris. Tous les Parias doivent réussir une RÉACTION de Volonté (6) pour éviter la confusion.",
        },
        {
          seuilMin: 6,
          seuilMax: 7,
          label: "6-7 — Morsure et ponction d’énergie vitale",
          effet:
            "Mord la ou le Paria qui vient d’AGIR et suce son sang pour se nourrir d'énergie vitale. Cette Paria subit l'épuisement et 1 BLESSURE.",
        },
        {
          seuilMin: 8,
          seuilMax: 11,
          label: "8-11 — Dispersion en brume intangible",
          effet:
            "Se disperse sous forme de brume et devient intangible. Jusqu’à la fin du prochain TOUR, aucune interaction physique n’est possible, ni de sa part ni de celle des Parias.",
        },
        {
          seuilMin: 12,
          seuilMax: 12,
          label: "12 — Intrusion mentale et Pulsion",
          effet:
            "S’introduit dans l'esprit d’un ou une Paria et tente sa PULSION.",
        },
      ],
      declencheurs: [
        {
          caseNumero: 2,
          titre: "Riposte fulgurante",
          effet:
            "Riposte en se jetant sur un ou une Paria, à qui il inflige 1 BLESSURE.",
          declenche: false,
        },
        {
          caseNumero: 5,
          titre: "Effet du Dé d’Obscurité au choix",
          effet:
            "Active 1 effet du dé d’Obscurité au choix.",
          declenche: false,
        },
        {
          caseNumero: 9,
          titre: "Monstre aux aspects de chauve-souris",
          effet:
            "Se transforme en énorme monstre aux aspects de chauve-souris. Le MODIFICATEUR de la DIFFICULTÉ de tous les TESTS de Force et de Volonté passe à +2.",
          declenche: false,
        },
        {
          caseNumero: 11,
          titre: "Rire extatique",
          effet:
            "Éclate d’un rire extatique, ravi d’être confronté à un défi à sa hauteur. Tous les Parias subissent la peur.",
          declenche: false,
        },
      ],
      reglesSpeciales: "",
    },
  },
  {
    name: "Bal à la Cour (Défi)",
    img: "icons/commodities/treasure/crown-gold-jeweled.webp",
    system: {
      categorie: "autre",
      estNuisible: false,
      description:
        "<p>Un bal peut représenter un défi intimidant. Comme dans un duel, chaque détail, chaque geste a son importance. Comme sur un champ de bataille, chaque décision est susceptible de renverser des alliances ou le cours de la politique.</p>",
      progression: { value: 0, max: 5 },
      modificateursDifficulte: {
        force: 0,
        volonte: 0,
        influence: 1,
        raison: 1,
        precision: 0,
        subterfuge: 1,
      },
      paliersObscurite: [],
      declencheurs: [
        {
          caseNumero: 3,
          titre: "Activités frivoles",
          effet:
            "Les Parias se laissent entraîner dans des activités frivoles, comme une succession de valses ou une conversation tout à fait futile. Tous les Parias doivent réussir une RÉACTION de Volonté, de Raison ou d’Influence (5) pour éviter la confusion.",
          declenche: false,
        },
        {
          caseNumero: 5,
          titre: "Alliance à double tranchant",
          effet:
            "Les Parias parviennent à leurs fins, mais au prix d’une alliance avec un des participants au bal, qui exigera quelque chose en retour.",
          declenche: false,
        },
      ],
      reglesSpeciales:
        "<p><strong>Complications suggérées (Pendant le bal...) :</strong></p><ul><li><em>Tu as l’impression que l’on juge tes moindres gestes.</em> → <strong>Angoisse</strong></li><li><em>La soirée s’éternise et sape ta volonté.</em> → <strong>Épuisement</strong></li><li><em>On t’humilie devant des personnages importants.</em> → <strong>Honte</strong></li><li><em>Tu crains qu'on ne découvre tes véritables intentions.</em> → <strong>Peur</strong></li><li><em>Tu ne parviens pas à déceler les vrais mobiles de quiconque.</em> → <strong>Confusion</strong></li><li><em>On te regarde de haut, avec mépris.</em> → <strong>Colère</strong></li><li><em>Tu subis un incident qui te blesse.</em> → <strong>Blessure</strong></li></ul>",
    },
  },
  {
    name: "Duel (Défi)",
    img: "icons/weapons/swords/sword-guard-steel-white.webp",
    system: {
      categorie: "autre",
      estNuisible: false,
      description:
        "<p>Un duel représente la confrontation la plus personnelle qui soit. C’est un affrontement entre deux individus, dont le moindre geste est rempli de tension. Les enjeux peuvent être élevés : l’honneur, la vengeance ou même un serment.</p>",
      progression: { value: 0, max: 6 },
      modificateursDifficulte: {
        force: 1,
        volonte: 1,
        influence: 1,
        raison: 0,
        precision: 1,
        subterfuge: 1,
      },
      paliersObscurite: [],
      declencheurs: [
        {
          caseNumero: 2,
          titre: "Échange de coups rapprochés",
          effet:
            "Ton adversaire te touche pendant un échange de coups rapprochés, t’infligeant 1 BLESSURE.",
          declenche: false,
        },
        {
          caseNumero: 4,
          titre: "Passe aux choses sérieuses",
          effet:
            "Ton adversaire passe aux choses sérieuses. La DIFFICULTÉ de tous les TESTS augmente de 1.",
          declenche: false,
        },
        {
          caseNumero: 5,
          titre: "Tentative de désarmement",
          effet:
            "Ton adversaire essaie de te désarmer. Tu dois réussir une RÉACTION de Précision (5), sous peine qu’il y parvienne.",
          declenche: false,
        },
      ],
      reglesSpeciales:
        "<p><strong>Complications suggérées (Pendant le duel...) :</strong></p><ul><li><em>Ton adversaire te met la pression.</em> → <strong>Angoisse</strong></li><li><em>La fatigue te gagne.</em> → <strong>Épuisement</strong></li><li><em>Tu commets une erreur qui laisse croire à un manque d’expérience.</em> → <strong>Honte</strong></li><li><em>Ton adversaire s’avère plus habile que prévu.</em> → <strong>Peur</strong></li><li><em>Les feintes de ton adversaire te désorientent.</em> → <strong>Confusion</strong></li><li><em>Tu perds ton sang-froid devant une provocation.</em> → <strong>Colère</strong></li><li><em>Une attaque précise te touche.</em> → <strong>Blessure</strong></li></ul><p><strong>Conseil :</strong> Obscurité, mettez un terme au DÉFI dès la 2e RÉUSSITE si l’adversaire est inexpérimenté, à la 4e s’il est aguerri ou à la 6e s’il est exceptionnel.</p>",
    },
  },
  {
    name: "Enquête (Défi)",
    img: "icons/tools/navigation/compass-brass-blue.webp",
    system: {
      categorie: "autre",
      estNuisible: false,
      description:
        "<p>Préjugés, mensonges et méfiance constituent des obstacles que des gardiens du Crépuscule doivent apprendre à surmonter. Pendant une enquête, on rassemble des indices, on interroge des témoins et on essaie de démêler un sac de nœuds en espérant que la vérité en émerge.</p>",
      progression: { value: 0, max: 4 },
      modificateursDifficulte: {
        force: 0,
        volonte: 0,
        influence: 0,
        raison: 1,
        precision: 1,
        subterfuge: 1,
      },
      paliersObscurite: [],
      declencheurs: [],
      reglesSpeciales:
        "<p><strong>Complications suggérées (Pendant l’enquête...) :</strong></p><ul><li><em>Tu crains que la piste refroidisse.</em> → <strong>Angoisse</strong></li><li><em>Tu as du mal à maintenir ta concentration si longtemps.</em> → <strong>Épuisement</strong></li><li><em>Une erreur remet en question tes compétences.</em> → <strong>Honte</strong></li><li><em>Tu te rends compte de la vraie étendue du danger.</em> → <strong>Peur</strong></li><li><em>Quelque chose ne colle pas.</em> → <strong>Confusion</strong></li><li><em>Un témoin t’agace vraiment.</em> → <strong>Colère</strong></li><li><em>Tu te blesses par inadvertance.</em> → <strong>Blessure</strong></li></ul><p><strong>Complications créatives :</strong> Dans une enquête, imposer des ÉTATS ou des BLESSURES compte moins que de compliquer le récit. Une preuve importante — comme un ancien parchemin — peut être endommagée, à moins que les Parias ne se rendent compte que le temps presse.</p><p><strong>Le bon choix :</strong> Quand les Parias font ce qu’il faut (comme saupoudrer de fer froid le lieu de passage d’un Enchanté), cochez une RÉUSSITE.</p>",
    },
  },
];

/* -------------------------------------------- */
/*  Fonction utilitaire de peuplement           */
/* -------------------------------------------- */

/**
 * Peuple ou met à jour les 6 Compendiums officiels de Vileborn.
 * @param {object} [options={}]
 * @param {boolean} [options.clearExisting=false] - Vide les packs avant insertion si true.
 * @returns {Promise<object>} Résumé des documents créés par compendium.
 */
export async function buildCompendiums({ clearExisting = false } = {}) {
  if (!game.user.isGM) {
    ui.notifications.error("Seul le MJ peut exécuter buildCompendiums().");
    return null;
  }

  const packs = {
    origines: game.packs.get(PACK_IDS.origines),
    aptitudes: game.packs.get(PACK_IDS.aptitudes),
    heritages: game.packs.get(PACK_IDS.heritages),
    dons: game.packs.get(PACK_IDS.dons),
    ressources: game.packs.get(PACK_IDS.ressources),
    defis: game.packs.get(PACK_IDS.defis),
  };

  for (const [key, pack] of Object.entries(packs)) {
    if (!pack) {
      ui.notifications.error(`Compendium introuvable : ${PACK_IDS[key]}`);
      return null;
    }
  }

  // Déverrouillage temporaire des compendiums si nécessaire
  const wasLocked = {};
  for (const [key, pack] of Object.entries(packs)) {
    wasLocked[key] = pack.locked;
    if (pack.locked) await pack.configure({ locked: false });
    if (clearExisting) {
      const existingDocs = await pack.getDocuments();
      if (existingDocs.length > 0) {
        const DocCls = pack.documentClass;
        await DocCls.deleteDocuments(
          existingDocs.map((d) => d.id),
          { pack: pack.collection }
        );
      }
    }
  }

  const summary = {
    aptitudes: 0,
    origines: 0,
    dons: 0,
    heritages: 0,
    ressources: 0,
    defis: 0,
  };

  try {
    // 1. Création des Aptitudes puis des Origines liées par UUID
    for (const orig of ORIGINES_DATA) {
      const aptitudePayloads = orig.aptitudes.map((apt) => ({
        name: apt.name,
        type: "aptitude",
        img: orig.img,
        system: {
          origine: orig.name,
          condition: apt.condition,
          description: apt.description,
          coche: false,
        },
        effects: apt.effects ?? [],
      }));

      const createdAptitudes = await Item.createDocuments(aptitudePayloads, {
        pack: packs.aptitudes.collection,
      });
      summary.aptitudes += createdAptitudes.length;

      const aptitudeUuids = createdAptitudes.map((doc) => doc.uuid);

      await Item.createDocuments(
        [
          {
            name: orig.name,
            type: "origine",
            img: orig.img,
            system: {
              description: orig.description,
              approchesBonus: orig.approchesBonus,
              suggestionsPersonnalite: orig.suggestionsPersonnalite,
              suggestionsFormation: orig.suggestionsFormation,
              aptitudesDisponibles: aptitudeUuids,
            },
          },
        ],
        { pack: packs.origines.collection }
      );
      summary.origines += 1;
    }

    // 2. Création des Dons puis des Sombres Héritages liés par UUID
    for (const her of HERITAGES_DATA) {
      const donPayloads = her.dons.map((don) => ({
        name: don.name,
        type: "don",
        img: her.img,
        system: {
          heritageOrigine: her.name,
          coche: false,
          necessiteAction: Boolean(don.necessiteAction),
          description: don.description ?? "",
          effetPositif: don.effetPositif ?? "",
          effetNegatif: don.effetNegatif ?? "",
        },
        effects: don.effects ?? [],
      }));

      const createdDons = await Item.createDocuments(donPayloads, {
        pack: packs.dons.collection,
      });
      summary.dons += createdDons.length;

      const donUuids = createdDons.map((doc) => doc.uuid);

      await Item.createDocuments(
        [
          {
            name: her.name,
            type: "heritage",
            img: her.img,
            system: {
              description: her.description,
              approchesBonus: her.approchesBonus,
              suggestionsPersonnalite: her.suggestionsPersonnalite,
              suggestionsFormation: her.suggestionsFormation,
              pulsion: her.pulsion,
              donsDisponibles: donUuids,
            },
          },
        ],
        { pack: packs.heritages.collection }
      );
      summary.heritages += 1;
    }

    // 3. Peuplement des Ressources (permanentes & consommables + ActiveEffects)
    const ressourcePayloads = RESSOURCES_DATA.map((res) => ({
      name: res.name,
      type: "ressource",
      img: res.img,
      system: res.system,
      effects: res.effects ?? [],
    }));
    const createdRessources = await Item.createDocuments(ressourcePayloads, {
      pack: packs.ressources.collection,
    });
    summary.ressources = createdRessources.length;

    // 4. Peuplement des Nuisibles & Défis
    const defiPayloads = DEFIS_DATA.map((defi) => ({
      name: defi.name,
      type: "defi",
      img: defi.img,
      system: defi.system,
    }));
    const createdDefis = await Actor.createDocuments(defiPayloads, {
      pack: packs.defis.collection,
    });
    summary.defis = createdDefis.length;

    ui.notifications.info(
      `Vileborn | Compendiums peuplés : ${summary.origines} Origines, ${summary.aptitudes} Aptitudes, ` +
        `${summary.heritages} Héritages, ${summary.dons} Dons, ${summary.ressources} Ressources, ${summary.defis} Défis.`
    );
  } finally {
    // Restauration de l'état de verrouillage initial
    for (const [key, pack] of Object.entries(packs)) {
      if (wasLocked[key]) await pack.configure({ locked: true });
    }
  }

  return summary;
}