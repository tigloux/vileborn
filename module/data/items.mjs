const APPROCHES_CHOICES = [
  "force",
  "volonte",
  "influence",
  "raison",
  "precision",
  "subterfuge"
];

const FAMILLES_NUISIBLES = [
  "",
  "tous",
  "arcanes",
  "dechus",
  "enchantes",
  "ferals",
  "ombres",
  "sylvans",
  "vampires"
];

/* -------------------------------------------- */
/*  1. OrigineDataModel                         */
/* -------------------------------------------- */

export class OrigineDataModel extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const fields = foundry.data.fields;

    return {
      // Description narrative de l'origine
      description: new fields.HTMLField({
        required: false,
        blank: true,
        initial: ""
      }),

      // Les 2 approches recevant +1 cran de dé à la création (d6 -> d8 -> d10)
      approchesBonus: new fields.ArrayField(
        new fields.StringField({
          required: true,
          choices: APPROCHES_CHOICES
        }),
        { initial: [], max: 2 }
      ),

      // Listes de traits suggérés pour l'assistant de création
      suggestionsPersonnalite: new fields.ArrayField(
        new fields.StringField({ required: true, blank: false }),
        { initial: [] }
      ),
      suggestionsFormation: new fields.ArrayField(
        new fields.StringField({ required: true, blank: false }),
        { initial: [] }
      ),

      // Références UUID vers les Items de type "aptitude" associés (jusqu'à 4)
      aptitudesDisponibles: new fields.ArrayField(
        new fields.DocumentUUIDField({ type: "Item" }),
        { initial: [], max: 4 }
      )
    };
  }

  /**
   * Applique automatiquement les évolutions d'approches (+1 cran de dé) sur un Acteur Paria.
   * Progression des dés dans Vileborn : d6 (6) -> d8 (8) -> d10 (10).
   * @param {Actor} actor - L'acteur Paria recevant l'origine.
   * @returns {Promise<Actor|undefined>}
   */
  async appliquerEvolutionsApproches(actor) {
    if (!actor || actor.type !== "paria") return;

    const updates = {};
    const stepUp = { 6: 8, 8: 10, 10: 10 };

    for (const approcheKey of this.approchesBonus ?? []) {
      const currentDie = actor.system.approches?.[approcheKey]?.value ?? 6;
      const nextDie = stepUp[currentDie] ?? 8;
      updates[`system.approches.${approcheKey}.value`] = nextDie;
    }

    if (Object.keys(updates).length === 0) return;
    return actor.update(updates);
  }
}

/* -------------------------------------------- */
/*  2. HeritageDataModel                        */
/* -------------------------------------------- */

export class HeritageDataModel extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const fields = foundry.data.fields;

    return {
      // Description narrative et lien avec la famille de Nuisibles associée
      description: new fields.HTMLField({
        required: false,
        blank: true,
        initial: ""
      }),

      // Les 2 approches recevant +1 cran de dé à la création
      approchesBonus: new fields.ArrayField(
        new fields.StringField({
          required: true,
          choices: APPROCHES_CHOICES
        }),
        { initial: [], max: 2 }
      ),

      // Listes de suggestions pour la création guidée
      suggestionsPersonnalite: new fields.ArrayField(
        new fields.StringField({ required: true, blank: false }),
        { initial: [] }
      ),
      suggestionsFormation: new fields.ArrayField(
        new fields.StringField({ required: true, blank: false }),
        { initial: [] }
      ),

      // Pulsion associée à cet héritage
      pulsion: new fields.SchemaField({
        resume: new fields.StringField({ required: false, blank: true, initial: "" }),
        description: new fields.HTMLField({ required: false, blank: true, initial: "" }),
        paliers: new fields.HTMLField({ required: false, blank: true, initial: "" })
      }),

      // Références UUID vers les 9 Items de type "don" liés à cet héritage
      donsDisponibles: new fields.ArrayField(
        new fields.DocumentUUIDField({ type: "Item" }),
        { initial: [], max: 9 }
      )
    };
  }
}

/* -------------------------------------------- */
/*  3. AptitudeDataModel                        */
/* -------------------------------------------- */

export class AptitudeDataModel extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const fields = foundry.data.fields;

    return {
      // Origine parente associée (ex: "Orphelin·e", "Érudit·e")
      origine: new fields.StringField({
        required: false,
        blank: true,
        initial: ""
      }),

      // Condition d'activation ou coût éventuel
      condition: new fields.StringField({
        required: false,
        blank: true,
        initial: ""
      }),

      // Description mécanique complète
      description: new fields.HTMLField({
        required: false,
        blank: true,
        initial: ""
      }),

      // État d'utilisation / activation sur la fiche
      coche: new fields.BooleanField({
        required: true,
        initial: false
      })
    };
  }
}

/* -------------------------------------------- */
/*  4. DonDataModel                             */
/* -------------------------------------------- */

export class DonDataModel extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const fields = foundry.data.fields;

    return {
      // Identifiant ou nom du Sombre Héritage parent (ex: "chantesang", "tramesort")
      heritageOrigine: new fields.StringField({
        required: false,
        blank: true,
        initial: ""
      }),

      // État d'activation sur la fiche du Paria (coché = actif/utilisé, décoché en cédant à la Pulsion)
      coche: new fields.BooleanField({
        required: true,
        initial: false
      }),

      // Indique si l'activation consomme une Action ou un Tour
      necessiteAction: new fields.BooleanField({
        required: true,
        initial: false
      }),

      // Textes mécaniques structurés
      description: new fields.HTMLField({
        required: false,
        blank: true,
        initial: ""
      }),
      effetPositif: new fields.HTMLField({
        required: false,
        blank: true,
        initial: ""
      }),
      effetNegatif: new fields.HTMLField({
        required: false,
        blank: true,
        initial: ""
      })
    };
  }
}

/* -------------------------------------------- */
/*  5. PulsionDataModel                         */
/* -------------------------------------------- */

export class PulsionDataModel extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const fields = foundry.data.fields;

    return {
      // Sombre Héritage d'origine dont découle la Pulsion
      heritageOrigine: new fields.StringField({
        required: false,
        blank: true,
        initial: ""
      }),

      // Description et conditions d'assouvissement de la Pulsion
      description: new fields.HTMLField({
        required: false,
        blank: true,
        initial: ""
      })
    };
  }
}

/* -------------------------------------------- */
/*  6. TraitDataModel                           */
/* -------------------------------------------- */

export class TraitDataModel extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const fields = foundry.data.fields;

    return {
      // Catégorie du trait : Personnalité ou Formation
      categorie: new fields.StringField({
        required: true,
        initial: "personnalite",
        choices: ["personnalite", "formation"]
      }),

      // Indique si le trait est actuellement bloqué par un État (Honte / Peur) ou un Don
      bloque: new fields.BooleanField({
        required: true,
        initial: false
      }),

      // Précisions narratives ou domaine d'application
      description: new fields.HTMLField({
        required: false,
        blank: true,
        initial: ""
      })
    };
  }
}

/* -------------------------------------------- */
/*  7. RessourceDataModel                       */
/* -------------------------------------------- */

export class RessourceDataModel extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const fields = foundry.data.fields;

    return {
      // Catégorie de ressource : permanente ou consommable
      categorie: new fields.StringField({
        required: true,
        initial: "permanente",
        choices: ["permanente", "consommable"]
      }),

      // Quantité ou nombre de charges disponibles
      quantite: new fields.NumberField({
        required: true,
        integer: true,
        initial: 1,
        min: 0
      }),

      // Indique si la ressource est barrée / épuisée après utilisation
      consommee: new fields.BooleanField({
        required: true,
        initial: false
      }),

      // Famille de Nuisibles ciblée par cette ressource (ex: "ferals", "vampires")
      familleCible: new fields.StringField({
        required: false,
        blank: true,
        initial: "",
        choices: FAMILLES_NUISIBLES
      }),

      // Description narrative et effets mécaniques
      description: new fields.HTMLField({
        required: false,
        blank: true,
        initial: ""
      })
    };
  }

  /**
   * Consomme une unité/charge de la ressource et la marque comme consommée si quantite atteint 0.
   * @returns {Promise<Item|undefined>}
   */
  async consommer() {
    if (!this.parent || this.categorie === "permanente") return;

    const nouvelleQuantite = Math.max(0, (this.quantite ?? 1) - 1);
    return this.parent.update({
      "system.quantite": nouvelleQuantite,
      "system.consommee": nouvelleQuantite === 0
    });
  }
}