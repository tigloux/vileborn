/**
 * module/sheets/item-sheet.mjs
 * Feuille d'Objet unifiée V2 pour les 7 sous-types d'Item (Foundry VTT V14).
 */
const { ItemSheetV2 } = foundry.applications.sheets;
const { HandlebarsApplicationMixin } = foundry.applications.api;
const { TextEditor } = foundry.applications.ux;

export class VilebornItemSheet extends HandlebarsApplicationMixin(ItemSheetV2) {
  static DEFAULT_OPTIONS = {
    tag: "form",
    classes: ["vileborn", "sheet", "item"],
    position: {
      width: 580,
      height: 540,
    },
    window: {
      resizable: true,
      icon: "fa-solid fa-scroll",
    },
    form: {
      submitOnChange: true,
      closeOnSubmit: false,
    },
    actions: {
      addSuggestion: VilebornItemSheet.#onAddSuggestion,
      removeSuggestion: VilebornItemSheet.#onRemoveSuggestion,
      removeLinkedUuid: VilebornItemSheet.#onRemoveLinkedUuid,
      createActiveEffect: VilebornItemSheet.#onCreateEffect,
      editActiveEffect: VilebornItemSheet.#onEditEffect,
      deleteActiveEffect: VilebornItemSheet.#onDeleteEffect,
      toggleActiveEffect: VilebornItemSheet.#onToggleEffect,
    },
  };

  static PARTS = {
    header: {
      template: "systems/vileborn/templates/item/item-header.hbs",
    },
    tabs: {
      template: "systems/vileborn/templates/sheets/shared/sheet-tabs.hbs",
    },
    description: {
      template: "systems/vileborn/templates/item/item-tab-description.hbs",
      scrollable: [""],
    },
    details: {
      template: "systems/vileborn/templates/item/details-generic.hbs",
      scrollable: [""],
    },
    effects: {
      template: "systems/vileborn/templates/item/item-tab-effects.hbs",
      scrollable: [""],
    },
  };

  static TABS = {
    primary: {
      tabs: [
        { id: "description", label: "VILEBORN.Tabs.Description" },
        { id: "details", label: "VILEBORN.Tabs.Details" },
        { id: "effects", label: "VILEBORN.Tabs.Effects" },
      ],
      initial: "description",
    },
  };

  /**
   * Sélectionne dynamiquement le sous-template de la part "details" selon item.type.
   * @override
   */
  _configureRenderOptions(options) {
    super._configureRenderOptions(options);
    const type = this.document.type;
    const detailTemplates = {
      origine: "systems/vileborn/templates/item/details-origine.hbs",
      heritage: "systems/vileborn/templates/item/details-heritage.hbs",
      aptitude: "systems/vileborn/templates/item/details-aptitude.hbs",
      don: "systems/vileborn/templates/item/details-don.hbs",
      pulsion: "systems/vileborn/templates/item/details-pulsion.hbs",
      trait: "systems/vileborn/templates/item/details-trait.hbs",
      ressource: "systems/vileborn/templates/item/details-ressource.hbs",
    };

    if (detailTemplates[type] && (!options.parts || options.parts.includes("details"))) {
      this.constructor.PARTS.details.template = detailTemplates[type];
    }
  }

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const item = this.document;

    context.item = item;
    context.system = item.system;
    context.fields = item.system.schema.fields;
    context.editable = this.isEditable;
    context.owner = item.isOwner;
    context.tabs = this._prepareTabs("primary");
    context.typeLabel = game.i18n.localize(`TYPES.Item.${item.type}`);

    // Listes de choix pour les formulaires
    const approcheKeys = ["force", "volonte", "influence", "raison", "precision", "subterfuge"];
    context.approchesChoices = Object.fromEntries(
      approcheKeys.map((key) => [key, game.i18n.localize(`VILEBORN.Approches.${key}`)])
    );

    const famillesKeys = [
      "",
      "tous",
      "arcanes",
      "dechus",
      "enchantes",
      "ferals",
      "ombres",
      "sylvans",
      "vampires",
    ];
    context.famillesChoices = Object.fromEntries(
      famillesKeys.map((key) => [
        key,
        key ? game.i18n.localize(`VILEBORN.FamillesNuisibles.${key === "tous" ? "autre" : key}`) : "—",
      ])
    );

    context.traitCategoriesChoices = {
      personnalite: game.i18n.localize("VILEBORN.Items.Trait.Personnalite"),
      formation: game.i18n.localize("VILEBORN.Items.Trait.Formation"),
    };

    context.ressourceCategoriesChoices = {
      permanente: game.i18n.localize("VILEBORN.Items.Ressource.Permanente"),
      consommable: game.i18n.localize("VILEBORN.Items.Ressource.Consommable"),
    };

    return context;
  }

  /** @override */
  async _preparePartContext(partId, context, options) {
    context = await super._preparePartContext(partId, context, options);

    const tabs = context.tabs ?? this._prepareTabs("primary");
    if (partId in tabs) {
      context.tab = tabs[partId];
    }

    const enrichOpts = {
      secrets: this.document.isOwner,
      relativeTo: this.document,
    };

    if (partId === "description") {
      context.enrichedDescription = await TextEditor.implementation.enrichHTML(
        this.document.system.description ?? "",
        enrichOpts
      );
    }

    if (partId === "details") {
      if (this.document.type === "origine") {
        context.linkedAptitudes = await Promise.all(
          (this.document.system.aptitudesDisponibles ?? []).map(async (uuid) => ({
            uuid,
            doc: await fromUuid(uuid),
          }))
        );
      }

      if (this.document.type === "heritage") {
        context.linkedDons = await Promise.all(
          (this.document.system.donsDisponibles ?? []).map(async (uuid) => ({
            uuid,
            doc: await fromUuid(uuid),
          }))
        );
        context.enrichedPulsionDesc = await TextEditor.implementation.enrichHTML(
          this.document.system.pulsion?.description ?? "",
          enrichOpts
        );
        context.enrichedPulsionPaliers = await TextEditor.implementation.enrichHTML(
          this.document.system.pulsion?.paliers ?? "",
          enrichOpts
        );
      }

      if (this.document.type === "don") {
        context.enrichedEffetPositif = await TextEditor.implementation.enrichHTML(
          this.document.system.effetPositif ?? "",
          enrichOpts
        );
        context.enrichedEffetNegatif = await TextEditor.implementation.enrichHTML(
          this.document.system.effetNegatif ?? "",
          enrichOpts
        );
      }
    }

    if (partId === "effects") {
      context.effects = this.document.effects.contents;
    }

    return context;
  }

  /**
   * Bascule l'onglet actif pour le groupe donné ("primary") de manière native V14.
   * @override
   */
  changeTab(tab, group = "primary", options = {}) {
    this.tabGroups[group] = tab;
    if (!this.element) return;

    for (const el of this.element.querySelectorAll(`[data-group="${group}"][data-tab]`)) {
      el.classList.toggle("active", el.dataset.tab === tab);
    }
  }
  
  /**
   * Supporte le glisser-déposer d'Items (Aptitude sur Origine, Don sur Sombre Héritage).
   * @override
   */
  async _onDrop(event) {
    const dragData = TextEditor.implementation.getDragEventData(event);
    if (dragData.type !== "Item" || !this.isEditable) return super._onDrop(event);

    const droppedItem = await fromUuid(dragData.uuid);
    if (!droppedItem) return;

    if (this.document.type === "origine" && droppedItem.type === "aptitude") {
      const current = [...(this.document.system.aptitudesDisponibles ?? [])];
      if (!current.includes(droppedItem.uuid) && current.length < 4) {
        current.push(droppedItem.uuid);
        return this.document.update({ "system.aptitudesDisponibles": current });
      }
    }

    if (this.document.type === "heritage" && droppedItem.type === "don") {
      const current = [...(this.document.system.donsDisponibles ?? [])];
      if (!current.includes(droppedItem.uuid) && current.length < 9) {
        current.push(droppedItem.uuid);
        return this.document.update({ "system.donsDisponibles": current });
      }
    }

    return super._onDrop(event);
  }

  /* -------------------------------------------- */
  /* Gestionnaires d'Actions Statiques            */
  /* -------------------------------------------- */

  static async #onAddSuggestion(_event, target) {
    if (!this.isEditable) return;
    const fieldPath = target.dataset.field;
    if (!fieldPath) return;
    const list = foundry.utils.deepClone(foundry.utils.getProperty(this.document, fieldPath) ?? []);
    list.push("");
    return this.document.update({ [fieldPath]: list });
  }

  static async #onRemoveSuggestion(_event, target) {
    if (!this.isEditable) return;
    const fieldPath = target.dataset.field;
    const idx = Number(target.dataset.index);
    if (!fieldPath || Number.isNaN(idx)) return;
    const list = foundry.utils.deepClone(foundry.utils.getProperty(this.document, fieldPath) ?? []);
    list.splice(idx, 1);
    return this.document.update({ [fieldPath]: list });
  }

  static async #onRemoveLinkedUuid(_event, target) {
    if (!this.isEditable) return;
    const fieldPath = target.dataset.field;
    const uuid = target.dataset.uuid;
    if (!fieldPath || !uuid) return;
    const list = (foundry.utils.getProperty(this.document, fieldPath) ?? []).filter((u) => u !== uuid);
    return this.document.update({ [fieldPath]: list });
  }

  static async #onCreateEffect() {
    if (!this.isEditable) return;
    return this.document.createEmbeddedDocuments("ActiveEffect", [
      {
        name: game.i18n.format("VILEBORN.Item.New", {
          type: game.i18n.localize("VILEBORN.Tabs.Effects"),
        }),
        img: "icons/svg/aura.svg",
        origin: this.document.uuid,
        transfer: true,
      },
    ]);
  }

  static #onEditEffect(_event, target) {
    const effectId = target.closest("[data-effect-id]")?.dataset.effectId;
    const effect = this.document.effects.get(effectId);
    effect?.sheet?.render({ force: true });
  }

  static async #onDeleteEffect(_event, target) {
    if (!this.isEditable) return;
    const effectId = target.closest("[data-effect-id]")?.dataset.effectId;
    const effect = this.document.effects.get(effectId);
    if (effect) await effect.delete();
  }

  static async #onToggleEffect(_event, target) {
    if (!this.isEditable) return;
    const effectId = target.closest("[data-effect-id]")?.dataset.effectId;
    const effect = this.document.effects.get(effectId);
    if (effect) await effect.update({ disabled: !effect.disabled });
  }
}
