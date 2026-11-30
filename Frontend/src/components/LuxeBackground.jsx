import React, { useEffect, useRef } from "react";
import { isLite, isPaused } from "../ui/perf.js";

/**
 * Fond interactif « luxe » :
 *  - maillage de dégradés + aurores floues qui dérivent lentement (CSS)
 *  - halo conique qui tourne très lentement (CSS)
 *  - grain fin (SVG) pour la matière
 *  - poussière de lumière (canvas) : particules qui flottent ; près du curseur elles s'éclairent
 *    et se relient par des filaments
 *  - halo + trame de points qui suivent la souris avec inertie
 * En pause quand l'onglet est caché ; statique si « réduire les animations ».
 */
export default function LuxeBackground({ variant = "app" }) {
  const ref = useRef(null);
  const spotRef = useRef(null);
  const lensRef = useRef(null);
  const lensDotsRef = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let W = 0, H = 0;
    const box = () => (variant === "login" ? el.getBoundingClientRect() : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight });

    function resize() {
      const b = box();
      W = Math.max(1, b.width); H = Math.max(1, b.height);
      if (lensDotsRef.current) { lensDotsRef.current.style.width = `${W}px`; lensDotsRef.current.style.height = `${H}px`; }
    }

    // Souris (avec inertie)
    let tx = W * 0.7, ty = H * 0.3, mx = tx, my = ty, inside = false;

    const SPOT_R = 560, LENS_R = 340;
    function placeLens() {
      if (spotRef.current) spotRef.current.style.transform = `translate3d(${(mx - SPOT_R).toFixed(1)}px,${(my - SPOT_R).toFixed(1)}px,0)`;
      if (lensRef.current) lensRef.current.style.transform = `translate3d(${(mx - LENS_R).toFixed(1)}px,${(my - LENS_R).toFixed(1)}px,0)`;
      if (lensDotsRef.current) lensDotsRef.current.style.transform = `translate3d(${(LENS_R - mx).toFixed(1)}px,${(LENS_R - my).toFixed(1)}px,0)`;
    }

    // Boucle à la demande : elle ne tourne que pendant que le halo rattrape le curseur,
    // puis s'arrête (0 % CPU au repos). Plus de particules sur canvas.
    let raf = 0;
    function frame() {
      raf = 0;
      if (isPaused()) return;
      const nx = mx + (tx - mx) * 0.14, ny = my + (ty - my) * 0.14;
      if (Math.abs(tx - mx) < 0.4 && Math.abs(ty - my) < 0.4) return;
      mx = nx; my = ny;
      placeLens();
      raf = requestAnimationFrame(frame);
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

    const onMove = (e) => {
      const b = box();
      tx = e.clientX - b.left; ty = e.clientY - b.top;
      inside = tx >= 0 && ty >= 0 && tx <= W && ty <= H;
      el.classList.toggle("is-idle", !inside);
      kick();
    };
    const onLeave = () => { inside = false; el.classList.add("is-idle"); };

    resize();
    tx = mx = W * 0.7; ty = my = H * 0.3;
    placeLens();
    window.addEventListener("resize", resize);
    if (reduce || isLite()) return () => window.removeEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [variant]);

  return (
    <div ref={ref} className={`luxe-bg luxe-bg--${variant}`} aria-hidden="true">
      <div className="luxe-bg__mesh" />
      <div className="luxe-bg__halo" />
      <div className="luxe-bg__aura luxe-bg__aura--1" />
      <div className="luxe-bg__aura luxe-bg__aura--2" />
      <div className="luxe-bg__aura luxe-bg__aura--3" />
      <div ref={lensRef} className="luxe-bg__lens"><div ref={lensDotsRef} className="luxe-bg__lensdots" /></div>
      <div ref={spotRef} className="luxe-bg__spotc" />
      <div className="luxe-bg__grain" />
    </div>
  );
}
