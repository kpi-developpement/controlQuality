import { useEffect, useRef } from "react";

/**
 * Fond interactif « galaxie » (canvas 2D) :
 *  - particules sur 3 profondeurs (taille, éclat, parallaxe selon la souris), couleurs bleu / cyan / violet ;
 *  - liens entre particules proches ; autour du curseur elles s'illuminent, se relient à la souris
 *    et s'en approchent doucement ;
 *  - étoiles filantes de temps en temps ;
 *  - clic : onde lumineuse + particules repoussées.
 * Léger : ~80 particules max, pixel ratio plafonné, pause onglet caché / fenêtre inactive
 * (html.kcq-paused). Monté par InteractiveFX (absent en mode léger / mouvement réduit).
 */
const LINK = 130;
const MOUSE = 200;
const MAX = 80;
const PALETTE_LIGHT = ["59,111,245", "14,165,233", "124,92,246"];
const PALETTE_DARK = ["125,165,255", "94,226,255", "176,148,255"];

export default function ParticleField() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    const root = document.documentElement;
    let w = 0, h = 0, dpr = 1, raf = 0, pts = [], stars = [], rings = [], nextStar = 0;
    const mouse = { x: -9999, y: -9999, on: false, sx: 0, sy: 0 };

    const seed = () => {
      const n = Math.min(MAX, Math.round((w * h) / 18000));
      pts = Array.from({ length: n }, () => {
        const z = [0.45, 0.7, 1][Math.floor(Math.random() * 3)];
        return {
          x: Math.random() * w, y: Math.random() * h, z,
          vx: (Math.random() - 0.5) * 0.24 * z, vy: (Math.random() - 0.5) * 0.24 * z,
          r: (0.8 + Math.random() * 1.4) * (0.6 + z * 0.6), p: Math.random() * Math.PI * 2,
          c: Math.floor(Math.random() * 3), dx: 0, dy: 0,
        };
      });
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
      const pal = dark ? PALETTE_DARK : PALETTE_LIGHT;
      const glow = dark ? "94,226,255" : "14,165,233";
      ctx.clearRect(0, 0, w, h);

      // Parallaxe lissée : le décor « respire » avec la souris
      const tx = mouse.on ? (mouse.x - w / 2) / w : 0, ty = mouse.on ? (mouse.y - h / 2) / h : 0;
      mouse.sx += (tx - mouse.sx) * 0.05; mouse.sy += (ty - mouse.sy) * 0.05;

      for (const a of pts) {
        if (mouse.on) {
          const dx = mouse.x - a.dx, dy = mouse.y - a.dy, d = Math.hypot(dx, dy);
          if (d < MOUSE && d > 1) { a.vx += (dx / d) * 0.012 * a.z; a.vy += (dy / d) * 0.012 * a.z; }
        }
        a.vx *= 0.985; a.vy *= 0.985;
        if (Math.abs(a.vx) + Math.abs(a.vy) < 0.07 * a.z) { a.vx += (Math.random() - 0.5) * 0.04; a.vy += (Math.random() - 0.5) * 0.04; }
        a.x += a.vx; a.y += a.vy;
        if (a.x < -30) a.x = w + 30; else if (a.x > w + 30) a.x = -30;
        if (a.y < -30) a.y = h + 30; else if (a.y > h + 30) a.y = -30;
        a.dx = a.x - mouse.sx * 46 * a.z; a.dy = a.y - mouse.sy * 32 * a.z;
      }

      // Liens (seulement entre particules de profondeur voisine)
      ctx.lineWidth = 1;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        for (let j = i + 1; j < pts.length; j++) {
          const b = pts[j];
          if (Math.abs(a.z - b.z) > 0.3) continue;
          const dx = a.dx - b.dx, dy = a.dy - b.dy;
          if (Math.abs(dx) > LINK || Math.abs(dy) > LINK) continue;
          const d = Math.hypot(dx, dy);
          if (d > LINK) continue;
          const al = (1 - d / LINK) * (dark ? 0.24 : 0.17) * a.z;
          ctx.strokeStyle = `rgba(${pal[a.c]},${al.toFixed(3)})`;
          ctx.beginPath(); ctx.moveTo(a.dx, a.dy); ctx.lineTo(b.dx, b.dy); ctx.stroke();
        }
      }

      // Particules (avec halo) + liens vers le curseur
      for (const a of pts) {
        const dm = mouse.on ? Math.hypot(mouse.x - a.dx, mouse.y - a.dy) : 9999;
        const near = dm < MOUSE ? 1 - dm / MOUSE : 0;
        if (near > 0) {
          ctx.strokeStyle = `rgba(${glow},${(near * 0.5 * a.z).toFixed(3)})`;
          ctx.beginPath(); ctx.moveTo(a.dx, a.dy); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
        const tw = 0.55 + 0.45 * Math.sin(t / 850 + a.p);
        const col = near > 0 ? glow : pal[a.c];
        const alpha = near > 0 ? 0.6 + near * 0.4 : (dark ? 0.55 : 0.42) * tw * (0.5 + a.z * 0.5);
        const r = a.r + near * 1.8;
        if (a.z === 1 || near > 0) {
          ctx.fillStyle = `rgba(${col},${(alpha * 0.18).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(a.dx, a.dy, r * 3.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = `rgba(${col},${alpha.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(a.dx, a.dy, r, 0, Math.PI * 2); ctx.fill();
      }

      // Étoiles filantes
      if (t > nextStar) {
        nextStar = t + 3500 + Math.random() * 5000;
        const fromLeft = Math.random() < 0.5;
        stars.push({ x: fromLeft ? Math.random() * w * 0.5 : w * 0.5 + Math.random() * w * 0.5, y: -20, vx: (fromLeft ? 1 : -1) * (5 + Math.random() * 3), vy: 3 + Math.random() * 2, life: 1 });
      }
      stars = stars.filter((s) => s.life > 0 && s.y < h + 50);
      for (const s of stars) {
        s.x += s.vx; s.y += s.vy; s.life -= 0.012;
        const g = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 16, s.y - s.vy * 16);
        g.addColorStop(0, `rgba(${dark ? "255,255,255" : glow},${(0.85 * s.life).toFixed(3)})`);
        g.addColorStop(1, `rgba(${glow},0)`);
        ctx.strokeStyle = g; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 16, s.y - s.vy * 16); ctx.stroke();
      }

      // Ondes de clic
      rings = rings.filter((r) => r.k < 1);
      for (const r of rings) {
        r.k += 0.025;
        ctx.strokeStyle = `rgba(${glow},${(0.5 * (1 - r.k)).toFixed(3)})`; ctx.lineWidth = 2 * (1 - r.k) + 0.5;
        ctx.beginPath(); ctx.arc(r.x, r.y, 10 + r.k * 180, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.lineWidth = 1;
    };

    const onMove = (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; };
    const onLeave = () => { mouse.on = false; };
    const onDown = (e) => {
      rings.push({ x: e.clientX, y: e.clientY, k: 0 });
      for (const a of pts) {
        const dx = a.dx - e.clientX, dy = a.dy - e.clientY, d = Math.hypot(dx, dy);
        if (d < 230 && d > 1) { const f = (1 - d / 230) * 3.4; a.vx += (dx / d) * f; a.vy += (dy / d) * f; }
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
