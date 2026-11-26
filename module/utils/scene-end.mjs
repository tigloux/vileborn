/**
 * module/utils/scene-end.mjs
 * Utilitaire MJ de fin de scène (Foundry VTT V14).
 * Permet de clôturer la scène en cours :
 *  - Sort de l'état Hors jeu les Parias éligibles (conserve Blessures et États).
 *  - Désactive / supprime les ActiveEffects temporaires marqués jusqu'à la fin de la scène.
 *  - Propose de réinitialiser les pistes de Défis résolus et publie un récapitulatif dans le Chat.
 */

/**
 * Exécute la clôture de scène après confirmation du MJ via DialogV2.
 * @returns {Promise<void>}
 */
export async function runEndOfSceneCleanup() {
  if (!game.user.isGM) return;

  // Identification des Parias actifs sur la scène courante (ou à défaut dans le monde)
  const scenePariaActors = (canvas.scene?.tokens ?? [])
    .map((t) => t.actor)
    .filter((a) => a && a.type === "paria");
  const uniqueSceneParias = Array.from(new Map(scenePariaActors.map((a) => [a.id, a])).values());
  const parias = uniqueSceneParias.length > 0
    ? uniqueSceneParias
    : game.actors.filter((a) => a.type === "paria");

  // Identification des Défis présents sur la scène ou ayant une progression active
  const sceneDefis = (canvas.scene?.tokens ?? [])
    .map((t) => t.actor)
    .filter((a) => a && a.type === "defi");
  const activeDefis = Array.from(
    new Map(
      [...sceneDefis, ...game.actors.filter((a) => a.type === "defi" && a.system.progression?.value > 0)].map((d) => [d.id, d])
    ).values()
  );

  let resetDefisChecked = activeDefis.length > 0;

  const confirmed = await foundry.applications.api.DialogV2.confirm({
    window: {
      title: "Fin de Scène — Vileborn",
      icon: "fa-solid fa-hourglass-end",
    },
    content: `
      <div class="vb-dialog">
        <p>Voulez-vous clôturer la scène en cours pour <strong>${parias.length}</strong> Paria(s) ?</p>
        <ul>
          <li>Retire le statut <strong>Hors jeu</strong> (conserve les Blessures et États existants).</li>
          <li>Supprime les effets actifs temporaires <em>« jusqu'à la fin de la scène »</em>.</li>
        </ul>
        ${
          activeDefis.length > 0
            ? `<div class="form-group">
                <label class="vb-checkbox-label">
                  <input type="checkbox" name="resetDefis" checked />
                  <span>Réinitialiser les pistes des Défis résolus / actifs (${activeDefis.length})</span>
                </label>
              </div>`
            : ""
        }
      </div>
    `,
    yes: {
      callback: (_event, button) => {
        const dialogEl = button.closest("dialog") ?? button.form;
        const checkbox = dialogEl?.querySelector('input[name="resetDefis"]');
        if (checkbox) resetDefisChecked = checkbox.checked;
        return true;
      },
    },
    modal: true,
  });

  if (!confirmed) return;

  const revivedNames = [];
  let dissipatedEffectsCount = 0;

  for (const paria of parias) {
    // 1. Revenir en jeu (efface uniquement horsJeu et retire le statut token horsJeu)
    if (paria.system.blessures?.horsJeu) {
      await paria.update({ "system.blessures.horsJeu": false });
      if (typeof paria.toggleStatusEffect === "function") {
        await paria.toggleStatusEffect("horsJeu", { active: false });
      }
      revivedNames.push(paria.name);
    }

    // 2. Suppression des ActiveEffects marqués "fin de scène"
    const sceneEffects = paria.effects.filter(
      (e) =>
        e.getFlag("vileborn", "endOfScene") === true ||
        e.getFlag("vileborn", "duration") === "scene"
    );

    if (sceneEffects.length > 0) {
      const delayedStates = sceneEffects
        .map((e) => e.getFlag("vileborn", "onExpireState"))
        .filter(Boolean);

      await paria.deleteEmbeddedDocuments(
        "ActiveEffect",
        sceneEffects.map((e) => e.id)
      );
      dissipatedEffectsCount += sceneEffects.length;

      // Applique les contrecoups différés de fin de scène (ex. Épuisement après Mixture d'ombréchine)
      for (const stateKey of delayedStates) {
        if (typeof paria.applyState === "function") {
          await paria.applyState(stateKey);
        }
      }
    }
  }

  // 3. Réinitialisation optionnelle des pistes de Défis
  const resetDefisNames = [];
  if (resetDefisChecked && activeDefis.length > 0) {
    for (const defi of activeDefis) {
      const updatedTriggers = foundry.utils.deepClone(defi.system.declencheurs ?? []).map((t) => ({
        ...t,
        declenche: false,
      }));
      await defi.update({
        "system.progression.value": 0,
        "system.declencheurs": updatedTriggers,
      });
      resetDefisNames.push(defi.name);
    }
  }

  // 4. Publication du message récapitulatif dans le Chat
  const revivedSummary = revivedNames.length
    ? `<p>Parias revenus en jeu : <strong>${revivedNames.join(", ")}</strong>.</p>`
    : `<p>Tous les Parias étaient déjà en jeu.</p>`;

  const effectsSummary =
    dissipatedEffectsCount > 0
      ? `<p>Effets temporaires de scène dissipés : <strong>${dissipatedEffectsCount}</strong>.</p>`
      : `<p>Aucun effet temporaire de scène actif.</p>`;

  const defisSummary = resetDefisNames.length
    ? `<p>Pistes de Défis réinitialisées : <strong>${resetDefisNames.join(", ")}</strong>.</p>`
    : "";

  await foundry.documents.ChatMessage.create({
    speaker: { alias: "L'Obscurité" },
    content: `
      <div class="vileborn-chat-card vb-scene-end-card">
        <div class="vb-card-header">
          <h3 class="vb-card-title"><i class="fa-solid fa-hourglass-end"></i> Fin de la Scène</h3>
        </div>
        <div class="card-content">
          ${effectsSummary}
          ${revivedSummary}
          ${defisSummary}
        </div>
      </div>
    `,
  });

  ui.notifications.info(game.i18n.localize("VILEBORN.Notifications.EndOfScene"));
}

/**
 * Enregistrement du bouton MJ dans la barre d'outils `tokens` de SceneControls (API V14).
 */
export function registerVilebornSceneControls() {
  Hooks.on("getSceneControlButtons", (controls) => {
    if (!game.user.isGM || !controls.tokens?.tools) return;

    controls.tokens.tools.vilebornEndScene = {
      name: "vilebornEndScene",
      title: "Clôturer la Scène (Vileborn)",
      icon: "fa-solid fa-hourglass-end",
      button: true,
      visible: game.user.isGM,
      onChange: () => runEndOfSceneCleanup(),
    };
  });
}