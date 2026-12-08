import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { watchText } from "./textFx.js";

/**
 * Effets interactifs « 2080 » (styles : styles/design/interactive.css)
 *  - halo lumineux qui suit la souris + loupe qui révèle une grille brillante
 *  - orbes colorés derrière la sidebar (pour que le verre se voie)
 *  - sidebar 3D : s'incline vers la souris, reflet spéculaire qui suit le curseur
 *  - cartes KPI inclinables (3D) et boutons principaux aimantés
 *  - onde lumineuse au clic
 * Tout passe par transform / variables CSS, regroupé dans un seul requestAnimationFrame.
 * Désactivé en mode léger, si « réduire les animations » ou sur écran tactile.
 */
const TILT_SEL = ".g-stat,.stat-card,.dash-card,.mini-stat,.card";
const TILT_MAX_W = 420, TILT_MAX_H = 240; // seules les petites cartes s'inclinent
// Jamais d'inclinaison sur une carte qui contient des champs, menus ou tableaux :
// la transformation créerait un contexte d'empilement (menus coupés / décalés).
const NO_TILT_SEL = "input,select,textarea,table,.kselect,.mselect__control,[role='combobox'],[contenteditable='true']";
const MAG_SEL = ".btn:not(.btn--ghost):not(:disabled),.btn-primary:not(:disabled)";
const LENS = 440;

export default function InteractiveFX({ enabled = true }) {
  const spotRef = useRef(null);
  const lensRef = useRef(null);
  const lensInnerRef = useRef(null);
  const topRef = useRef(null);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return undefined;
    const mq = (q) => window.matchMedia?.(q).matches;
    if (mq("(prefers-reduced-motion: reduce)") || mq("(pointer: coarse)")) return undefined;

    const root = document.documentElement;
    root.classList.add("fx-on");
    const stopText = watchText(document.querySelector(".content"));
    let x = -9999, y = -9999, raf = 0, target = null;
    let tilted = null, magnet = null, sideHover = false, pressed = false, rejected = null;
    const sidebar = () => document.querySelector(".sidebar");

    const clearTilt = () => {
      if (tilted) { tilted.classList.remove("is-tilt"); tilted.style.removeProperty("--rx"); tilted.style.removeProperty("--ry"); tilted = null; }
    };
    const clearMag = () => {
      if (magnet) { magnet.classList.remove("is-mag"); magnet.style.removeProperty("--mx"); magnet.style.removeProperty("--my"); magnet = null; }
    };

    const frame = () => {
      raf = 0;
      if (spotRef.current) spotRef.current.style.transform = `translate3d(${x}px,${y}px,0)`;
      const lx = x - LENS / 2, ly = y - LENS / 2;
      if (lensRef.current) lensRef.current.style.transform = `translate3d(${lx}px,${ly}px,0)`;
      if (lensInnerRef.current) lensInnerRef.current.style.transform = `translate3d(${-lx}px,${-ly}px,0)`;

      // Sidebar 3D
      const sb = sidebar();
      if (sb) {
        // Géométrie de mise en page (non inclinée) : pas de rétroaction de l'inclinaison sur le calcul
        const r = { left: sb.offsetLeft, top: sb.offsetTop, width: sb.offsetWidth, height: sb.offsetHeight };
        r.right = r.left + r.width; r.bottom = r.top + r.height;
        const inside = r.width > 0 && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
        if (inside) {
          const px = (x - r.left) / r.width, py = (y - r.top) / r.height;
          sb.style.setProperty("--ry", `${((px - 0.5) * 10).toFixed(2)}deg`);
          sb.style.setProperty("--rx", `${((0.5 - py) * 4).toFixed(2)}deg`);
          sb.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
          sb.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
          if (!sideHover) { sb.classList.add("is-3d"); sideHover = true; }
        } else if (sideHover) {
          sb.classList.remove("is-3d"); sideHover = false;
          sb.style.setProperty("--ry", "0deg"); sb.style.setProperty("--rx", "0deg");
        }
      }

      // Cartes inclinables
      let card = pressed ? null : target?.closest?.(TILT_SEL) || null;
      if (card && card === rejected) card = null;
      let r = card ? card.getBoundingClientRect() : null;
      if (card && card !== tilted && (r.width > TILT_MAX_W || r.height > TILT_MAX_H || card.closest(".modal,.scorem,.sidebar,.modal-overlay")
        || card.querySelector(NO_TILT_SEL) || card.matches(":focus-within"))) { rejected = card; card = null; r = null; }
      if (card !== tilted) clearTilt();
      if (card) {
        const px = (x - r.left) / r.width - 0.5, py = (y - r.top) / r.height - 0.5;
        card.style.setProperty("--ry", `${(px * 9).toFixed(2)}deg`);
        card.style.setProperty("--rx", `${(-py * 9).toFixed(2)}deg`);
        card.style.setProperty("--gx", `${((px + 0.5) * 100).toFixed(1)}%`);
        card.style.setProperty("--gy", `${((py + 0.5) * 100).toFixed(1)}%`);
        if (!tilted) { card.classList.add("is-tilt"); tilted = card; }
      }

      // Boutons aimantés
      const btn = target?.closest?.(MAG_SEL) || null;
      if (btn !== magnet) clearMag();
      if (btn) {
        const r = btn.getBoundingClientRect();
        const dx = (x - (r.left + r.width / 2)) / r.width, dy = (y - (r.top + r.height / 2)) / r.height;
        btn.style.setProperty("--mx", `${(dx * 4).toFixed(1)}px`);
        btn.style.setProperty("--my", `${(dy * 3).toFixed(1)}px`);
        if (!magnet) { btn.classList.add("is-mag"); magnet = btn; }
      }
    };

    const onMove = (e) => {
      x = e.clientX; y = e.clientY; target = e.target;
      root.classList.add("fx-active");
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const onLeave = () => {
      root.classList.remove("fx-active"); target = null;
      clearTilt(); clearMag();
      const sb = sidebar();
      if (sb && sideHover) { sb.classList.remove("is-3d"); sideHover = false; sb.style.setProperty("--ry", "0deg"); sb.style.setProperty("--rx", "0deg"); }
    };
    const onUp = () => { pressed = false; };
    const onDown = (e) => {
      pressed = true; rejected = null; clearTilt();
      const host = topRef.current;
      if (!host || e.button !== 0) return;
      const ring = document.createElement("span");
      ring.className = "fx-ring";
      ring.style.left = `${e.clientX}px`;
      ring.style.top = `${e.clientY}px`;
      ring.addEventListener("animationend", () => ring.remove(), { once: true });
      host.appendChild(ring);
      if (host.childElementCount > 6) host.firstElementChild?.remove();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      onLeave();
      stopText();
      root.classList.remove("fx-on", "fx-active");
    };
  }, [enabled]);

  if (!enabled || typeof document === "undefined") return null;
  return createPortal(
    <>
      <div className="fx" aria-hidden="true">
        <div className="fx__orb fx__orb--a" />
        <div className="fx__orb fx__orb--b" />
        <div className="fx__orb fx__orb--c" />
        <div ref={spotRef} className="fx__spot" />
        <div ref={lensRef} className="fx__lens">
          <div ref={lensInnerRef} className="fx__lens-inner"><div className="fx__grid" /></div>
        </div>
      </div>
      <div ref={topRef} className="fx-top" aria-hidden="true" />
    </>,
    document.body
  );
}
