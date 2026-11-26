export class DefiDataModel extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const { fields } = foundry.data;
    const famillesNuisibles = [
      "arcanes",
      "dechus",
      "enchantes",
      "ferals",
      "ombres",
      "sylvans",
      "vampires",
      "autre"
    ];

    return {
      // 1. IDENTITÉ & CATÉGORIE[cite: 3, 4]
      famille: new fields.StringField({
        required: true,
        initial: "autre",
        choices: famillesNuisibles
      }),
      estNuisible: new fields.BooleanField({ required: true, initial: true }),
      description: new fields.HTMLField({ required: false, blank: true, initial: "" }),

      // 2. PISTE DE PROGRESSION (Cases numérotées)[cite: 3, 4]
      progression: new fields.SchemaField({
        value: new fields.NumberField({ required: true, integer: true, initial: 0, min: 0 }),
        max: new fields.NumberField({ required: true, integer: true, initial: 6, min: 1, max: 20 })
      }),

      // 3. MODIFICATEURS DE DIFFICULTÉ PAR APPROCHE[cite: 3, 4]
      modificateursDifficulte: new fields.SchemaField({
        force: new fields.NumberField({ required: true, integer: true, initial: 0 }),
        volonte: new fields.NumberField({ required: true, integer: true, initial: 0 }),
        influence: new fields.NumberField({ required: true, integer: true, initial: 0 }),
        raison: new fields.NumberField({ required: true, integer: true, initial: 0 }),
        precision: new fields.NumberField({ required: true, integer: true, initial: 0 }),
        subterfuge: new fields.NumberField({ required: true, integer: true, initial: 0 })
      }),

      // 4. TABLE DU DÉ D'OBSCURITÉ (1d12 - Seuils et effets)[cite: 3, 4]
      paliersObscurite: new fields.ArrayField(
        new fields.SchemaField({
          seuilMin: new fields.NumberField({ required: true, integer: true, min: 1, max: 12, initial: 8 }),
          seuilMax: new fields.NumberField({ required: true, integer: true, min: 1, max: 12, initial: 10 }),
          label: new fields.StringField({ required: true, blank: false, initial: "8-10" }),
          effet: new fields.HTMLField({ required: false, blank: true, initial: "" })
        }),
        { initial: [] }
      ),

      // 5. DÉCLENCHEURS (Cases rouges sur la piste de progression)[cite: 3, 4]
      declencheurs: new fields.ArrayField(
        new fields.SchemaField({
          caseNumero: new fields.NumberField({ required: true, integer: true, min: 1, max: 20, required: true }),
          titre: new fields.StringField({ required: false, blank: true, initial: "" }),
          effet: new fields.HTMLField({ required: false, blank: true, initial: "" }),
          declenche: new fields.BooleanField({ required: true, initial: false })
        }),
        { initial: [] }
      ),

      // 6. RÈGLES SPÉCIALES[cite: 3, 4]
      reglesSpeciales: new fields.HTMLField({ required: false, blank: true, initial: "" })
    };
  }

  /**
   * Prépare le tableau des cases cliquables (1..max) en marquant les cases Déclencheurs.[cite: 3]
   */
  prepareDerivedData() {
    super.prepareDerivedData();

    const triggerMap = new Map(this.declencheurs.map((d) => [d.caseNumero, d]));
    this.casesPiste = Array.from({ length: this.progression.max }, (_, idx) => {
      const num = idx + 1;
      const trigger = triggerMap.get(num) ?? null;
      return {
        numero: num,
        cochee: num <= this.progression.value,
        estDeclencheur: Boolean(trigger),
        declencheur: trigger
      };
    });
  }
}