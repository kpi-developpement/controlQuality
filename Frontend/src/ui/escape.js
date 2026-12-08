// src/ui/escape.js — Échap ferme la fenêtre modale du dessus (toutes les modales de l'app).
//
// Les modales se ferment déjà par un clic sur leur fond (.modal-overlay onClick / onMouseDown).
// Échap reproduit exactement ce clic sur le fond de la modale du dessus : même comportement,
// aucune nouvelle règle. Sécurités :
//  - si un composant a déjà géré Échap (preventDefault, ex. liste déroulante ouverte), on ne fait rien ;
//  - si la modale du dessus s'est fermée d'elle-même (gestion Échap propre), on ne ferme pas celle d'en dessous ;
//  - pas de fermeture depuis une zone de texte multiligne (évite de perdre un message en cours).

export function initOverlayEscape() {
  if (typeof window === "undefined" || window.__kcqEsc) return;
  window.__kcqEsc = true;

  window.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || e.defaultPrevented || e.isComposing) return;
    const ae = document.activeElement;
    if (ae?.tagName === "TEXTAREA") return;
    if (ae?.closest?.('[aria-expanded="true"]')) return; // liste ouverte : elle gère Échap elle-même

    const overlays = document.querySelectorAll(".modal-overlay");
    const top = overlays[overlays.length - 1];
    if (!top) return;

    // Laisse d'abord la modale traiter Échap elle-même ; si elle a disparu, rien à faire.
    setTimeout(() => {
      if (!top.isConnected) return;
      const opts = { bubbles: true, cancelable: true, view: window };
      top.dispatchEvent(new MouseEvent("mousedown", opts));
      top.dispatchEvent(new MouseEvent("mouseup", opts));
      top.dispatchEvent(new MouseEvent("click", opts));
    }, 0);
  });
}
