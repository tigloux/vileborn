// Documents & Modèles de Données
import { VilebornActor, VILEBORN_STATES } from "./module/documents/actor.mjs";
import { VilebornItem } from "./module/documents/item.mjs";
import { PariaDataModel } from "./module/data/actor-paria.mjs";
import { DefiDataModel } from "./module/data/actor-defi.mjs";
import {
  OrigineDataModel,
  HeritageDataModel,
  AptitudeDataModel,
  DonDataModel,
  PulsionDataModel,
  TraitDataModel,
  RessourceDataModel,
} from "./module/data/items.mjs";

// Feuilles ApplicationV2
import { PariaSheet } from "./module/sheets/paria-sheet.mjs";
import { DefiSheet } from "./module/sheets/defi-sheet.mjs";
import { VilebornItemSheet } from "./module/sheets/item-sheet.mjs";

// Moteur de Dés & Utilitaires
import {
  openRollDialog,
  evaluateVilebornRoll,
  onRenderRollCardHTML,
  onCreateRollChatMessage,
} from "./module/dice/rolls.mjs";
import {
  registerVilebornSceneControls,
  runEndOfSceneCleanup,
} from "./module/utils/scene-end.mjs";
import { buildCompendiums } from "./module/utils/compendium-builder.mjs";

/* -------------------------------------------- */
/*  Hook d'Initialisation (init)                */
/* -------------------------------------------- */

Hooks.once("init", async function () {
  console.log("Vileborn | Initialisation du système pour Foundry VTT V14");

  // Exposition de l'API publique du système
  game.vileborn = {
    applications: {
      PariaSheet,
      DefiSheet,
      VilebornItemSheet,
    },
    documents: {
      VilebornActor,
      VilebornItem,
    },
    dice: {
      openRollDialog,
      evaluateVilebornRoll,
    },
    utils: {
      runEndOfSceneCleanup,
      buildCompendiums,
    },
  };

  // 1. Enregistrement des classes de Documents personnalisées
  CONFIG.Actor.documentClass = VilebornActor;
  CONFIG.Item.documentClass = VilebornItem;

  // 2. Enregistrement des TypeDataModel (remplace template.json)
  CONFIG.Actor.dataModels = {
    paria: PariaDataModel,
    defi: DefiDataModel,
  };

  CONFIG.Item.dataModels = {
    origine: OrigineDataModel,
    heritage: HeritageDataModel,
    aptitude: AptitudeDataModel,
    don: DonDataModel,
    pulsion: PulsionDataModel,
    trait: TraitDataModel,
    ressource: RessourceDataModel,
  };

  // 3. Enregistrement des feuilles ApplicationV2 (Actors & Items)
  const { Actors, Items } = foundry.documents.collections;
  const BaseActorSheetV1 = foundry.appv1?.sheets?.ActorSheet;
  const BaseItemSheetV1 = foundry.appv1?.sheets?.ItemSheet;

  if (BaseActorSheetV1) {
    Actors.unregisterSheet("core", BaseActorSheetV1);
  }
  if (BaseItemSheetV1) {
    Items.unregisterSheet("core", BaseItemSheetV1);
  }

  Actors.registerSheet("vileborn", PariaSheet, {
    types: ["paria"],
    makeDefault: true,
    label: "VILEBORN.Sheets.Paria",
  });

  Actors.registerSheet("vileborn", DefiSheet, {
    types: ["defi"],
    makeDefault: true,
    label: "VILEBORN.Sheets.Defi",
  });

  Items.registerSheet("vileborn", VilebornItemSheet, {
    types: ["origine", "heritage", "aptitude", "don", "pulsion", "trait", "ressource"],
    makeDefault: true,
    label: "VILEBORN.Sheets.Item",
  });

  // 4. Enregistrement des États préjudiciables et du statut Hors Jeu dans CONFIG.statusEffects
  CONFIG.statusEffects = [
    ...Object.entries(VILEBORN_STATES).map(([id, def]) => ({
      id,
      name: `VILEBORN.Etats.${id}`,
      img: def.img,
    })),
    {
      id: "horsJeu",
      name: "VILEBORN.Etats.horsJeu",
      img: "icons/svg/skull.svg",
    },
  ];

  // 5. Enregistrement des Helpers Handlebars personnalisés
  registerHandlebarsHelpers();

  // 6. Préchargement sécurisé des templates Handlebars
  await preloadHandlebarsTemplates();
});

/* -------------------------------------------- */
/*  Hooks Chat & Contrôles de Scène V14         */
/* -------------------------------------------- */

Hooks.on("renderChatMessageHTML", onRenderRollCardHTML);
Hooks.on("createChatMessage", onCreateRollChatMessage);

registerVilebornSceneControls();

/* -------------------------------------------- */
/*  Helpers Handlebars & Préchargement          */
/* -------------------------------------------- */

function registerHandlebarsHelpers() {
  Handlebars.registerHelper("eq", (a, b) => a === b);
  Handlebars.registerHelper("neq", (a, b) => a !== b);
  Handlebars.registerHelper("gt", (a, b) => Number(a) > Number(b));
  Handlebars.registerHelper("gte", (a, b) => Number(a) >= Number(b));
  Handlebars.registerHelper("lt", (a, b) => Number(a) < Number(b));
  Handlebars.registerHelper("lte", (a, b) => Number(a) <= Number(b));
  Handlebars.registerHelper("add", (a, b) => Number(a) + Number(b));
  Handlebars.registerHelper("sub", (a, b) => Number(a) - Number(b));
  Handlebars.registerHelper("includes", (arr, val) => Array.isArray(arr) && arr.includes(val));

  /**
   * Boucle numérique de 1 à n (inclusive) : {{#times 4}} ... {{/times}}
   * Expose @index (0..n-1) et data.number (1..n).
   */
  Handlebars.registerHelper("times", function (n, options) {
    let accum = "";
    const data = Handlebars.createFrame(options.data);
    for (let i = 0; i < Number(n); i++) {
      data.index = i;
      data.number = i + 1;
      accum += options.fn(this, { data });
    }
    return accum;
  });
}

async function preloadHandlebarsTemplates() {
  const templates = [
    "systems/vileborn/templates/sheets/shared/sheet-tabs.hbs",
    "systems/vileborn/templates/actor/paria-header.hbs",
    "systems/vileborn/templates/actor/paria-tab-principal.hbs",
    "systems/vileborn/templates/actor/paria-tab-pouvoirs.hbs",
    "systems/vileborn/templates/actor/paria-tab-ressources.hbs",
    "systems/vileborn/templates/actor/paria-tab-recit.hbs",
    "systems/vileborn/templates/actor/defi-header.hbs",
    "systems/vileborn/templates/actor/defi-body.hbs",
    "systems/vileborn/templates/item/item-header.hbs",
    "systems/vileborn/templates/item/item-tab-description.hbs",
    "systems/vileborn/templates/item/item-tab-effects.hbs",
    "systems/vileborn/templates/item/details-generic.hbs",
    "systems/vileborn/templates/item/details-origine.hbs",
    "systems/vileborn/templates/item/details-heritage.hbs",
    "systems/vileborn/templates/item/details-aptitude.hbs",
    "systems/vileborn/templates/item/details-don.hbs",
    "systems/vileborn/templates/item/details-pulsion.hbs",
    "systems/vileborn/templates/item/details-trait.hbs",
    "systems/vileborn/templates/item/details-ressource.hbs",
    "systems/vileborn/templates/dialogs/roll-dialog.hbs",
    "systems/vileborn/templates/dialogs/wizard-origine.hbs",
    "systems/vileborn/templates/dialogs/wizard-heritage.hbs",
    "systems/vileborn/templates/chat/roll-card.hbs",
  ];

  const existingTemplates = [];
  for (const path of templates) {
    try {
      const response = await fetch(path, { method: "HEAD" });
      if (response.ok) existingTemplates.push(path);
    } catch (_err) {
      // Template pas encore créé
    }
  }

  if (existingTemplates.length > 0) {
    return foundry.applications.handlebars.loadTemplates(existingTemplates);
  }
}

