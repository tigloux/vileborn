const DICE_CHOICES = [6, 8, 10];

export class PariaDataModel extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const fields = foundry.data.fields;

    // Helper pour les 6 Approches (d6 par défaut, évolue vers d8 et d10)[cite: 6]
    const createApprocheField = () => new fields.SchemaField({
      value: new fields.NumberField({
        required: true,
        integer: true,
        initial: 6,
        choices: DICE_CHOICES
      })
    });

    // Helper pour un emplacement de Trait (5 cercles par colonne sur la fiche)[cite: 6]
    const createTraitSlot = () => new fields.SchemaField({
      label: new fields.StringField({ required: false, blank: true, initial: "" }),
      bloque: new fields.BooleanField({ required: true, initial: false })
    });

    // Helper pour un emplacement de Lien (6 lignes sur la fiche)[cite: 6]
    const createLienSlot = () => new fields.SchemaField({
      nom: new fields.StringField({ required: false, blank: true, initial: "" }),
      intensite: new fields.NumberField({
        required: true,
        integer: true,
        initial: 4,
        min: 0,
        max: 10
      }),
      coche: new fields.BooleanField({ required: true, initial: false }),
      utilisationsActe: new fields.NumberField({ required: true, integer: true, initial: 0, min: 0 })
    });

    // Helper pour les cases de progression d'un Acte[cite: 6]
    const createActeProgression = () => new fields.SchemaField({
      approche: new fields.BooleanField({ required: true, initial: false }),
      personnalite: new fields.BooleanField({ required: true, initial: false }),
      formation: new fields.BooleanField({ required: true, initial: false }),
      don: new fields.BooleanField({ required: true, initial: false })
    });

    return {
      // 1. IDENTITÉ & NARRATION[cite: 6]
      devise: new fields.StringField({ required: false, blank: true, initial: "" }),
      marqueDistinctive: new fields.StringField({ required: false, blank: true, initial: "" }),
      evenementPasse: new fields.StringField({ required: false, blank: true, initial: "" }),

      // 2. APPROCHES (Force, Volonté, Influence, Raison, Précision, Subterfuge)[cite: 6]
      approches: new fields.SchemaField({
        force: createApprocheField(),
        volonte: createApprocheField(),
        influence: createApprocheField(),
        raison: createApprocheField(),
        precision: createApprocheField(),
        subterfuge: createApprocheField()
      }),

      // 3. TRAITS (5 emplacements Personnalité, 5 emplacements Formation)[cite: 6]
      traits: new fields.SchemaField({
        personnalite: new fields.ArrayField(createTraitSlot(), {
          required: true,
          initial: () => Array.from({ length: 5 }, () => ({ label: "", bloque: false }))
        }),
        formation: new fields.ArrayField(createTraitSlot(), {
          required: true,
          initial: () => Array.from({ length: 5 }, () => ({ label: "", bloque: false }))
        })
      }),

      // 4. ÉTATS (6 cases à cocher avec effets mécaniques associés)[cite: 6]
      etats: new fields.SchemaField({
        angoisse: new fields.BooleanField({ required: true, initial: false }),   // -1 Raison, Précision, Subterfuge
        epuisement: new fields.BooleanField({ required: true, initial: false }), // -1 Force, Volonté, Influence
        honte: new fields.BooleanField({ required: true, initial: false }),      // Bloque Personnalité
        peur: new fields.BooleanField({ required: true, initial: false }),       // Bloque Formation
        confusion: new fields.BooleanField({ required: true, initial: false }),  // Bloque Mobiles
        colere: new fields.BooleanField({ required: true, initial: false })      // Bloque Liens
      }),

      // 5. BLESSURES (3 cases) & SEUIL HORS JEU (4e case)[cite: 6]
      blessures: new fields.SchemaField({
        value: new fields.NumberField({ required: true, integer: true, initial: 0, min: 0, max: 3 }),
        max: new fields.NumberField({ required: true, integer: true, initial: 3, min: 3, max: 3 }),
        horsJeu: new fields.BooleanField({ required: true, initial: false }),
        descriptifs: new fields.ArrayField(
          new fields.StringField({ required: false, blank: true, initial: "" }),
          { initial: ["", "", ""] }
        )
      }),

      // 6. MOBILES (Aspiration -> retire 1 blessure ; Devoir -> retire 1 état)[cite: 6]
      mobiles: new fields.SchemaField({
        aspiration: new fields.SchemaField({
          texte: new fields.StringField({ required: false, blank: true, initial: "" }),
          coche: new fields.BooleanField({ required: true, initial: false })
        }),
        devoir: new fields.SchemaField({
          texte: new fields.StringField({ required: false, blank: true, initial: "" }),
          coche: new fields.BooleanField({ required: true, initial: false })
        })
      }),

      // 7. LIENS (6 emplacements : Nom + Intensité 4..10 + case cochée par Acte)[cite: 6]
      liens: new fields.ArrayField(createLienSlot(), {
        required: true,
        initial: () => Array.from({ length: 6 }, () => ({
          nom: "",
          intensite: 4,
          coche: false,
          utilisationsActe: 0
        }))
      }),

      // 8. JAUGE DE SOMBRE HÉRITAGE (3 cases à cocher)[cite: 6]
      heritage: new fields.SchemaField({
        value: new fields.NumberField({ required: true, integer: true, initial: 0, min: 0, max: 3 }),
        max: new fields.NumberField({ required: true, integer: true, initial: 3, min: 3, max: 3 })
      }),

      // 9. PROGRESSION PAR ACTES (Acte I, II, III)[cite: 6]
      progression: new fields.SchemaField({
        acte1: createActeProgression(),
        acte2: createActeProgression(),
        acte3: createActeProgression()
      }),

      // 10. RESSOURCES & NOTES[cite: 6]
      ressources: new fields.HTMLField({ required: false, blank: true, initial: "" }),
      notes: new fields.HTMLField({ required: false, blank: true, initial: "" })
    };
  }

  /**
   * Prépare les données dérivées non persistées en base (modificateurs et blocages dus aux États).
   */
  prepareDerivedData() {
    super.prepareDerivedData();

    const malusMental = this.etats.angoisse ? -1 : 0;   // Raison, Précision, Subterfuge[cite: 1, 6, 10]
    const malusPhysique = this.etats.epuisement ? -1 : 0; // Force, Volonté, Influence[cite: 1, 6, 10]

    this.modificateursEtats = {
      force: malusPhysique,
      volonte: malusPhysique,
      influence: malusPhysique,
      raison: malusMental,
      precision: malusMental,
      subterfuge: malusMental
    };

    this.blocages = {
      personnalite: Boolean(this.etats.honte), // Interdit l'utilisation de la Personnalité[cite: 1, 6]
      formation: Boolean(this.etats.peur),      // Interdit l'utilisation de la Formation[cite: 1, 6]
      mobiles: Boolean(this.etats.confusion),   // Interdit l'utilisation des Mobiles[cite: 1, 6]
      liens: Boolean(this.etats.colere),        // Interdit l'utilisation des Liens[cite: 1, 6]
      actions: Boolean(this.blessures.horsJeu)  // Seuil Hors jeu : empêche d'agir/tester[cite: 1]
    };
  }

  /**
   * Calcule le nombre total de cases cochées (Héritage + Dons embarqués).
   * Détermine la difficulté de la Réaction de Volonté pour résister à la Pulsion.[cite: 6]
   * @returns {number}
   */
  get difficultePulsion() {
    const casesHeritage = this.heritage.value ?? 0;
    const donsCoches = this.parent?.items
      ?.filter((i) => i.type === "don" && i.system.coche)
      ?.length ?? 0;
    return casesHeritage + donsCoches;
  }

  /**
   * Céder à la Pulsion : efface toutes les cases cochées de l'Héritage et des Dons.[cite: 6]
   */
  async cederPulsion() {
    if (!this.parent) return;

    const itemUpdates = this.parent.items
      .filter((i) => i.type === "don" && i.system.coche)
      .map((i) => ({ _id: i.id, "system.coche": false }));

    if (itemUpdates.length > 0) {
      await this.parent.updateEmbeddedDocuments("Item", itemUpdates);
    }
    await this.parent.update({ "system.heritage.value": 0 });
  }

  /**
   * Réinitialise les Liens au début d'un nouvel Acte.[cite: 6]
   */
  async restaurerLiensNouvelActe() {
    if (!this.parent) return;
    const liensRestaures = this.liens.map((lien) => ({
      ...lien,
      coche: false,
      utilisationsActe: 0
    }));
    await this.parent.update({ "system.liens": liensRestaures });
  }
}