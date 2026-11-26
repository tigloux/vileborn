/**
 * module/documents/item.mjs
 * Classe de Document Item personnalisée pour Vileborn (Foundry VTT V14).
 * Synchronise automatiquement l'état `disabled` des ActiveEffects embarqués
 * lorsqu'un Don est coché/décoché ou qu'une Ressource est consommée/restaurée.
 */
export class VilebornItem extends foundry.documents.Item {
  /** @override */
  async _onCreate(data, options, userId) {
    await super._onCreate(data, options, userId);
    if (game.user.id !== userId) return;
    await this._syncEmbeddedEffectsState();
  }

  /** @override */
  async _onUpdate(changed, options, userId) {
    await super._onUpdate(changed, options, userId);
    if (game.user.id !== userId) return;

    const cocheChanged = foundry.utils.hasProperty(changed, "system.coche");
    const consommeeChanged = foundry.utils.hasProperty(changed, "system.consommee");
    const quantiteChanged = foundry.utils.hasProperty(changed, "system.quantite");

    if (cocheChanged || consommeeChanged || quantiteChanged) {
      await this._syncEmbeddedEffectsState();
    }
  }

  /**
   * Synchronise la propriété `disabled` de tous les ActiveEffects transférables
   * portés par cet Item en fonction de son état d'activation.
   * - Don / Aptitude : actif uniquement quand `system.coche === true` (`disabled = !coche`).
   * - Ressource : actif tant que `system.consommee === false` et `quantite > 0` (`disabled = consommee`).
   * @protected
   */
  async _syncEmbeddedEffectsState() {
    if (!this.effects?.size) return;

    let shouldBeDisabled = null;

    if (this.type === "don") {
      shouldBeDisabled = !Boolean(this.system.coche);
    } else if (this.type === "ressource") {
      const isDepleted =
        Boolean(this.system.consommee) ||
        (this.system.categorie === "consommable" && Number(this.system.quantite ?? 0) <= 0);
      shouldBeDisabled = isDepleted;
    }

    if (shouldBeDisabled === null) return;

    const updates = this.effects
      .filter((effect) => effect.transfer && effect.disabled !== shouldBeDisabled)
      .map((effect) => ({
        _id: effect.id,
        disabled: shouldBeDisabled,
      }));

    if (updates.length > 0) {
      await this.updateEmbeddedDocuments("ActiveEffect", updates);
    }
  }
}
