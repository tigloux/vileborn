/**
 * module/sheets/defi-sheet.mjs
 * Feuille d'Acteur V2 pour les Défis et Nuisibles (Foundry VTT V14).
 */
const { ActorSheetV2 } = foundry.applications.sheets;
const { HandlebarsApplicationMixin } = foundry.applications.api;
const { TextEditor } = foundry.applications.ux;

export class DefiSheet extends HandlebarsApplicationMixin(ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["vileborn", "sheet", "actor", "defi"],
    position: {
      width: 780,
      height: 680,
    },
    window: {
      resizable: true,
      icon: "fa-solid fa-skull",
    },
    form: {
      submitOnChange: true,
      closeOnSubmit: false,
    },
    actions: {
      togglePisteCase: DefiSheet.#onTogglePisteCase,
      rollObscuriteDefi: DefiSheet.#onRollObscuriteDefi,
      addTrigger: DefiSheet.#onAddTrigger,
      removeTrigger: DefiSheet.#onRemoveTrigger,
      addPalierObscurite: DefiSheet.#onAddPalierObscurite,
      removePalierObscurite: DefiSheet.#onRemovePalierObscurite,
    },
  };

  static PARTS = {
    header: {
      template: "systems/vileborn/templates/actor/defi-header.hbs",
    },
    body: {
      template: "systems/vileborn/templates/actor/defi-body.hbs",
      scrollable: [""],
    },
  };

  /* -------------------------------------------- */
  /* Préparation du Contexte                      */
  /* -------------------------------------------- */

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const actor = this.document;
    const system = actor.system;

    context.actor = actor;
    context.system = system;
    context.fields = system.schema.fields;
    context.editable = this.isEditable;
    context.isGM = game.user.isGM;

    // 1. Choix de familles de Nuisibles localisés
    const famillesKeys = [
      "arcanes",
      "dechus",
      "enchantes",
      "ferals",
      "ombres",
      "sylvans",
      "vampires",
      "autre",
    ];
    context.famillesChoices = Object.fromEntries(
      famillesKeys.map((key) => [key, game.i18n.localize(`VILEBORN.FamillesNuisibles.${key}`)])
    );

    // 2. Piste de progression numérotée (1..max) avec repérage des Déclencheurs
    const triggerByCase = new Map(
      (system.declencheurs ?? []).map((t) => [Number(t.caseNumero), t])
    );

    context.casesPiste = Array.from({ length: system.progression.max }, (_, idx) => {
      const numero = idx + 1;
      const trigger = triggerByCase.get(numero) ?? null;
      return {
        numero,
        cochee: numero <= system.progression.value,
        estDeclencheur: Boolean(trigger),
        declencheur: trigger,
      };
    });

    // 3. Modificateurs de difficulté par Approche
    const approcheKeys = ["force", "volonte", "influence", "raison", "precision", "subterfuge"];
    context.approchesModList = approcheKeys.map((key) => ({
      key,
      label: game.i18n.localize(`VILEBORN.Approches.${key}`),
      value: Number(system.modificateursDifficulte?.[key] ?? 0),
    }));

    // 4. Enrichissement HTML des champs narratifs et règles spéciales
    const enrichOpts = { secrets: game.user.isGM, relativeTo: actor };
    context.enrichedDescription = await TextEditor.implementation.enrichHTML(
      system.description ?? "",
      enrichOpts
    );
    context.enrichedReglesSpeciales = await TextEditor.implementation.enrichHTML(
      system.reglesSpeciales ?? "",
      enrichOpts
    );

    return context;
  }

  /* -------------------------------------------- */
  /* Gestionnaires d'Actions Déclaratives         */
  /* -------------------------------------------- */

  /**
   * Coche/décoche une case de la piste de progression du Défi.
   * Si un ou plusieurs Déclencheurs sont franchis pour la première fois, publie
   * immédiatement une carte d'alerte rouge sang (.vb-trigger-card) dans le Chat.
   */
  static async #onTogglePisteCase(_event, target) {
    if (!this.isEditable) return;
    const clickedNum = Number(target.dataset.caseNumber);
    if (Number.isNaN(clickedNum)) return;

    const currentVal = Number(this.document.system.progression.value ?? 0);
    const nextVal = clickedNum === currentVal ? clickedNum - 1 : clickedNum;

    const declencheurs = foundry.utils.deepClone(this.document.system.declencheurs ?? []);
    const triggeredNow = [];

    for (const trig of declencheurs) {
      if (Number(trig.caseNumero) <= nextVal && !trig.declenche) {
        trig.declenche = true;
        triggeredNow.push(trig);
      } else if (Number(trig.caseNumero) > nextVal && trig.declenche) {
        trig.declenche = false;
      }
    }

    await this.document.update({
      "system.progression.value": Math.max(0, nextVal),
      "system.declencheurs": declencheurs,
    });

    for (const trig of triggeredNow) {
      await foundry.documents.ChatMessage.create({
        speaker: foundry.documents.ChatMessage.getSpeaker({ actor: this.document }),
        content: `
          <div class="vileborn-chat-card vb-trigger-card">
            <header class="card-header">
              <h3><i class="fa-solid fa-skull"></i> ${game.i18n.format("VILEBORN.Notifications.TriggerActivated", {
                case: trig.caseNumero,
                name: this.document.name,
              })}</h3>
              ${trig.titre ? `<span class="vb-difficulty-badge">${trig.titre}</span>` : ""}
            </header>
            <div class="card-content">${trig.effet || ""}</div>
          </div>
        `,
      });
    }
  }

  /**
   * Lance le Dé d'Obscurité (1d12) propre au Défi et résout le palier atteint dans le Chat.
   */
  static async #onRollObscuriteDefi(_event, _target) {
    const roll = new Roll("1d12");
    await roll.evaluate();
    const total = roll.total;

    // Recherche du palier correspondant (seuilMin <= total <= seuilMax, trié par seuilMin décroissant)
    const paliers = [...(this.document.system.paliersObscurite ?? [])].sort(
      (a, b) => Number(b.seuilMin) - Number(a.seuilMin)
    );
    const matched = paliers.find(
      (p) => total >= Number(p.seuilMin) && total <= Number(p.seuilMax)
    );

    const bodyHtml = matched
      ? `<div class="card-content">
           <strong>${matched.label} :</strong>
           <div>${matched.effet || ""}</div>
         </div>`
      : `<div class="card-content"><em>Aucun palier spécial déclenché sur ce jet (${total}).</em></div>`;

    await roll.toMessage({
      speaker: foundry.documents.ChatMessage.getSpeaker({ actor: this.document }),
      flavor: `
        <div class="vileborn-chat-card vb-obscurity-card">
          <div class="vb-card-header">
            <h4 class="vb-card-title"><i class="fa-solid fa-moon"></i> ${game.i18n.localize("VILEBORN.Defi.TableObscurite")} — ${this.document.name}</h4>
            <span class="vb-difficulty-badge">1d12 : ${total}</span>
          </div>
          ${bodyHtml}
        </div>
      `,
    });
  }

  /**
   * Ajoute un nouveau Déclencheur numéroté sur la piste du Défi.
   */
  static async #onAddTrigger(_event, _target) {
    if (!this.isEditable) return;
    const declencheurs = foundry.utils.deepClone(this.document.system.declencheurs ?? []);
    const nextCase = Math.min(
      Number(this.document.system.progression.max ?? 6),
      Number(declencheurs.at(-1)?.caseNumero ?? 1) + 2
    );
    declencheurs.push({
      caseNumero: nextCase,
      titre: "",
      effet: "",
      declenche: false,
    });
    return this.document.update({ "system.declencheurs": declencheurs });
  }

  /**
   * Supprime un Déclencheur à l'index spécifié.
   */
  static async #onRemoveTrigger(_event, target) {
    if (!this.isEditable) return;
    const idx = Number(target.dataset.index);
    const declencheurs = foundry.utils.deepClone(this.document.system.declencheurs ?? []);
    if (Number.isNaN(idx) || !declencheurs[idx]) return;
    declencheurs.splice(idx, 1);
    return this.document.update({ "system.declencheurs": declencheurs });
  }

  /**
   * Ajoute un nouveau palier à la table du Dé d'Obscurité (1d12).
   */
  static async #onAddPalierObscurite(_event, _target) {
    if (!this.isEditable) return;
    const paliers = foundry.utils.deepClone(this.document.system.paliersObscurite ?? []);
    paliers.push({
      seuilMin: 6,
      seuilMax: 8,
      label: "6-8",
      effet: "",
    });
    return this.document.update({ "system.paliersObscurite": paliers });
  }

  /**
   * Supprime un palier de la table du Dé d'Obscurité à l'index spécifié.
   */
  static async #onRemovePalierObscurite(_event, target) {
    if (!this.isEditable) return;
    const idx = Number(target.dataset.index);
    const paliers = foundry.utils.deepClone(this.document.system.paliersObscurite ?? []);
    if (Number.isNaN(idx) || !paliers[idx]) return;
    paliers.splice(idx, 1);
    return this.document.update({ "system.paliersObscurite": paliers });
  }
}
