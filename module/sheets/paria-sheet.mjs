/**
 * module/sheets/paria-sheet.mjs
 * Feuille d'Acteur V2 pour les Parias (Foundry VTT V14).
 */
const { ActorSheetV2 } = foundry.applications.sheets;
const { HandlebarsApplicationMixin } = foundry.applications.api;
const { TextEditor } = foundry.applications.ux;

export class PariaSheet extends HandlebarsApplicationMixin(ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    tag: "form",
    classes: ["vileborn", "sheet", "actor", "paria"],
    position: {
      width: 960,
      height: 780,
    },
    window: {
      resizable: true,
      icon: "fa-solid fa-moon",
    },
    form: {
      submitOnChange: true,
      closeOnSubmit: false,
    },
    actions: {
      // Édition d'image (Portrait / Document)
      editImage: PariaSheet.#onEditImage,
      // Jets de dés
      rollApproche: PariaSheet.#onRollApproche,
      rollPulsionResist: PariaSheet.#onRollPulsionResist,
      // Cases à cocher circulaires (Blessures, Héritage, Mobiles, Actes)
      toggleCase: PariaSheet.#onToggleCase,
      // États préjudiciables
      toggleEtat: PariaSheet.#onToggleEtat,
      // Pulsion & Sombre Héritage
      cederPulsion: PariaSheet.#onCederPulsion,
      // Gestion des Liens
      addLien: PariaSheet.#onAddLien,
      removeLien: PariaSheet.#onRemoveLien,
      adjustLienIntensite: PariaSheet.#onAdjustLienIntensite,
      // Gestion des Items embarqués (Origine, Héritage, Aptitudes, Dons, Pulsions, Ressources)
      createItem: PariaSheet.#onCreateItem,
      editItem: PariaSheet.#onEditItem,
      deleteItem: PariaSheet.#onDeleteItem,
      toggleItemCoche: PariaSheet.#onToggleItemCoche,
      chatItem: PariaSheet.#onChatItem,
      // Progression par Actes avec assistants & confirmation au décochage
      toggleProgressionCase: PariaSheet.#onToggleProgressionCase,
    },
  };

  static PARTS = {
    header: {
      template: "systems/vileborn/templates/actor/paria-header.hbs",
    },
    tabs: {
      template: "systems/vileborn/templates/sheets/shared/sheet-tabs.hbs",
    },
    paria: {
      template: "systems/vileborn/templates/actor/paria-tab-principal.hbs",
      scrollable: [""],
    },
    pouvoirs: {
      template: "systems/vileborn/templates/actor/paria-tab-pouvoirs.hbs",
      scrollable: [""],
    },
    ressources: {
      template: "systems/vileborn/templates/actor/paria-tab-ressources.hbs",
      scrollable: [""],
    },
    recit: {
      template: "systems/vileborn/templates/actor/paria-tab-recit.hbs",
      scrollable: [""],
    },
    progression: {
      template: "systems/vileborn/templates/actor/paria-tab-progression.hbs",
      scrollable: [""],
    },
  };

  static TABS = {
    primary: {
      tabs: [
        { id: "paria", label: "VILEBORN.Tabs.Paria" },
        { id: "pouvoirs", label: "VILEBORN.Tabs.Pouvoirs" },
        { id: "ressources", label: "VILEBORN.Tabs.Ressources" },
        { id: "recit", label: "VILEBORN.Tabs.Recit" },
        { id: "progression", label: "VILEBORN.Tabs.Progression" },
      ],
      initial: "paria",
    },
  };

  /* -------------------------------------------- */
  /* Préparation du Contexte & Gestion d'Onglets */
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
    context.tabs = this._prepareTabs("primary");

    // 1. Les 6 Approches ordonnées pour la barre supérieure
    const approcheKeys = ["force", "volonte", "influence", "raison", "precision", "subterfuge"];
    context.approches = approcheKeys.map((key) => {
      const faces = Number(system.approches?.[key]?.value ?? 6);
      const mod = Number(system.modificateurs?.[key] ?? 0);
      return {
        key,
        label: game.i18n.localize(`VILEBORN.Approches.${key}`),
        faces,
        mod,
        hasMalus: mod < 0,
      };
    });

    // 2. Tri des Items embarqués par catégorie fonctionnelle
    const itemsByType = {
      origine: null,
      heritage: null,
      aptitudes: [],
      dons: [],
      pulsions: [],
      ressources: [],
    };

    for (const item of actor.items) {
      switch (item.type) {
        case "origine":
          itemsByType.origine = item;
          break;
        case "heritage":
          itemsByType.heritage = item;
          break;
        case "aptitude":
          itemsByType.aptitudes.push(item);
          break;
        case "don":
          itemsByType.dons.push(item);
          break;
        case "pulsion":
          itemsByType.pulsions.push(item);
          break;
        case "ressource":
          itemsByType.ressources.push(item);
          break;
      }
    }
    context.itemsByType = itemsByType;

    // 3. Slots fixes (5 cercles) autour du portrait pour Personnalité et Formation
    context.slotsPersonnalite = Array.from({ length: 5 }, (_, i) => ({
      index: i,
      label: system.traits?.personnalite?.[i]?.label ?? "",
      bloque: Boolean(system.traits?.personnalite?.[i]?.bloque),
    }));
    context.slotsFormation = Array.from({ length: 5 }, (_, i) => ({
      index: i,
      label: system.traits?.formation?.[i]?.label ?? "",
      bloque: Boolean(system.traits?.formation?.[i]?.bloque),
    }));

    // 4. Liste structurée des 6 États préjudiciables avec infobulle d'effet
    const etatKeys = ["angoisse", "epuisement", "honte", "peur", "confusion", "colere"];
    context.etatsList = etatKeys.map((key) => {
      const capitalized = key.charAt(0).toUpperCase() + key.slice(1);
      const hintKey = `VILEBORN.Etats.Hints.${capitalized}`;
      const fallbackHints = {
        angoisse: "-1 sur Raison, Précision et Subterfuge.",
        epuisement: "-1 sur Force, Volonté et Influence.",
        honte: "Impossible d'utiliser la Personnalité.",
        peur: "Impossible d'utiliser la Formation.",
        confusion: "Impossible d'utiliser les Mobiles.",
        colere: "Impossible d'utiliser les Liens.",
      };
      return {
        key,
        label: game.i18n.localize(`VILEBORN.Etats.${key}`),
        hint: game.i18n?.has?.(hintKey) ? game.i18n.localize(hintKey) : fallbackHints[key],
        active: Boolean(system.etats?.[key]),
      };
    });

    // 5. Piste de Blessures (3 cases standards + 4e case Hors Jeu)
    const woundsVal = Number(system.blessures?.value ?? 0);
    context.blessuresSlots = [1, 2, 3].map((num) => ({
      index: num,
      checked: woundsVal >= num,
    }));

    // 6. Jauge de Sombre Héritage (3 cases) & Difficulté de résistance à la Pulsion
    const heritageVal = Number(system.heritage?.value ?? 0);
    context.heritageSlots = [1, 2, 3].map((num) => ({
      index: num,
      checked: heritageVal >= num,
    }));
    context.difficultePulsion =
      system.difficultePulsion ??
      4 + heritageVal + itemsByType.dons.filter((d) => d.system.coche).length;

    // 7. Liens avec liste d'indices pour la suppression
    context.liensList = (system.liens ?? []).map((lien, index) => ({
      index,
      nom: lien.nom ?? "",
      intensite: Number(lien.intensite ?? 4),
      coche: Boolean(lien.coche),
      utilisationsActe: Number(lien.utilisationsActe ?? 0),
    }));

    // 8. Progression par Actes (3 Actes x 4 cases)
    const acteKeys = ["acte1", "acte2", "acte3"];
    const caseKeys = ["approche", "personnalite", "formation", "don"];
    context.actesList = acteKeys.map((acteKey, idx) => ({
      key: acteKey,
      label: game.i18n.localize(`VILEBORN.Paria.Actes.Acte${idx + 1}`),
      cases: caseKeys.map((cKey) => ({
        key: cKey,
        path: `system.progression.${acteKey}.${cKey}`,
        label: game.i18n.localize(`VILEBORN.Progression.${cKey}`),
        checked: Boolean(system.progression?.[acteKey]?.[cKey]),
      })),
    }));

    return context;
  }

  /** @override */
  async _preparePartContext(partId, context, options) {
    context = await super._preparePartContext(partId, context, options);

    const tabs = context.tabs ?? this._prepareTabs("primary");
    if (partId in tabs) {
      context.tab = tabs[partId];
    }

    const enrichOptions = {
      secrets: this.document.isOwner,
      relativeTo: this.document,
    };

    if (partId === "ressources") {
      context.enrichedRessources = await TextEditor.implementation.enrichHTML(
        this.document.system.ressources ?? "",
        enrichOptions
      );
    }

    if (partId === "recit") {
      context.enrichedNotes = await TextEditor.implementation.enrichHTML(
        this.document.system.notes ?? "",
        enrichOptions
      );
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

  /* -------------------------------------------- */
  /* Gestionnaires d'Actions Déclaratives */
  /* -------------------------------------------- */

  static async #onEditImage(_event, target) {
    if (!this.isEditable) return;
    const imgEl = target?.nodeName === "IMG" ? target : target?.querySelector?.("img[data-edit]");
    if (!imgEl) return;

    const attr = imgEl.dataset.edit || "img";
    const current = foundry.utils.getProperty(this.document._source, attr)
      ?? foundry.utils.getProperty(this.document, attr)
      ?? "";
    const defaultArtwork = this.document.constructor.getDefaultArtwork?.(this.document._source) ?? {};
    const defaultImage = foundry.utils.getProperty(defaultArtwork, attr);

    const FilePickerClass = foundry.applications.apps.FilePicker.implementation;
    const fp = new FilePickerClass({
      type: "image",
      current,
      redirectToRoot: defaultImage ? [defaultImage] : [],
      callback: async (path) => {
        if (!path) return;
        await this.document.update({ [attr]: path });
        if (imgEl.isConnected) imgEl.src = path;
      },
      top: (this.position?.top ?? 100) + 40,
      left: (this.position?.left ?? 100) + 10,
      document: this.document,
    });
    return fp.browse();
  }

  static async #onRollApproche(_event, target) {
    const approcheKey = target.dataset.approche;
    if (!approcheKey) return;

    const rawFaces =
      target.dataset.faces ??
      this.document.system?.approches?.[approcheKey]?.value ??
      6;
    const dieSize = [6, 8, 10].includes(Number(rawFaces)) ? Number(rawFaces) : 6;

    const rollOptions = {
      actor: this.document,
      rollType: "test",
      approach: approcheKey,
      dieSize,
      faces: dieSize,
    };

    if (game.vileborn?.dice?.openRollDialog) {
      return game.vileborn.dice.openRollDialog(rollOptions);
    }
    if (game.vileborn?.dice?.VilebornRollEngine?.promptRoll) {
      return game.vileborn.dice.VilebornRollEngine.promptRoll(rollOptions);
    }
  }

  static async #onRollPulsionResist(_event, _target) {
    const difficulty = Number(this.document.system.difficultePulsion ?? 4);
    return game.vileborn.dice.openRollDialog({
      actor: this.document,
      approche: "volonte",
      difficulty,
      rollType: "reaction",
    });
  }

  static async #onToggleCase(_event, target) {
    if (!this.isEditable) return;
    const path = target.dataset.path;
    if (!path) return;

    // Gestion sécurisée des propriétés imbriquées dans un ArrayField (ex: system.traits.personnalite.0.bloque)
    const arrayMatch = path.match(/^(system\.(?:traits\.personnalite|traits\.formation|liens))\.(\d+)\.(.+)$/);
    if (arrayMatch) {
      const [, arrayPath, indexStr, subPath] = arrayMatch;
      const index = Number(indexStr);
      const list = foundry.utils.deepClone(foundry.utils.getProperty(this.document, arrayPath) ?? []);
      if (!list[index]) return;

      if (target.dataset.bool === "true") {
        const current = Boolean(foundry.utils.getProperty(list[index], subPath));
        foundry.utils.setProperty(list[index], subPath, !current);
      } else {
        const clickedIndex = Number(target.dataset.index);
        const currentVal = Number(foundry.utils.getProperty(list[index], subPath) ?? 0);
        const nextVal = clickedIndex === currentVal ? clickedIndex - 1 : clickedIndex;
        foundry.utils.setProperty(list[index], subPath, Math.max(0, nextVal));
      }

      return this.document.update({ [arrayPath]: list });
    }

    if (target.dataset.bool === "true") {
      const current = Boolean(foundry.utils.getProperty(this.document, path));
      return this.document.update({ [path]: !current });
    }

    const clickedIndex = Number(target.dataset.index);
    const currentVal = Number(foundry.utils.getProperty(this.document, path) ?? 0);
    const nextVal = clickedIndex === currentVal ? clickedIndex - 1 : clickedIndex;
    return this.document.update({ [path]: Math.max(0, nextVal) });
  }

  static async #onToggleProgressionCase(_event, target) {
    if (!this.isEditable) return;
    const path = target.dataset.path;
    const acteKey = target.dataset.acte;
    const caseKey = target.dataset.case;
    if (!path || !acteKey || !caseKey) return;

    const isCurrentlyChecked = Boolean(foundry.utils.getProperty(this.document, path));
    const progKey = `${acteKey}.${caseKey}`;
    const progressHistory = foundry.utils.deepClone(
      this.document.getFlag("vileborn", "progressionHistory") ?? {}
    );

    // 1. Si la case est DÉJÀ cochée : demander confirmation avant de décocher et retirer ce qui a été ajouté
    if (isCurrentlyChecked) {
      const confirmed = await foundry.applications.api.DialogV2.confirm({
        window: { title: "Retirer l'avancée d'Acte" },
        content: `<p>Voulez-vous vraiment décocher cette case et retirer l'élément ajouté par cette progression ?</p>`,
      });
      if (!confirmed) return;

      const entry = progressHistory[progKey];
      if (entry) {
        if (entry.type === "approche" && entry.approachKey) {
          const currentDie = Number(this.document.system?.approches?.[entry.approachKey]?.value ?? 6);
          const stepDown = { 10: 8, 8: 6, 6: 6 };
          await this.document.update({
            [`system.approches.${entry.approachKey}.value`]: stepDown[currentDie] ?? 6,
          });
        } else if ((entry.type === "personnalite" || entry.type === "formation") && typeof entry.traitIndex === "number") {
          const listPath = entry.type === "personnalite" ? "system.traits.personnalite" : "system.traits.formation";
          const list = foundry.utils.deepClone(foundry.utils.getProperty(this.document, listPath) ?? []);
          if (list[entry.traitIndex] && (!entry.label || list[entry.traitIndex].label === entry.label)) {
            list[entry.traitIndex] = { label: "", bloque: false };
            await this.document.update({ [listPath]: list });
          }
        } else if (entry.type === "don" && entry.itemId) {
          const item = this.document.items.get(entry.itemId);
          if (item) await item.delete();
        }
        delete progressHistory[progKey];
        await this.document.setFlag("vileborn", "progressionHistory", progressHistory);
      }

      return this.document.update({ [path]: false });
    }

    // 2. Si la case n'est PAS cochée : ouvrir la boîte de dialogue adaptée selon le type de case
    if (caseKey === "approche") {
      const chosenApproach = await this.#promptProgressionApproach();
      if (!chosenApproach) return;

      const currentDie = Number(this.document.system?.approches?.[chosenApproach]?.value ?? 6);
      const stepUp = { 6: 8, 8: 10, 10: 10 };
      const nextDie = stepUp[currentDie] ?? 8;

      await this.document.update({
        [`system.approches.${chosenApproach}.value`]: nextDie,
        [path]: true,
      });

      progressHistory[progKey] = {
        type: "approche",
        approachKey: chosenApproach,
        previousDie: currentDie,
        newDie: nextDie,
      };
      return this.document.setFlag("vileborn", "progressionHistory", progressHistory);
    }

    if (caseKey === "personnalite" || caseKey === "formation") {
      const traitLabel = await this.#promptProgressionTrait(caseKey);
      if (!traitLabel) return;

      const listPath = caseKey === "personnalite" ? "system.traits.personnalite" : "system.traits.formation";
      const list = foundry.utils.deepClone(foundry.utils.getProperty(this.document, listPath) ?? []);
      let targetIdx = list.findIndex((t) => !t.label);
      if (targetIdx !== -1) {
        list[targetIdx].label = traitLabel;
      } else if (list.length < 5) {
        targetIdx = list.length;
        list.push({ label: traitLabel, bloque: false });
      } else {
        ui.notifications?.warn?.("Tous les emplacements de traits (5 maximum) sont déjà remplis.");
        return;
      }

      await this.document.update({
        [listPath]: list,
        [path]: true,
      });

      progressHistory[progKey] = {
        type: caseKey,
        traitIndex: targetIdx,
        label: traitLabel,
      };
      return this.document.setFlag("vileborn", "progressionHistory", progressHistory);
    }

    if (caseKey === "don") {
      const selectedDon = await this.#promptProgressionDon();
      if (!selectedDon) return;

      const donData = selectedDon.toObject ? selectedDon.toObject() : foundry.utils.deepClone(selectedDon);
      delete donData._id;
      const [created] = await this.document.createEmbeddedDocuments("Item", [donData]);
      await this.document.update({ [path]: true });

      progressHistory[progKey] = {
        type: "don",
        itemId: created?.id ?? null,
        name: created?.name ?? donData.name,
      };
      return this.document.setFlag("vileborn", "progressionHistory", progressHistory);
    }

    return this.document.update({ [path]: true });
  }

  async #promptProgressionApproach() {
    const keys = ["force", "volonte", "influence", "raison", "precision", "subterfuge"];
    const stepUp = { 6: 8, 8: 10, 10: 10 };
    const optionsHtml = keys
      .map((k) => {
        const cur = Number(this.document.system?.approches?.[k]?.value ?? 6);
        const nxt = stepUp[cur] ?? 8;
        const label = game.i18n.localize(`VILEBORN.Approches.${k}`);
        return `<option value="${k}">${label} (d${cur} → d${nxt})</option>`;
      })
      .join("");

    const FormDataClass = foundry.applications.ux.FormDataExtended;
    return foundry.applications.api.DialogV2.wait({
      window: { title: "Approche (+1 cran)", icon: "fa-solid fa-arrow-up-right-dots" },
      content: `
        <form class="vb-dialog">
          <div class="form-group">
            <label>Choisir l'Approche à augmenter</label>
            <div class="form-fields">
              <select name="approachKey">${optionsHtml}</select>
            </div>
          </div>
        </form>
      `,
      buttons: [
        {
          action: "confirm",
          label: "Valider",
          icon: "fa-solid fa-check",
          default: true,
          callback: (_ev, btn) => {
            const form = btn.form ?? btn.closest("form");
            return new FormDataClass(form).object.approachKey;
          },
        },
        {
          action: "cancel",
          label: "Annuler",
          icon: "fa-solid fa-xmark",
          callback: () => null,
        },
      ],
      rejectClose: false,
    });
  }

  async #promptProgressionTrait(category) {
    const isPerso = category === "personnalite";
    const heritageItem = this.document.items.find((i) => i.type === "heritage");
    const origineItem = this.document.items.find((i) => i.type === "origine");
    const suggestions = [
      ...(origineItem?.system?.[isPerso ? "suggestionsPersonnalite" : "suggestionsFormation"] ?? []),
      ...(heritageItem?.system?.[isPerso ? "suggestionsPersonnalite" : "suggestionsFormation"] ?? []),
    ];

    const datalistId = `vb-prog-trait-${category}`;
    const datalistHtml = suggestions.length
      ? `<datalist id="${datalistId}">${suggestions.map((s) => `<option value="${s}"></option>`).join("")}</datalist>`
      : "";

    const FormDataClass = foundry.applications.ux.FormDataExtended;
    return foundry.applications.api.DialogV2.wait({
      window: {
        title: isPerso ? "Nouveau trait de Personnalité" : "Nouveau trait de Formation",
        icon: "fa-solid fa-feather-pointed",
      },
      content: `
        <form class="vb-dialog">
          <div class="form-group">
            <label>${isPerso ? "Trait de Personnalité" : "Trait de Formation"}</label>
            <div class="form-fields">
              <input type="text" name="traitLabel" list="${datalistId}" placeholder="Saisir le trait..." autofocus />
              ${datalistHtml}
            </div>
          </div>
        </form>
      `,
      buttons: [
        {
          action: "confirm",
          label: "Ajouter",
          icon: "fa-solid fa-check",
          default: true,
          callback: (_ev, btn) => {
            const form = btn.form ?? btn.closest("form");
            return String(new FormDataClass(form).object.traitLabel ?? "").trim();
          },
        },
        {
          action: "cancel",
          label: "Annuler",
          icon: "fa-solid fa-xmark",
          callback: () => "",
        },
      ],
      rejectClose: false,
    });
  }

  async #promptProgressionDon() {
    const heritageItem = this.document.items.find((i) => i.type === "heritage");
    const uuids = heritageItem?.system?.donsDisponibles ?? [];
    let candidates = (await Promise.all(uuids.map((u) => fromUuid(u)))).filter(Boolean);

    if (!candidates.length) {
      candidates = game.items.filter((i) => i.type === "don");
    }

    if (!candidates.length) {
      ui.notifications?.warn?.("Aucun Don disponible trouvé dans le Sombre Héritage.");
      return null;
    }

    const selectOptions = candidates
      .map((d) => `<option value="${d.uuid}">${d.name}</option>`)
      .join("");

    const FormDataClass = foundry.applications.ux.FormDataExtended;
    const chosenUuid = await foundry.applications.api.DialogV2.wait({
      window: { title: "Choisir un Don d'Héritage", icon: "fa-solid fa-hand-sparkles" },
      content: `
        <form class="vb-dialog">
          <div class="form-group">
            <label>Don disponible (${heritageItem?.name ?? "Héritage"})</label>
            <div class="form-fields">
              <select name="donUuid">${selectOptions}</select>
            </div>
          </div>
        </form>
      `,
      buttons: [
        {
          action: "confirm",
          label: "Ajouter le Don",
          icon: "fa-solid fa-check",
          default: true,
          callback: (_ev, btn) => {
            const form = btn.form ?? btn.closest("form");
            return new FormDataClass(form).object.donUuid;
          },
        },
        {
          action: "cancel",
          label: "Annuler",
          icon: "fa-solid fa-xmark",
          callback: () => null,
        },
      ],
      rejectClose: false,
    });

    if (!chosenUuid) return null;
    return fromUuid(chosenUuid);
  }
  
  static async #onToggleEtat(_event, target) {
    if (!this.isEditable) return;
    const etatKey = target.dataset.etat;
    if (!etatKey) return;

    const etatLabels = {
      angoisse: "Angoisse : -1 sur Raison, Précision et Subterfuge.",
      epuisement: "Épuisement : -1 sur Force, Volonté et Influence.",
      honte: "Honte : vous ne pouvez pas utiliser votre Personnalité.",
      peur: "Peur : vous ne pouvez pas utiliser votre Formation.",
      confusion: "Confusion : vous ne pouvez pas utiliser vos Mobiles.",
      colere: "Colère : vous ne pouvez pas utiliser vos Liens.",
    };

    const current = Boolean(this.document.system.etats?.[etatKey]);
    if (current) {
      return this.document.update({ [`system.etats.${etatKey}`]: false });
    }

    const effectText = etatLabels[etatKey] ?? `État ${etatKey} activé.`;
    ui.notifications?.warn?.(`${this.document.name} — ${effectText}`);

    if (typeof this.document.applyState === "function") {
      return this.document.applyState(etatKey);
    }
    return this.document.update({ [`system.etats.${etatKey}`]: true });
  }

  static async #onCederPulsion(_event, _target) {
    if (!this.isEditable) return;

    const confirmed = await foundry.applications.api.DialogV2.confirm({
      window: { title: game.i18n.localize("VILEBORN.Paria.CederPulsion") },
      content: `<p>${game.i18n.format("VILEBORN.Dialog.CederPulsion.Content", {
        name: this.document.name,
      })}</p>`,
    });
    if (!confirmed) return;

    if (typeof this.document.system.cederPulsion === "function") {
      await this.document.system.cederPulsion();
    } else {
      await this.document.update({ "system.heritage.value": 0 });
      const donUpdates = this.document.items
        .filter((i) => i.type === "don" && i.system.coche)
        .map((d) => ({ _id: d.id, "system.coche": false }));
      if (donUpdates.length > 0) {
        await this.document.updateEmbeddedDocuments("Item", donUpdates);
      }
    }

    await foundry.documents.ChatMessage.create({
      speaker: foundry.documents.ChatMessage.getSpeaker({ actor: this.document }),
      content: `
        <div class="vileborn-chat-card vb-obscurity-card">
          <div class="vb-card-header">
            <h3 class="vb-card-title"><i class="fa-solid fa-moon"></i> ${game.i18n.localize("VILEBORN.Paria.CederPulsion")}</h3>
          </div>
          <div class="card-content">
            <strong>${this.document.name}</strong> cède à sa Pulsion et réinitialise ses cases de Sombre Héritage et de Dons.
          </div>
        </div>
      `,
    });
  }

  static async #onAddLien() {
    if (!this.isEditable) return;
    const liens = foundry.utils.deepClone(this.document.system.liens ?? []);
    liens.push({ nom: "", intensite: 4, coche: false, utilisationsActe: 0 });
    return this.document.update({ "system.liens": liens });
  }

  static async #onRemoveLien(_event, target) {
    if (!this.isEditable) return;
    const idx = Number(target.dataset.index);
    const liens = foundry.utils.deepClone(this.document.system.liens ?? []);
    if (Number.isNaN(idx) || !liens[idx]) return;
    liens.splice(idx, 1);
    return this.document.update({ "system.liens": liens });
  }

  static async #onAdjustLienIntensite(_event, target) {
    if (!this.isEditable) return;
    const idx = Number(target.dataset.index);
    const delta = Number(target.dataset.delta);
    const liens = foundry.utils.deepClone(this.document.system.liens ?? []);
    if (Number.isNaN(idx) || !liens[idx] || Number.isNaN(delta)) return;

    const current = Number(liens[idx].intensite ?? 4);
    const clamped = Math.max(4, Math.min(10, current + delta));
    if (clamped === current) return;

    liens[idx].intensite = clamped;
    return this.document.update({ "system.liens": liens });
  }

  static async #onCreateItem(_event, target) {
    if (!this.isEditable) return;
    const type = target.dataset.type;
    if (!type) return;

    const itemData = {
      name: game.i18n.format("VILEBORN.Item.New", {
        type: game.i18n.localize(`TYPES.Item.${type}`),
      }),
      type,
    };
    const [created] = await this.document.createEmbeddedDocuments("Item", [itemData]);
    created?.sheet?.render({ force: true });
  }

  static async #onEditItem(_event, target) {
    const itemId = target.closest("[data-item-id]")?.dataset.itemId;
    const item = this.document.items.get(itemId);
    item?.sheet?.render({ force: true, editable: this.isEditable });
  }

  static async #onDeleteItem(_event, target) {
    if (!this.isEditable) return;
    const itemId = target.closest("[data-item-id]")?.dataset.itemId;
    const item = this.document.items.get(itemId);
    if (!item) return;

    const confirmed = await foundry.applications.api.DialogV2.confirm({
      window: { title: game.i18n.localize("VILEBORN.Notifications.DeleteItemTitle") },
      content: `<p>${game.i18n.format("VILEBORN.Notifications.DeleteItemConfirm", {
        name: item.name,
      })}</p>`,
    });
    if (confirmed) {
      await item.delete();
    }
  }

  static async #onToggleItemCoche(_event, target) {
    if (!this.isEditable) return;
    const itemId = target.closest("[data-item-id]")?.dataset.itemId;
    const item = this.document.items.get(itemId);
    if (!item) return;

    const field = target.dataset.field ?? "coche";
    const current = Boolean(item.system?.[field]);
    return item.update({ [`system.${field}`]: !current });
  }

  static async #onChatItem(_event, target) {
    const itemId = target.closest("[data-item-id]")?.dataset.itemId;
    const item = this.document.items.get(itemId);
    if (!item) return;

    if (typeof item.toChatCard === "function") {
      return item.toChatCard();
    }

    return foundry.documents.ChatMessage.create({
      speaker: foundry.documents.ChatMessage.getSpeaker({ actor: this.document }),
      content: `
        <div class="vileborn-chat-card">
          <div class="vb-card-header">
            <h3 class="vb-card-title">${item.name}</h3>
            <span class="vb-difficulty-badge">${game.i18n.localize(`TYPES.Item.${item.type}`)}</span>
          </div>
          <div class="card-content">${item.system.description || ""}</div>
        </div>
      `,
    });
  }

  /* -------------------------------------------- */
  /* Assistant d'Intégration (Glisser-Déposer) */
  /* -------------------------------------------- */

  /** @override */
  async _onDropItem(event, item) {
    if (!this.actor.isOwner) return null;

    if (this.actor.uuid === item.parent?.uuid) {
      return super._onDropItem(event, item);
    }

    if (item.type === "origine" || item.type === "heritage") {
      return this.#handleCreationPackageDrop(item);
    }

    return super._onDropItem(event, item);
  }

  async #handleCreationPackageDrop(sourceItem) {
    const isOrigine = sourceItem.type === "origine";
    const packageKey = isOrigine ? "origine" : "heritage";
    const existing = this.actor.items.find((i) => i.type === sourceItem.type);

    if (existing) {
      const replace = await foundry.applications.api.DialogV2.confirm({
        window: { title: game.i18n.localize("VILEBORN.Wizard.ConfirmReplaceTitle") },
        content: `<p>${game.i18n.localize(
          isOrigine ? "VILEBORN.Wizard.ConfirmReplaceOrigine" : "VILEBORN.Wizard.ConfirmReplaceHeritage"
        )}</p>`,
      });
      if (!replace) return null;
    }

    const linkedUuids = isOrigine
      ? sourceItem.system.aptitudesDisponibles ?? []
      : sourceItem.system.donsDisponibles ?? [];

    const linkedDocs = (
      await Promise.all(linkedUuids.map((uuid) => fromUuid(uuid)))
    ).filter(Boolean);

    const approchesBonus = sourceItem.system.approchesBonus ?? [];
    const approchesLabels = approchesBonus.map((key) => ({
      key,
      label: game.i18n.localize(`VILEBORN.Approches.${key}`),
      currentDie: this.actor.system.approches?.[key]?.value ?? 6,
    }));

    const templatePath = isOrigine
      ? "systems/vileborn/templates/dialogs/wizard-origine.hbs"
      : "systems/vileborn/templates/dialogs/wizard-heritage.hbs";

    const content = await foundry.applications.handlebars.renderTemplate(templatePath, {
      item: sourceItem,
      approches: approchesLabels,
      linkedDocs,
      suggestionsPersonnalite: sourceItem.system.suggestionsPersonnalite ?? [],
      suggestionsFormation: sourceItem.system.suggestionsFormation ?? [],
      pulsion: sourceItem.system.pulsion ?? null,
    });

    const FormDataClass = foundry.applications.ux.FormDataExtended;
    const selections = await foundry.applications.api.DialogV2.wait({
      classes: ["vileborn", "vb-dialog", "vb-wizard-dialog-window"],
      window: {
        title: game.i18n.format(
          isOrigine ? "VILEBORN.Wizard.OrigineTitle" : "VILEBORN.Wizard.HeritageTitle",
          { name: sourceItem.name }
        ),
        icon: isOrigine ? "fa-solid fa-compass" : "fa-solid fa-moon",
      },
      position: { width: 540, height: 620 },
      content,
      buttons: [
        {
          action: "apply",
          label: game.i18n.localize("VILEBORN.Wizard.Apply"),
          icon: "fa-solid fa-check",
          default: true,
          callback: (_event, button) => {
            const form = button.form ?? button.closest("form");
            return foundry.utils.expandObject(new FormDataClass(form).object);
          },
        },
        {
          action: "cancel",
          label: game.i18n.localize("Cancel"),
          icon: "fa-solid fa-xmark",
          callback: () => null,
        },
      ],
      rejectClose: false,
    });

    if (!selections) return null;

    const createdTraitsFlags = foundry.utils.deepClone(
      this.actor.getFlag("vileborn", "createdTraits") ?? { origine: {}, heritage: {} }
    );

    if (existing) {
      const idsToDelete = [existing.id];
      const resetUpdates = {};

      // Retirer d'un cran uniquement les approches bonus de l'élément remplacé
      const oldBonusApproches = existing.system?.approchesBonus ?? existing.system?.approches ?? [];
      const stepDown = { 10: 8, 8: 6, 6: 6 };
      for (const appKey of oldBonusApproches) {
        const currentDie = Number(this.actor.system?.approches?.[appKey]?.value ?? 6);
        resetUpdates[`system.approches.${appKey}.value`] = stepDown[currentDie] ?? 6;
      }

      // Supprimer uniquement les items liés à l'élément remplacé (sans toucher à l'autre élément)
      if (isOrigine) {
        const oldAptUuids = new Set(existing.system?.aptitudesDisponibles ?? []);
        for (const it of this.actor.items) {
          const sourceUuid = it.flags?.core?.sourceId ?? it._stats?.compendiumSource;
          if (
            it.type === "aptitude" &&
            ((sourceUuid && oldAptUuids.has(sourceUuid)) ||
              it.system?.origineParente === existing.name ||
              it.system?.origine === existing.name)
          ) {
            idsToDelete.push(it.id);
          }
        }
      } else {
        const oldDonUuids = new Set(existing.system?.donsDisponibles ?? []);
        const oldDonNames = new Set(
          (
            await Promise.all(
              (existing.system?.donsDisponibles ?? []).map((uuid) => fromUuid(uuid))
            )
          )
            .filter(Boolean)
            .map((d) => d.name)
        );

        for (const it of this.actor.items) {
          const sourceUuid = it.flags?.core?.sourceId ?? it._stats?.compendiumSource;
          const matchesDon =
            it.type === "don" &&
            ((sourceUuid && oldDonUuids.has(sourceUuid)) ||
              it.system?.heritageParent === existing.name ||
              it.system?.heritageOrigine === existing.name ||
              it.system?.heritage === existing.name ||
              oldDonNames.has(it.name));

          const matchesPulsion =
            it.type === "pulsion" &&
            (it.system?.heritageOrigine === existing.name ||
              it.system?.heritageParent === existing.name);

          if (matchesDon || matchesPulsion) {
            idsToDelete.push(it.id);
          }
        }
        resetUpdates["system.heritage.value"] = 0;
      }

      // Vider uniquement les traits associés à l'élément remplacé (en préservant ceux de l'autre choix)
      const previousPkgTraits = createdTraitsFlags[packageKey] ?? {};
      const persoList = foundry.utils.deepClone(this.actor.system?.traits?.personnalite ?? []);
      const formList = foundry.utils.deepClone(this.actor.system?.traits?.formation ?? []);

      if (previousPkgTraits.personnalite) {
        const { index, label } = previousPkgTraits.personnalite;
        if (typeof index === "number" && persoList[index] && (!label || persoList[index].label === label)) {
          persoList[index] = { label: "", bloque: false };
          resetUpdates["system.traits.personnalite"] = persoList;
        }
      }

      if (previousPkgTraits.formation) {
        const { index, label } = previousPkgTraits.formation;
        if (typeof index === "number" && formList[index] && (!label || formList[index].label === label)) {
          formList[index] = { label: "", bloque: false };
          resetUpdates["system.traits.formation"] = formList;
        }
      }

      createdTraitsFlags[packageKey] = {};

      if (Object.keys(resetUpdates).length > 0) {
        await this.actor.update(resetUpdates);
      }
      await this.actor.deleteEmbeddedDocuments("Item", idsToDelete);
    }

    const actorUpdates = {};

    if (selections.applyApproches) {
      const stepUp = { 6: 8, 8: 10, 10: 10 };
      const chosenApproches = Array.isArray(selections.approches)
        ? selections.approches
        : approchesBonus;

      for (const appKey of chosenApproches) {
        const current = this.actor.system.approches?.[appKey]?.value ?? 6;
        actorUpdates[`system.approches.${appKey}.value`] = stepUp[current] ?? 8;
      }
    }

    if (selections.traitPersonnalite) {
      const cleanPerso = selections.traitPersonnalite.trim();
      const persoList = foundry.utils.deepClone(
        actorUpdates["system.traits.personnalite"] ?? this.actor.system.traits?.personnalite ?? []
      );
      let targetIdx = persoList.findIndex((t) => !t.label);
      if (targetIdx !== -1) {
        persoList[targetIdx].label = cleanPerso;
      } else if (persoList.length < 5) {
        targetIdx = persoList.length;
        persoList.push({ label: cleanPerso, bloque: false });
      }
      if (targetIdx !== -1) {
        actorUpdates["system.traits.personnalite"] = persoList;
        createdTraitsFlags[packageKey].personnalite = { index: targetIdx, label: cleanPerso };
      }
    }

    if (selections.traitFormation) {
      const cleanForm = selections.traitFormation.trim();
      const formList = foundry.utils.deepClone(
        actorUpdates["system.traits.formation"] ?? this.actor.system.traits?.formation ?? []
      );
      let targetIdx = formList.findIndex((t) => !t.label);
      if (targetIdx !== -1) {
        formList[targetIdx].label = cleanForm;
      } else if (formList.length < 5) {
        targetIdx = formList.length;
        formList.push({ label: cleanForm, bloque: false });
      }
      if (targetIdx !== -1) {
        actorUpdates["system.traits.formation"] = formList;
        createdTraitsFlags[packageKey].formation = { index: targetIdx, label: cleanForm };
      }
    }

    actorUpdates["flags.vileborn.createdTraits"] = createdTraitsFlags;

    if (Object.keys(actorUpdates).length > 0) {
      await this.actor.update(actorUpdates);
    }

    const itemsToCreate = [
      game.items.fromCompendium(sourceItem, { clearFolder: true }),
    ];

    if (selections.selectedCapacityUuid) {
      const capDoc = await fromUuid(selections.selectedCapacityUuid);
      if (capDoc) {
        itemsToCreate.push(game.items.fromCompendium(capDoc, { clearFolder: true }));
      }
    }

    if (!isOrigine && sourceItem.system.pulsion?.resume) {
      itemsToCreate.push({
        name: sourceItem.system.pulsion.resume,
        type: "pulsion",
        img: sourceItem.img,
        system: {
          heritageOrigine: sourceItem.name,
          description: sourceItem.system.pulsion.description ?? "",
        },
      });
    }

    const created = await this.actor.createEmbeddedDocuments("Item", itemsToCreate);
    return created[0] ?? null;
  }
}