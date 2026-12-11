import { useEffect, useRef } from "react";

/**
 * Fond interactif : constellation de particules lumineuses (canvas 2D).
 *  - les particules dérivent lentement et se relient entre elles quand elles sont proches ;
 *  - autour du curseur elles s'illuminent, se relient à la souris et s'en approchent doucement ;
 *  - un clic les repousse (onde).
 * Léger : ~70 particules max, densité selon la taille d'écran, pixel ratio plafonné,
 * pause quand l'onglet est caché / la fenêtre inactive (html.kcq-paused).
 * Monté uniquement par InteractiveFX (donc absent en mode léger / mouvement réduit).
 */
const LINK = 125;        // distance max entre deux particules reliées
const MOUSE = 190;       // rayon d'influence du curseur
const MAX = 72;

export default function ParticleField() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    const root = document.documentElement;
    let w = 0, h = 0, dpr = 1, raf = 0, pts = [];
    const mouse = { x: -9999, y: -9999, on: false };

    const seed = () => {
      const n = Math.min(MAX, Math.round((w * h) / 21000));
      pts = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.22, vy: (Math.random() - 0.5) * 0.22,
        r: 1 + Math.random() * 1.6, p: Math.random() * Math.PI * 2,
      }));
    };
    const resize = () => {
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    };

    const draw = (t) => {
      raf = requestAnimationFrame(draw);
      if (document.hidden || root.classList.contains("kcq-paused")) return;
      const dark = root.classList.contains("dark");
      const rgb = dark ? "125,165,255" : "59,111,245";
      const glow = dark ? "94,226,255" : "14,165,233";
      ctx.clearRect(0, 0, w, h);

      for (const a of pts) {
        // Attraction douce vers le curseur
        if (mouse.on) {
          const dx = mouse.x - a.x, dy = mouse.y - a.y, d = Math.hypot(dx, dy);
          if (d < MOUSE && d > 1) { a.vx += (dx / d) * 0.012; a.vy += (dy / d) * 0.012; }
        }
        a.vx *= 0.985; a.vy *= 0.985;
        // Vitesse minimale : ça vit toujours un peu
        if (Math.abs(a.vx) + Math.abs(a.vy) < 0.08) { a.vx += (Math.random() - 0.5) * 0.04; a.vy += (Math.random() - 0.5) * 0.04; }
        a.x += a.vx; a.y += a.vy;
        if (a.x < -20) a.x = w + 20; else if (a.x > w + 20) a.x = -20;
        if (a.y < -20) a.y = h + 20; else if (a.y > h + 20) a.y = -20;
      }

      // Liens entre particules
      ctx.lineWidth = 1;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        for (let j = i + 1; j < pts.length; j++) {
          const b = pts[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          if (Math.abs(dx) > LINK || Math.abs(dy) > LINK) continue;
          const d = Math.hypot(dx, dy);
          if (d > LINK) continue;
          ctx.strokeStyle = `rgba(${rgb},${((1 - d / LINK) * (dark ? 0.22 : 0.16)).toFixed(3)})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }

      // Particules + liens vers le curseur
      for (const a of pts) {
        const dm = mouse.on ? Math.hypot(mouse.x - a.x, mouse.y - a.y) : 9999;
        const near = dm < MOUSE ? 1 - dm / MOUSE : 0;
        if (near > 0) {
          ctx.strokeStyle = `rgba(${glow},${(near * 0.45).toFixed(3)})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
        const tw = 0.55 + 0.45 * Math.sin(t / 900 + a.p);
        ctx.fillStyle = near > 0 ? `rgba(${glow},${(0.55 + near * 0.45).toFixed(3)})` : `rgba(${rgb},${((dark ? 0.5 : 0.38) * tw).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(a.x, a.y, a.r + near * 1.6, 0, Math.PI * 2); ctx.fill();
      }
    };

    const onMove = (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; };
    const onLeave = () => { mouse.on = false; };
    const onDown = (e) => {
      for (const a of pts) {
        const dx = a.x - e.clientX, dy = a.y - e.clientY, d = Math.hypot(dx, dy);
        if (d < 220 && d > 1) { const f = (1 - d / 220) * 3.2; a.vx += (dx / d) * f; a.vy += (dy / d) * f; }
      }
    };

    resize();
    raf = requestAnimationFrame(draw);
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
    };
  }, []);

  return <canvas ref={ref} className="fx__canvas" />;
}
