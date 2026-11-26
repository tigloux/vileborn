/**
 * module/documents/actor.mjs
 * Gestion automatisée des États, Blessures, du seuil Hors Jeu et de la progression des Défis (Foundry VTT V14).
 */
export const VILEBORN_STATES = Object.freeze({
  angoisse: {
    label: "Angoisse",
    img: "icons/svg/terror.svg",
    changes: [
      { key: "system.modificateurs.raison", type: "add", value: "-1" },
      { key: "system.modificateurs.precision", type: "add", value: "-1" },
      { key: "system.modificateurs.subterfuge", type: "add", value: "-1" },
    ],
  },
  epuisement: {
    label: "Épuisement",
    img: "icons/svg/unconscious.svg",
    changes: [
      { key: "system.modificateurs.force", type: "add", value: "-1" },
      { key: "system.modificateurs.volonte", type: "add", value: "-1" },
      { key: "system.modificateurs.influence", type: "add", value: "-1" },
    ],
  },
  honte: {
    label: "Honte",
    img: "icons/svg/downgrade.svg",
    changes: [
      { key: "system.blocages.personnalite", type: "override", value: "true" },
    ],
  },
  peur: {
    label: "Peur",
    img: "icons/svg/fear.svg",
    changes: [
      { key: "system.blocages.formation", type: "override", value: "true" },
    ],
  },
  confusion: {
    label: "Confusion",
    img: "icons/svg/daze.svg",
    changes: [
      { key: "system.blocages.mobiles", type: "override", value: "true" },
    ],
  },
  colere: {
    label: "Colère",
    img: "icons/svg/rage.svg",
    changes: [
      { key: "system.blocages.liens", type: "override", value: "true" },
    ],
  },
});

export class VilebornActor extends foundry.documents.Actor {
  /**
   * Applique un état au Paria en gérant automatiquement la règle de cumul :
   * subir un état déjà coché inflige +1 Blessure à la place.
   * @param {string} stateKey - Clé parmi VILEBORN_STATES
   * @returns {Promise<this|undefined>}
   */
  async applyState(stateKey) {
    if (this.type !== "paria" || !(stateKey in VILEBORN_STATES)) return;
    const isAlreadyActive = Boolean(this.system.etats?.[stateKey]);

    if (isAlreadyActive) {
      await foundry.documents.ChatMessage.create({
        speaker: foundry.documents.ChatMessage.getSpeaker({ actor: this }),
        content: `<p><strong>${this.name}</strong> subit à nouveau <em>${VILEBORN_STATES[stateKey].label}</em> : l'état est déjà actif et se convertit en <strong>+1 Blessure</strong> !</p>`,
      });
      return this.applyWound(1);
    }

    return this.update({ [`system.etats.${stateKey}`]: true });
  }

  /**
   * Inflige une ou plusieurs blessures en déclenchant la bascule Hors Jeu à la 4e blessure.
   * @param {number} [amount=1]
   * @returns {Promise<this|undefined>}
   */
  async applyWound(amount = 1) {
    if (this.type !== "paria" || amount <= 0) return;
    const currentWounds = Number(this.system.blessures?.value ?? 0);
    const total = currentWounds + amount;

    if (total >= 4) {
      return this.update({
        "system.blessures.value": 3,
        "system.blessures.horsJeu": true,
      });
    }
    return this.update({ "system.blessures.value": total });
  }

  /**
   * Avance la piste de progression d'un Défi / Nuisible de `steps` cases (défaut : 1)
   * et publie les cartes d'alerte des Déclencheurs franchis pour la première fois.
   * @param {number} [steps=1]
   * @returns {Promise<{ newValue: number, max: number, triggered: Array<object>, completed: boolean }|null>}
   */
  async advanceDefiProgression(steps = 1) {
    if (this.type !== "defi" || steps <= 0) return null;

    const currentVal = Number(this.system.progression?.value ?? 0);
    const maxVal = Number(this.system.progression?.max ?? 6);
    const nextVal = Math.min(maxVal, currentVal + steps);

    const declencheurs = foundry.utils.deepClone(this.system.declencheurs ?? []);
    const triggeredNow = [];

    for (const trig of declencheurs) {
      if (Number(trig.caseNumero) <= nextVal && !trig.declenche) {
        trig.declenche = true;
        triggeredNow.push(trig);
      }
    }

    await this.update({
      "system.progression.value": nextVal,
      "system.declencheurs": declencheurs,
    });

    for (const trig of triggeredNow) {
      await foundry.documents.ChatMessage.create({
        speaker: foundry.documents.ChatMessage.getSpeaker({ actor: this }),
        content: `
          <div class="vileborn-chat-card vb-trigger-card">
            <header class="card-header">
              <h3><i class="fa-solid fa-skull"></i> ${game.i18n.format("VILEBORN.Notifications.TriggerActivated", {
                case: trig.caseNumero,
                name: this.name,
              })}</h3>
              ${trig.titre ? `<span class="vb-difficulty-badge">${trig.titre}</span>` : ""}
            </header>
            <div class="card-content">${trig.effet || ""}</div>
          </div>
        `,
      });
    }

    return {
      newValue: nextVal,
      max: maxVal,
      triggered: triggeredNow,
      completed: nextVal >= maxVal,
    };
  }

  /** @override */
  async _preUpdate(changed, options, user) {
    const allowed = await super._preUpdate(changed, options, user);
    if (allowed === false) return false;

    if (this.type === "paria") {
      // 1. Conversion automatique d'un État déjà actif en +1 Blessure lors d'une mise à jour directe
      const etatsChanged = foundry.utils.getProperty(changed, "system.etats");
      let extraWoundsFromDuplicateStates = 0;

      if (etatsChanged && typeof etatsChanged === "object") {
        for (const [stateKey, nextVal] of Object.entries(etatsChanged)) {
          if (nextVal === true && Boolean(this.system.etats?.[stateKey])) {
            extraWoundsFromDuplicateStates += 1;
          }
        }
      }

      // 2. Calcul du total de blessures et bascule automatique Hors Jeu à la 4e blessure
      const rawIncomingWounds = foundry.utils.getProperty(changed, "system.blessures.value");
      const baseWounds = typeof rawIncomingWounds === "number"
        ? rawIncomingWounds
        : Number(this.system.blessures?.value ?? 0);
      const totalWounds = baseWounds + extraWoundsFromDuplicateStates;

      if (totalWounds >= 4) {
        foundry.utils.setProperty(changed, "system.blessures.value", 3);
        foundry.utils.setProperty(changed, "system.blessures.horsJeu", true);
      } else if (extraWoundsFromDuplicateStates > 0) {
        foundry.utils.setProperty(changed, "system.blessures.value", totalWounds);
      }
    }
  }

  /** @override */
  _onUpdate(changed, options, userId) {
    super._onUpdate(changed, options, userId);
    if (this.type !== "paria" || game.user.id !== userId) return;

    // 1. Synchronisation du statut Token "Hors jeu" (overlay sur le Canvas)
    const horsJeuChanged = foundry.utils.getProperty(changed, "system.blessures.horsJeu");
    if (typeof horsJeuChanged === "boolean") {
      this.toggleStatusEffect("horsJeu", { active: horsJeuChanged, overlay: true });
      if (horsJeuChanged) {
        ui.notifications?.warn(
          game.i18n.format("VILEBORN.Notifications.HorsJeu", { name: this.name })
        );
      }
    }

    // 2. Synchronisation des ActiveEffects et statuts pour chacun des 6 États
    const etatsChanged = foundry.utils.getProperty(changed, "system.etats");
    if (etatsChanged) {
      for (const [stateKey, isActive] of Object.entries(etatsChanged)) {
        if (typeof isActive === "boolean" && stateKey in VILEBORN_STATES) {
          this._syncStateEffect(stateKey, isActive);
        }
      }
    }
  }

  /**
   * Active ou supprime l'ActiveEffect associé à un État de Paria.
   * @param {string} stateKey
   * @param {boolean} active
   * @protected
   */
  async _syncStateEffect(stateKey, active) {
    const def = VILEBORN_STATES[stateKey];
    if (!def) return;

    await this.toggleStatusEffect(stateKey, { active });

    const existing = this.effects.find((e) => e.statuses?.has(stateKey));
    if (active && !existing) {
      await this.createEmbeddedDocuments("ActiveEffect", [
        {
          name: def.label,
          img: def.img,
          statuses: [stateKey],
          changes: def.changes,
          flags: { vileborn: { isStateEffect: true } },
        },
      ]);
    } else if (!active && existing) {
      await existing.delete();
    }
  }
}