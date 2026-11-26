const { DialogV2 } = foundry.applications.api;
const { FormDataExtended } = foundry.applications.ux;
const { renderTemplate } = foundry.applications.handlebars;
const { ChatMessage } = foundry.documents;

/**
 * Seuils officiels de Difficulté de Vileborn.
 */
export const DIFFICULTY_LEVELS = Object.freeze({
  easy: 4,     // Facile
  normal: 5,   // Normale
  hard: 6,     // Difficile
  veryHard: 7, // Très difficile
});

/**
 * Paliers d'Intensité de l'Obscurité (1d12) selon le nombre de cases d'Héritage cochées.
 */
export const OBSCURITY_INTENSITY_THRESHOLDS = Object.freeze({
  1: 9, // 1 case cochée (Faible) -> 9+
  2: 6, // 2 cases cochées (Normale) -> 6+
  3: 3, // 3 cases cochées (Forte) -> 3+
});

const APPROACH_KEYS = Object.freeze([
  "force",
  "volonte",
  "influence",
  "raison",
  "precision",
  "subterfuge",
]);

const ANGOISSE_APPROACHES = new Set(["raison", "precision", "subterfuge"]);
const EPUISEMENT_APPROACHES = new Set(["force", "volonte", "influence"]);

function getApproachLabel(approachKey) {
  if (!approachKey) return "";
  const capitalized = approachKey.charAt(0).toUpperCase() + approachKey.slice(1);
  const i18nKey = `VILEBORN.Approches.${capitalized}`;
  if (game.i18n?.has?.(i18nKey)) return game.i18n.localize(i18nKey);
  const fallbackKey = `VILEBORN.Approaches.${approachKey}`;
  if (game.i18n?.has?.(fallbackKey)) return game.i18n.localize(fallbackKey);
  return capitalized;
}

function resolveActorDieSize(actor, approachKey) {
  if (!actor?.system?.approches) return 6;
  const raw = actor.system.approches[approachKey]?.value ?? actor.system.approches[approachKey];
  if (typeof raw === "string") {
    const parsed = Number(raw.replace(/^d/i, ""));
    if ([6, 8, 10].includes(parsed)) return parsed;
  }
  const num = Number(raw);
  return [6, 8, 10].includes(num) ? num : 6;
}

function resolveCurrentHeritageCount(actor) {
  const heritage = actor?.system?.heritage ?? actor?.system?.sombreHeritage ?? {};
  if (typeof heritage.value === "number") {
    return Math.max(0, Math.min(3, heritage.value));
  }
  if (typeof heritage.casesCochees === "number") {
    return Math.max(0, Math.min(3, heritage.casesCochees));
  }
  if (Array.isArray(heritage.cases)) {
    return Math.max(0, Math.min(3, heritage.cases.filter(Boolean).length));
  }
  return 0;
}

/**
 * Résout le premier Token ciblé de type `defi` (Nuisible ou Défi).
 * @param {Token|Actor|null} [explicitTarget=null]
 * @returns {{ token: Token|null, actor: Actor|null, tokenUuid: string|null, actorUuid: string|null }|null}
 */
export function resolveTargetedDefi(explicitTarget = null) {
  let token = null;
  let actor = null;

  if (explicitTarget) {
    if (explicitTarget.documentName === "Actor" || explicitTarget instanceof foundry.documents.Actor) {
      actor = explicitTarget;
    } else if (explicitTarget.actor) {
      token = explicitTarget;
      actor = explicitTarget.actor;
    }
  } else if (game.user?.targets?.size > 0) {
    for (const t of game.user.targets) {
      if (t.actor?.type === "defi") {
        token = t;
        actor = t.actor;
        break;
      }
    }
  }

  if (!actor || actor.type !== "defi") return null;

  return {
    token,
    actor,
    tokenUuid: token?.document?.uuid ?? null,
    actorUuid: actor.uuid ?? null,
  };
}

/**
 * Évalue la table du Dé d'Obscurité (1d12) d'un Nuisible pour un résultat brut donné.
 * @param {Actor|null} defiActor
 * @param {number} d12Raw
 * @returns {{ label: string, effet: string, seuilMin: number, seuilMax: number }|null}
 */
function resolveNuisibleObscurityEffect(defiActor, d12Raw) {
  if (!defiActor || defiActor.type !== "defi" || !defiActor.system?.estNuisible) return null;
  const paliers = [...(defiActor.system.paliersObscurite ?? [])].sort(
    (a, b) => Number(b.seuilMin) - Number(a.seuilMin)
  );
  const matched = paliers.find(
    (p) => d12Raw >= Number(p.seuilMin) && d12Raw <= Number(p.seuilMax)
  );
  if (!matched) return null;
  return {
    label: matched.label ?? `${matched.seuilMin}-${matched.seuilMax}`,
    effet: matched.effet ?? "",
    seuilMin: Number(matched.seuilMin),
    seuilMax: Number(matched.seuilMax),
  };
}

export function evaluateActorStateAlerts(actor, approachKey = "") {
  const alerts = [];
  let stateModifier = 0;

  if (!actor) {
    return {
      alerts,
      stateModifier: 0,
      blocksPersonality: false,
      blocksTraining: false,
      hasAngoisse: false,
      hasEpuisement: false,
      hasHonte: false,
      hasPeur: false,
    };
  }

  const etats = actor.system?.etats ?? {};
  const hasState = (key) => Boolean(etats[key]?.actif ?? etats[key] ?? actor.statuses?.has?.(key));

  const hasAngoisse = hasState("angoisse");
  const hasEpuisement = hasState("epuisement");
  const hasHonte = hasState("honte");
  const hasPeur = hasState("peur");

  const blocksPersonality = hasHonte || Boolean(actor.system?.blocages?.personnalite);
  const blocksTraining = hasPeur || Boolean(actor.system?.blocages?.formation);

  if (hasAngoisse && ANGOISSE_APPROACHES.has(approachKey)) {
    stateModifier -= 1;
    alerts.push({
      type: "angoisse",
      severity: "warning",
      label: game.i18n?.has?.("VILEBORN.Rolls.Alerts.Angoisse")
        ? game.i18n.format("VILEBORN.Rolls.Alerts.Angoisse", { approach: getApproachLabel(approachKey) })
        : `Angoisse active : malus de -1 appliqué sur ${getApproachLabel(approachKey)} (Raison, Précision, Subterfuge).`,
    });
  }

  if (hasEpuisement && EPUISEMENT_APPROACHES.has(approachKey)) {
    stateModifier -= 1;
    alerts.push({
      type: "epuisement",
      severity: "warning",
      label: game.i18n?.has?.("VILEBORN.Rolls.Alerts.Epuisement")
        ? game.i18n.format("VILEBORN.Rolls.Alerts.Epuisement", { approach: getApproachLabel(approachKey) })
        : `Épuisement actif : malus de -1 appliqué sur ${getApproachLabel(approachKey)} (Force, Volonté, Influence).`,
    });
  }

  if (blocksPersonality) {
    alerts.push({
      type: "honte",
      severity: "danger",
      label: game.i18n?.has?.("VILEBORN.Rolls.Alerts.Honte")
        ? game.i18n.localize("VILEBORN.Rolls.Alerts.Honte")
        : "État Honte actif : l'ajout d'un dé de Personnalité est bloqué.",
    });
  }

  if (blocksTraining) {
    alerts.push({
      type: "peur",
      severity: "danger",
      label: game.i18n?.has?.("VILEBORN.Rolls.Alerts.Peur")
        ? game.i18n.localize("VILEBORN.Rolls.Alerts.Peur")
        : "État Peur actif : l'ajout d'un dé de Formation est bloqué.",
    });
  }

  return {
    alerts,
    stateModifier,
    blocksPersonality,
    blocksTraining,
    hasAngoisse,
    hasEpuisement,
    hasHonte,
    hasPeur,
  };
}

export function getObscurityIntensityThreshold(heritageBoxes = 1) {
  const clamped = Math.max(1, Math.min(3, Number(heritageBoxes) || 1));
  return OBSCURITY_INTENSITY_THRESHOLDS[clamped];
}

/**
 * Calcule l'issue officielle Vileborn à partir du MEILLEUR dé conservé parmi toute la réserve.
 * @param {Array<object>} dice
 * @param {object|null} obscurityDice
 * @param {number} difficulty
 * @param {boolean} [obscurityCountsForPlayer=false] - True uniquement lors de l'exploration du Sombre Héritage
 */
function computeRollSummary(dice, obscurityDice, difficulty, obscurityCountsForPlayer = false) {
  const candidates = dice.map((d) => ({
    kind: "pool",
    index: d.index,
    adjusted: d.adjusted,
    source: d.source,
  }));

  // Le 1d12 ne joue pour le Paria QUE lorsqu'il explore son Sombre Héritage (pas juste face à un Nuisible)
  if (obscurityDice && obscurityCountsForPlayer) {
    candidates.push({
      kind: "obscurity",
      index: -1,
      adjusted: obscurityDice.adjusted,
      source: "Obscurité (1d12)",
    });
  }

  let bestCandidate = candidates[0] ?? { kind: "pool", index: 0, adjusted: 0, source: "Approche" };
  for (const c of candidates) {
    if (c.adjusted > bestCandidate.adjusted) {
      bestCandidate = c;
    }
  }

  const bestValue = bestCandidate.adjusted;
  const bestSource = bestCandidate.source;

  // Complications liées uniquement au résultat de l'action face à la Difficulté
  let successesCount = 0;
  let complicationsCount = 0;
  let outcomeType = "failure";

  if (bestValue > difficulty) {
    successesCount = 1;
    complicationsCount = 0;
    outcomeType = "fullSuccess";
  } else if (bestValue === difficulty) {
    successesCount = 1;
    complicationsCount = 1;
    outcomeType = "mixedSuccess";
  } else {
    successesCount = 0;
    complicationsCount = 1;
    outcomeType = "failure";
  }

  const annotatedDice = dice.map((d) => {
    const isKept = bestCandidate.kind === "pool" && d.index === bestCandidate.index;
    return {
      ...d,
      isKept,
      isDiscardedInPool: !isKept,
      isSuccess: d.adjusted > difficulty,
      isMixed: d.adjusted === difficulty,
      isComplication: d.adjusted < difficulty,
    };
  });

  // La Complication d'Obscurité reste suivie séparément sans gonfler complicationsCount
  let obscurityComplication = false;
  let annotatedObscurity = null;
  if (obscurityDice) {
    const isKept = obscurityCountsForPlayer && bestCandidate.kind === "obscurity";
    if (obscurityDice.isObscurityComplication) {
      obscurityComplication = true;
    }
    annotatedObscurity = {
      ...obscurityDice,
      isKept,
      isSuccess: obscurityCountsForPlayer && obscurityDice.adjusted > difficulty,
      isMixed: obscurityCountsForPlayer && obscurityDice.adjusted === difficulty,
      isComplication: obscurityCountsForPlayer && obscurityDice.adjusted < difficulty,
    };
  }

  return {
    dice: annotatedDice,
    obscurityDice: annotatedObscurity,
    bestValue,
    bestSource,
    successesCount,
    complicationsCount,
    obscurityComplication,
    outcomeType,
  };
}

/**
 * Évalue de manière asynchrone un jet Vileborn (avec gestion du Défi / Nuisible ciblé).
 */
export async function evaluateVilebornRoll(config = {}) {
  const actor = config.actor ?? null;
  const rollType = config.rollType === "reaction" ? "reaction" : "test";
  const approach = APPROACH_KEYS.includes(config.approach) ? config.approach : "force";
  const resolvedDieSize = Number(config.dieSize) || resolveActorDieSize(actor, approach);
  const dieSize = [6, 8, 10].includes(resolvedDieSize) ? resolvedDieSize : 6;
  const difficulty = Math.max(1, Number(config.difficulty) || DIFFICULTY_LEVELS.normal);
  const advantageState = ["advantage", "disadvantage"].includes(config.advantageState)
    ? config.advantageState
    : "normal";

  // Distinction entre Exploration du Sombre Héritage et Nuisible ciblé
  const exploreHeritage = rollType === "test" && Boolean(config.isObscure);
  const targetInfo = resolveTargetedDefi(config.target ?? null);
  const targetActor = targetInfo?.actor ?? null;
  const isNuisibleTarget = Boolean(targetActor?.system?.estNuisible);

  // Règle de non-cumul : on ne lance le 1d12 qu'une seule fois même si Exploration + Nuisible !
  const rollObscurityDie = exploreHeritage || (rollType === "test" && isNuisibleTarget);

  const actorCount = resolveCurrentHeritageCount(actor);
  const heritageBoxes = Math.max(1, Math.min(3, Number(config.heritageBoxes) || actorCount || 1));
  const manualMod = Number(config.manualMod) || 0;

  const stateEval = evaluateActorStateAlerts(actor, approach);
  const totalMod = stateEval.stateModifier + manualMod;

  const canUsePersonality = rollType === "test" && !stateEval.blocksPersonality && Boolean(config.usePersonality);
  const canUseTraining = rollType === "test" && !stateEval.blocksTraining && Boolean(config.useTraining);

  // 1. Constitution de la réserve de dés
  let formula = `1d${dieSize}`;
  if (rollType === "test") {
    const diceCount = 1 + (canUsePersonality ? 1 : 0) + (canUseTraining ? 1 : 0);
    formula = `${diceCount}d${dieSize}`;
  } else if (rollType === "reaction") {
    if (advantageState === "advantage") {
      formula = `2d${dieSize}kh1`;
    } else if (advantageState === "disadvantage") {
      formula = `2d${dieSize}kl1`;
    } else {
      formula = `1d${dieSize}`;
    }
  }

  const approachRoll = new Roll(formula);
  await approachRoll.evaluate();

  const dieTerm = approachRoll.dice?.[0];
  const rawResults = dieTerm?.results ?? [];

  const activeDice = rawResults
    .filter((r) => r.active !== false)
    .map((r, index) => {
      const raw = Number(r.result) || 0;
      const adjusted = Math.max(1, raw + totalMod);

      let source = "Approche";
      if (rollType === "test") {
        if (index === 1 && canUsePersonality) {
          source = "Personnalité";
        } else if (
          (index === 2 && canUsePersonality && canUseTraining) ||
          (index === 1 && !canUsePersonality && canUseTraining)
        ) {
          source = "Formation";
        }
      }

      return {
        index,
        source,
        raw,
        adjusted,
        rerolled: false,
      };
    });

  const discardedDice = rawResults
    .filter((r) => r.active === false)
    .map((r) => {
      const raw = Number(r.result) || 0;
      return {
        raw,
        adjusted: Math.max(1, raw + totalMod),
      };
    });

  // 2. Désavantage sur un Test : relance obligatoire du meilleur dé ayant obtenu >= Difficulté
  let disadvantageConsumed = false;
  if (rollType === "test" && advantageState === "disadvantage") {
    const passingDice = activeDice
      .filter((d) => d.adjusted >= difficulty)
      .sort((a, b) => b.adjusted - a.adjusted);

    const targetSuccess = passingDice[0];
    if (targetSuccess) {
      const reroll = new Roll(`1d${dieSize}`);
      await reroll.evaluate();
      const newRaw = Number(reroll.total) || 0;
      const newAdjusted = Math.max(1, newRaw + totalMod);
      targetSuccess.previousRaw = targetSuccess.raw;
      targetSuccess.raw = newRaw;
      targetSuccess.adjusted = newAdjusted;
      targetSuccess.rerolled = true;
      disadvantageConsumed = true;
    }
  }

  // 3. Dé d'Obscurité (1d12) unique : évalue le seuil d'Héritage ET/OU la table du Nuisible
  let obscurityRoll = null;
  let obscurityDice = null;
  if (rollObscurityDie) {
    obscurityRoll = new Roll("1d12");
    await obscurityRoll.evaluate();
    const d12Raw = Number(obscurityRoll.total) || 0;
    const d12Adjusted = Math.max(1, d12Raw + totalMod);

    const intensityThreshold = exploreHeritage ? getObscurityIntensityThreshold(heritageBoxes) : null;
    const heritageTriggered = exploreHeritage && d12Raw >= intensityThreshold;
    const nuisibleMatch = isNuisibleTarget ? resolveNuisibleObscurityEffect(targetActor, d12Raw) : null;

    const isObscurityComplication = Boolean(heritageTriggered || nuisibleMatch);

    obscurityDice = {
      raw: d12Raw,
      adjusted: d12Adjusted,
      exploreHeritage,
      isNuisibleTarget,
      intensityThreshold,
      heritageBoxes,
      heritageTriggered,
      nuisibleEffect: nuisibleMatch,
      isObscurityComplication,
    };
  }

  const summary = computeRollSummary(activeDice, obscurityDice, difficulty, exploreHeritage);

  const hasComplicationDie = summary.dice.some((d) => d.adjusted <= difficulty);
  const advantageAvailable = rollType === "test" && advantageState === "advantage" && hasComplicationDie;

  return {
    actorId: actor?.id ?? null,
    actorName: actor?.name ?? "",
    targetActorUuid: targetInfo?.actorUuid ?? null,
    targetTokenUuid: targetInfo?.tokenUuid ?? null,
    targetName: targetActor?.name ?? "",
    targetDifficultyMod: Number(config.targetDifficultyMod ?? 0),
    isNuisibleTarget,
    rollType,
    approach,
    approachLabel: getApproachLabel(approach),
    dieSize,
    formula,
    difficulty,
    advantageState,
    advantageAvailable,
    disadvantageConsumed,
    isObscure: rollObscurityDie,
    exploreHeritage,
    heritageBoxes,
    totalMod,
    stateModifier: stateEval.stateModifier,
    manualMod,
    alerts: stateEval.alerts,
    approachRoll,
    obscurityRoll,
    discardedDice,
    targetProgressed: false,
    ...summary,
  };
}

/**
 * Applique une relance d'Avantage sur 1 dé d'un Test déjà évalué.
 */
export async function applyAdvantageReroll(stateData, targetIndex = null) {
  if (
    stateData.rollType !== "test" ||
    stateData.advantageState !== "advantage" ||
    !stateData.advantageAvailable
  ) {
    return stateData;
  }

  let idx = targetIndex !== null && targetIndex !== undefined ? Number(targetIndex) : -1;
  if (idx < 0 || !stateData.dice[idx]) {
    const candidates = [...stateData.dice]
      .filter((d) => d.adjusted <= stateData.difficulty)
      .sort((a, b) => a.adjusted - b.adjusted);
    idx = candidates[0]?.index ?? stateData.dice.findIndex((d) => d.adjusted < stateData.difficulty);
  }

  if (idx < 0 || !stateData.dice[idx]) return stateData;

  const reroll = new Roll(`1d${stateData.dieSize}`);
  await reroll.evaluate();
  const newRaw = Number(reroll.total) || 0;
  const newAdjusted = Math.max(1, newRaw + (Number(stateData.totalMod) || 0));

  const updatedDice = stateData.dice.map((d, i) => {
    if (i !== idx) return { ...d };
    return {
      ...d,
      previousRaw: d.raw,
      raw: newRaw,
      adjusted: newAdjusted,
      rerolled: true,
    };
  });

  const summary = computeRollSummary(
    updatedDice,
    stateData.obscurityDice,
    stateData.difficulty,
    Boolean(stateData.exploreHeritage)
  );

  return {
    ...stateData,
    advantageAvailable: false,
    ...summary,
  };
}

/**
 * Publie le résultat d'un jet Vileborn dans le Chat Foundry VTT V14.
 */
export async function postVilebornRollToChat(rollData, actor = null) {
  const templateContext = {
    ...rollData,
    actorName: actor?.name ?? rollData.actorName ?? "",
    hasAnySuccess: rollData.successesCount > 0,
    isSuccessOutcome: rollData.outcomeType === "fullSuccess",
    isMixedOutcome: rollData.outcomeType === "mixedSuccess",
    isFailureOutcome: rollData.outcomeType === "failure",
  };

  const content = await renderTemplate("systems/vileborn/templates/chat/roll-card.hbs", templateContext);
  const speaker = actor ? ChatMessage.getSpeaker({ actor }) : ChatMessage.getSpeaker();
  const rolls = [rollData.approachRoll, rollData.obscurityRoll].filter(Boolean);

  return ChatMessage.create({
    speaker,
    content,
    rolls,
    sound: CONFIG.sounds.dice,
    flags: {
      vileborn: {
        rollState: {
          actorId: actor?.id ?? rollData.actorId ?? null,
          actorName: actor?.name ?? rollData.actorName ?? "",
          targetActorUuid: rollData.targetActorUuid ?? null,
          targetTokenUuid: rollData.targetTokenUuid ?? null,
          targetName: rollData.targetName ?? "",
          targetDifficultyMod: rollData.targetDifficultyMod ?? 0,
          isNuisibleTarget: Boolean(rollData.isNuisibleTarget),
          rollType: rollData.rollType,
          approach: rollData.approach,
          approachLabel: rollData.approachLabel,
          dieSize: rollData.dieSize,
          formula: rollData.formula,
          difficulty: rollData.difficulty,
          advantageState: rollData.advantageState,
          advantageAvailable: rollData.advantageAvailable,
          disadvantageConsumed: rollData.disadvantageConsumed,
          isObscure: rollData.isObscure,
          exploreHeritage: rollData.exploreHeritage,
          heritageBoxes: rollData.heritageBoxes,
          totalMod: rollData.totalMod,
          stateModifier: rollData.stateModifier,
          manualMod: rollData.manualMod,
          alerts: rollData.alerts,
          dice: rollData.dice,
          discardedDice: rollData.discardedDice,
          obscurityDice: rollData.obscurityDice,
          bestValue: rollData.bestValue,
          bestSource: rollData.bestSource,
          successesCount: rollData.successesCount,
          complicationsCount: rollData.complicationsCount,
          obscurityComplication: rollData.obscurityComplication,
          outcomeType: rollData.outcomeType,
          targetProgressed: false,
        },
      },
    },
  });
}

/**
 * Résout le document Actor du Défi / Nuisible ciblé (gère les tokens non-liés et liés)
 * et coche +1 case sur sa piste de progression si le Test est réussi.
 */
async function applyDefiProgressionFromRollState(message, rollState) {
  if (!rollState || rollState.targetProgressed) return;
  if (rollState.rollType !== "test" || Number(rollState.successesCount) <= 0) return;
  if (!rollState.targetTokenUuid && !rollState.targetActorUuid) return;

  let defiActor = null;
  if (rollState.targetTokenUuid) {
    const tokenDoc = await fromUuid(rollState.targetTokenUuid);
    defiActor = tokenDoc?.actor ?? null;
  }
  if (!defiActor && rollState.targetActorUuid) {
    defiActor = await fromUuid(rollState.targetActorUuid);
  }
  if (!defiActor || defiActor.type !== "defi") return;

  // Vérification des permissions (si un joueur n'est pas OWNER du Nuisible, le MJ s'en charge via createChatMessage)
  if (!defiActor.isOwner) return;

  await message.setFlag("vileborn", "rollState.targetProgressed", true);

  if (typeof defiActor.advanceDefiProgression === "function") {
    const res = await defiActor.advanceDefiProgression(1);
    if (res) {
      ui.notifications?.info?.(
        `${defiActor.name} : progression ${res.newValue}/${res.max}${res.completed ? " (Défi résolu !)" : ""}`
      );
    }
  } else {
    const current = Number(defiActor.system.progression?.value ?? 0);
    const max = Number(defiActor.system.progression?.max ?? 6);
    await defiActor.update({ "system.progression.value": Math.min(max, current + 1) });
  }
}

/**
 * Hook `createChatMessage` : applique automatiquement la case de réussite sur le Défi/Nuisible
 * (exécuté par le MJ actif ou par l'auteur s'il est propriétaire du Défi).
 */
export async function onCreateRollChatMessage(message) {
  const rollState = message.getFlag("vileborn", "rollState");
  if (!rollState || rollState.targetProgressed) return;

  // Désigne un unique client responsable de l'écriture (le MJ actif en priorité, sinon l'auteur s'il est owner)
  const activeGM = game.users?.activeGM;
  if (activeGM && !game.user.isGM) return;
  if (!activeGM && !message.isAuthor) return;

  await applyDefiProgressionFromRollState(message, rollState);
}

function buildFallbackDialogHTML(context) {
  const approachOptions = context.approaches
    .map(
      (a) =>
        `<option value="${a.key}" ${a.selected ? "selected" : ""}>${a.label} (d${a.dieSize})</option>`
    )
    .join("");

  const alertsMarkup = context.alerts.length
    ? `<div class="vb-roll-alerts">${context.alerts
        .map(
          (al) =>
            `<p class="vb-alert vb-alert--${al.severity}" data-alert-type="${al.type}"><i class="fa-solid fa-triangle-exclamation"></i> ${al.label}</p>`
        )
        .join("")}</div>`
    : `<div class="vb-roll-alerts"></div>`;

  const targetBanner = context.hasTargetDefi
    ? `<div class="vb-target-banner" style="padding:6px 8px;margin-bottom:8px;border-left:3px solid #8b1e24;background:rgba(139,30,36,0.12);">
        <strong>Cible : ${context.targetName}</strong> (${context.targetProgression})
        — Mod. Difficulté : <span>${context.targetDifficultyMod >= 0 ? "+" : ""}${context.targetDifficultyMod}</span>
        ${context.isNuisibleTarget ? "<br><em>Nuisible : Dé d'Obscurité (1d12) appliqué automatiquement.</em>" : ""}
      </div>`
    : "";

  const heritageLabel = context.heritageMaxed
    ? "3/3 cases cochées — cédez à votre Pulsion pour explorer à nouveau"
    : `Oui (+1d12 d'Obscurité — coche la case ${context.nextHeritageBox}/3, complication sur ${context.nextIntensityThreshold}+)`;

  return `
    <form class="vb-roll-dialog flexcol">
      ${targetBanner}
      ${alertsMarkup}

      <div class="form-group">
        <label>Type de jet</label>
        <select name="rollType">
          <option value="test" ${context.rollType === "test" ? "selected" : ""}>Test (Action active — meilleur dé conservé)</option>
          <option value="reaction" ${context.rollType === "reaction" ? "selected" : ""}>Réaction (Jet passif / défensif)</option>
        </select>
      </div>

      <div class="form-group">
        <label>Approche</label>
        <select name="approach">${approachOptions}</select>
      </div>

      <div class="form-group">
        <label>Dé d'Approche</label>
        <select name="dieSize">
          <option value="6" ${context.dieSize === 6 ? "selected" : ""}>d6</option>
          <option value="8" ${context.dieSize === 8 ? "selected" : ""}>d8</option>
          <option value="10" ${context.dieSize === 10 ? "selected" : ""}>d10</option>
        </select>
      </div>

      <div class="form-group vb-test-only">
        <label>
          <input type="checkbox" name="usePersonality" ${context.blocksPersonality ? "disabled" : ""} />
          Personnalité (+1 dé)
        </label>
      </div>

      <div class="form-group vb-test-only">
        <label>
          <input type="checkbox" name="useTraining" ${context.blocksTraining ? "disabled" : ""} />
          Formation (+1 dé)
        </label>
      </div>

      <div class="form-group">
        <label>État du jet</label>
        <select name="advantageState">
          <option value="normal" ${context.advantageState === "normal" ? "selected" : ""}>Normal</option>
          <option value="advantage" ${context.advantageState === "advantage" ? "selected" : ""}>Avantage</option>
          <option value="disadvantage" ${context.advantageState === "disadvantage" ? "selected" : ""}>Désavantage</option>
        </select>
      </div>

      <div class="form-group">
        <label>Difficulté (base + cible)</label>
        <input type="number" name="difficulty" value="${context.difficulty}" min="1" max="20" step="1" />
      </div>

      <div class="form-group vb-test-only">
        <label>
          <input type="checkbox" name="isObscure" ${context.isObscure && !context.heritageMaxed ? "checked" : ""} ${context.heritageMaxed ? "disabled" : ""} />
          Explorer ton Sombre Héritage : ${heritageLabel}
        </label>
      </div>

      <div class="form-group">
        <label>Modificateur manuel</label>
        <input type="number" name="manualMod" value="${context.manualMod}" step="1" />
      </div>
    </form>
  `;
}

export async function openRollDialog(options = {}) {
  const actor = options.actor ?? null;
  const initialRollType = options.rollType === "reaction" ? "reaction" : "test";
  const initialApproach = String(options.approach ?? options.approche ?? "force");
  const actorDieSize = Number(actor?.system?.approches?.[initialApproach]?.value);
  const rawDieSize = options.dieSize ?? options.faces ?? actorDieSize ?? 6;
  const initialDieSize = [6, 8, 10].includes(Number(rawDieSize)) ? Number(rawDieSize) : 6;

  // Détection du Token Défi / Nuisible ciblé
  const targetInfo = resolveTargetedDefi(options.target ?? null);
  const targetActor = targetInfo?.actor ?? null;
  const baseDifficulty = Number(options.difficulty) || DIFFICULTY_LEVELS.normal;
  const initialTargetMod = targetActor
    ? Number(targetActor.system?.modificateursDifficulte?.[initialApproach] ?? 0)
    : 0;
  const initialDifficulty = Math.max(1, baseDifficulty + initialTargetMod);

  const currentHeritageBoxes = resolveCurrentHeritageCount(actor);
  const heritageMaxed = currentHeritageBoxes >= 3;
  const nextHeritageBox = Math.min(3, currentHeritageBoxes + 1);
  const nextIntensityThreshold = getObscurityIntensityThreshold(nextHeritageBox);

  const rawPersonality = actor?.system?.traits?.personnalite ?? [];
  const personalityTraits = rawPersonality
    .map((slot, index) => ({
      index,
      label: String(slot?.label ?? "").trim(),
      bloque: Boolean(slot?.bloque),
    }))
    .filter((t) => t.label.length > 0 && !t.bloque);

  const rawTraining = actor?.system?.traits?.formation ?? [];
  const trainingTraits = rawTraining
    .map((slot, index) => ({
      index,
      label: String(slot?.label ?? "").trim(),
      bloque: Boolean(slot?.bloque),
    }))
    .filter((t) => t.label.length > 0 && !t.bloque);

  const stateEval = evaluateActorStateAlerts(actor, initialApproach);

  const approaches = APPROACH_KEYS.map((key) => ({
    key,
    label: getApproachLabel(key),
    dieSize: resolveActorDieSize(actor, key),
    selected: key === initialApproach,
  }));

  const dialogContext = {
    actor,
    actorName: actor?.name ?? "",
    hasTargetDefi: Boolean(targetActor),
    targetName: targetActor?.name ?? "",
    targetProgression: targetActor
      ? `${targetActor.system?.progression?.value ?? 0}/${targetActor.system?.progression?.max ?? 6}`
      : "",
    targetDifficultyMod: initialTargetMod,
    isNuisibleTarget: Boolean(targetActor?.system?.estNuisible),
    rollType: initialRollType,
    approach: initialApproach,
    approaches,
    dieSize: initialDieSize,
    difficulty: initialDifficulty,
    advantageState: options.advantageState ?? "normal",
    isObscure: Boolean(options.isObscure) && !heritageMaxed,
    currentHeritageBoxes,
    nextHeritageBox,
    nextIntensityThreshold,
    heritageMaxed,
    manualMod: Number(options.manualMod) || 0,
    alerts: stateEval.alerts,
    blocksPersonality: stateEval.blocksPersonality,
    blocksTraining: stateEval.blocksTraining,
    personalityTraits,
    trainingTraits,
    honteActive: stateEval.hasHonte || stateEval.blocksPersonality,
    peurActive: stateEval.hasPeur || stateEval.blocksTraining,
  };

  let content = "";
  try {
    content = await renderTemplate("systems/vileborn/templates/dialogs/roll-dialog.hbs", dialogContext);
  } catch (_err) {
    content = buildFallbackDialogHTML(dialogContext);
  }

  const windowTitle = actor
    ? `Jet de ${actor.name}${targetActor ? ` vs ${targetActor.name}` : ""} — Vileborn`
    : "Lancer un jet — Vileborn";

  let lastAppliedTargetMod = initialTargetMod;

  const config = await DialogV2.wait({
    window: {
      title: windowTitle,
      icon: "fa-solid fa-dice-d20",
    },
    classes: ["vileborn", "dialog", "vb-roll-dialog-window"],
    content,
    rejectClose: false,
    render: (_event, dialog) => {
      const root = dialog.element;
      if (!root) return;

      const typeSelect = root.querySelector('select[name="rollType"]');
      const approachSelect = root.querySelector('select[name="approach"]');
      const dieSizeSelect = root.querySelector('select[name="dieSize"]');
      const difficultyInput = root.querySelector('input[name="difficulty"]');
      const targetModDisplay = root.querySelector(".vb-target-mod-value");
      const testOnlyRows = root.querySelectorAll(".vb-test-only");
      const alertsContainer = root.querySelector(".vb-roll-alerts");
      const personalitySelect = root.querySelector('select[name="personalityTraitIndex"]');
      const usePersonalityCheckbox = root.querySelector('input[name="usePersonality"]');
      const trainingSelect = root.querySelector('select[name="trainingTraitIndex"]');
      const useTrainingCheckbox = root.querySelector('input[name="useTraining"]');

      personalitySelect?.addEventListener("change", () => {
        if (personalitySelect.value !== "" && usePersonalityCheckbox && !usePersonalityCheckbox.disabled) {
          usePersonalityCheckbox.checked = true;
        }
      });

      trainingSelect?.addEventListener("change", () => {
        if (trainingSelect.value !== "" && useTrainingCheckbox && !useTrainingCheckbox.disabled) {
          useTrainingCheckbox.checked = true;
        }
      });

      const syncFormVisibility = () => {
        const isReaction = typeSelect?.value === "reaction";
        testOnlyRows.forEach((row) => {
          row.style.display = isReaction ? "none" : "";
        });
      };

      const syncApproachChange = () => {
        const selectedApproach = approachSelect?.value ?? initialApproach;
        if (actor && dieSizeSelect) {
          dieSizeSelect.value = String(resolveActorDieSize(actor, selectedApproach));
        }

        // Recalcule la difficulté si un Défi / Nuisible est ciblé
        if (targetActor && difficultyInput) {
          const nextMod = Number(targetActor.system?.modificateursDifficulte?.[selectedApproach] ?? 0);
          const currentDiff = Number(difficultyInput.value) || baseDifficulty;
          const unadjustedDiff = currentDiff - lastAppliedTargetMod;
          difficultyInput.value = String(Math.max(1, unadjustedDiff + nextMod));
          lastAppliedTargetMod = nextMod;
          if (targetModDisplay) {
            targetModDisplay.textContent = `${nextMod >= 0 ? "+" : ""}${nextMod}`;
          }
        }

        if (alertsContainer) {
          const updatedEval = evaluateActorStateAlerts(actor, selectedApproach);
          alertsContainer.innerHTML = updatedEval.alerts
            .map(
              (al) =>
                `<p class="vb-alert vb-alert--${al.severity}" data-alert-type="${al.type}"><i class="fa-solid fa-triangle-exclamation"></i> ${al.label}</p>`
            )
            .join("");
        }
      };

      typeSelect?.addEventListener("change", syncFormVisibility);
      approachSelect?.addEventListener("change", syncApproachChange);

      syncFormVisibility();
    },
    buttons: [
      {
        action: "roll",
        label: game.i18n?.has?.("VILEBORN.Rolls.RollButton")
          ? game.i18n.localize("VILEBORN.Rolls.RollButton")
          : "Lancer les dés",
        icon: "fa-solid fa-dice",
        default: true,
        callback: (_event, button) => {
          const form = button.form ?? button.closest("form");
          const fd = new FormDataExtended(form);
          const raw = fd.object;

          return {
            actor,
            target: targetInfo?.token ?? targetActor,
            targetDifficultyMod: lastAppliedTargetMod,
            rollType: raw.rollType === "reaction" ? "reaction" : "test",
            approach: String(raw.approach || initialApproach),
            dieSize: [6, 8, 10].includes(Number(raw.dieSize)) ? Number(raw.dieSize) : initialDieSize,
            usePersonality: raw.rollType !== "reaction" && Boolean(raw.usePersonality),
            personalityTraitIndex: raw.personalityTraitIndex ?? "",
            useTraining: raw.rollType !== "reaction" && Boolean(raw.useTraining),
            trainingTraitIndex: raw.trainingTraitIndex ?? "",
            advantageState: ["advantage", "disadvantage"].includes(raw.advantageState)
              ? raw.advantageState
              : "normal",
            difficulty: Math.max(1, Number(raw.difficulty) || initialDifficulty),
            isObscure: raw.rollType !== "reaction" && !heritageMaxed && Boolean(raw.isObscure),
            manualMod: Number(raw.manualMod) || 0,
          };
        },
      },
      {
        action: "cancel",
        label: game.i18n?.has?.("VILEBORN.Common.Cancel")
          ? game.i18n.localize("VILEBORN.Common.Cancel")
          : "Annuler",
        icon: "fa-solid fa-xmark",
        callback: () => null,
      },
    ],
  });

  if (!config) return null;

  let effectiveHeritageBoxes = Math.max(1, currentHeritageBoxes);

  if (actor?.isOwner && config.rollType !== "reaction") {
    const actorUpdates = {};

    if (config.usePersonality && config.personalityTraitIndex !== "") {
      const pIdx = Number(config.personalityTraitIndex);
      const persoList = foundry.utils.deepClone(actor.system?.traits?.personnalite ?? []);
      if (!Number.isNaN(pIdx) && persoList[pIdx]) {
        persoList[pIdx].bloque = true;
        actorUpdates["system.traits.personnalite"] = persoList;
      }
    }

    if (config.useTraining && config.trainingTraitIndex !== "") {
      const fIdx = Number(config.trainingTraitIndex);
      const formList = foundry.utils.deepClone(actor.system?.traits?.formation ?? []);
      if (!Number.isNaN(fIdx) && formList[fIdx]) {
        formList[fIdx].bloque = true;
        actorUpdates["system.traits.formation"] = formList;
      }
    }

    if (config.isObscure && currentHeritageBoxes < 3) {
      effectiveHeritageBoxes = currentHeritageBoxes + 1;
      actorUpdates["system.heritage.value"] = effectiveHeritageBoxes;
    }

    if (Object.keys(actorUpdates).length > 0) {
      await actor.update(actorUpdates);
    }
  } else if (config.isObscure) {
    effectiveHeritageBoxes = Math.min(3, currentHeritageBoxes + 1);
  }

  config.heritageBoxes = effectiveHeritageBoxes;

  const rollData = await evaluateVilebornRoll(config);
  const message = await postVilebornRollToChat(rollData, actor);
  return { rollData, message };
}

export function onRenderRollCardHTML(message, html) {
  const root = html instanceof HTMLElement ? html : html?.[0];
  if (!root) return;

  const rerollButtons = root.querySelectorAll('[data-action="rerollAdvantage"]');
  if (!rerollButtons.length) return;

  rerollButtons.forEach((btn) => {
    btn.addEventListener("click", async (event) => {
      event.preventDefault();
      if (!game.user.isGM && !message.isAuthor) return;

      const currentState = message.getFlag("vileborn", "rollState");
      if (!currentState?.advantageAvailable) return;

      const rawIndex = btn.dataset.dieIndex;
      const targetIndex = rawIndex !== undefined && rawIndex !== "" ? Number(rawIndex) : null;

      const updatedState = await applyAdvantageReroll(currentState, targetIndex);
      const templateContext = {
        ...updatedState,
        hasAnySuccess: updatedState.successesCount > 0,
        isSuccessOutcome: updatedState.outcomeType === "fullSuccess",
        isMixedOutcome: updatedState.outcomeType === "mixedSuccess",
        isFailureOutcome: updatedState.outcomeType === "failure",
      };

      const updatedContent = await renderTemplate(
        "systems/vileborn/templates/chat/roll-card.hbs",
        templateContext
      );

      await message.update({
        content: updatedContent,
        "flags.vileborn.rollState": updatedState,
      });

      // Si la relance d'Avantage transforme un échec en réussite, on coche aussi la case du Défi/Nuisible
      if (updatedState.successesCount > 0 && !updatedState.targetProgressed) {
        await applyDefiProgressionFromRollState(message, updatedState);
      }
    });
  });
}