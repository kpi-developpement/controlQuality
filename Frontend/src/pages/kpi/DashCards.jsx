import React, { useCallback } from "react";
import AnimatedValue from "../../components/AnimatedValue.jsx";
import Ico from "../../ui/Ico.jsx";

/** Couleur sémantique d'un ton (good / warn / bad / neutre). */
const toneVar = (tone) =>
  tone === "good" ? "var(--success)" : tone === "warn" ? "var(--warning)" : tone === "bad" ? "var(--danger)" : "var(--primary)";

/** Halo qui suit le pointeur : variables CSS sur la seule carte survolée (aucun re-rendu React). */
function useSpotlight() {
  return useCallback((e) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--sx", `${e.clientX - r.left}px`);
    el.style.setProperty("--sy", `${e.clientY - r.top}px`);
  }, []);
}

/** Anneau de progression SVG (0-100), animé à l'apparition puis à chaque changement. */
export function Ring({ pct, size = 64, stroke = 7, children }) {
  const p = Number.isFinite(pct) ? Math.max(0, Math.min(100, pct)) : 0;
  const r = (size - stroke) / 2;
  return (
    <div className="dash-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className="dash-ring__track" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} pathLength="100" />
        <circle
          className="dash-ring__bar" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} pathLength="100"
          style={{ strokeDashoffset: 100 - p }}
        />
      </svg>
      {children ? <div className="dash-ring__center">{children}</div> : null}
    </div>
  );
}

/** Carte héro : score qualité. */
export function HeroScore({ ind, tone, agents, loading, i = 0 }) {
  const onMove = useSpotlight();
  const v = ind?.value;
  const has = v !== null && v !== undefined;
  const label = !has ? "Aucune donnée" : tone === "good" ? "Conforme" : tone === "warn" ? "À améliorer" : "Non conforme";
  return (
    <div className="dash-card dash-hero" style={{ "--tone": toneVar(tone), "--i": i }} onPointerMove={onMove}>
      <div className="dash-hero__ring">
        <Ring pct={has ? v : 0} size={168} stroke={12}>
          <div className="dash-hero__value"><AnimatedValue value={has ? `${Number(v).toFixed(1)}%` : "—"} /></div>
          <div className="dash-hero__unit">note QA</div>
        </Ring>
      </div>
      <div className="dash-hero__body">
        <div className="dash-eyebrow"><Ico n="award" /> {ind?.label || "Score qualité"}</div>
        <div className={`dash-pill dash-pill--${tone || "none"}`}>{label}</div>
        <div className="dash-hero__meta">
          <div><b><AnimatedValue value={ind?.num ?? 0} /></b><span>évaluations notées</span></div>
          {agents !== undefined && <div><b><AnimatedValue value={agents} /></b><span>agents actifs</span></div>}
        </div>
        <div className="dash-hero__scale" aria-hidden="true">
          <span style={{ width: "50%" }} /><span style={{ width: "30%" }} /><span style={{ width: "20%" }} />
        </div>
        <div className="dash-hero__legend"><span>&lt; 50 %</span><span>50-79 %</span><span>≥ 80 %</span></div>
        <div className="dash-formula">{ind?.formula}{loading ? " · mise à jour…" : ""}</div>
      </div>
    </div>
  );
}

/** Tuile compteur. */
export function CountTile({ ind, icon, i = 0 }) {
  const onMove = useSpotlight();
  return (
    <div className="dash-card dash-count" style={{ "--i": i }} onPointerMove={onMove}>
      <div className="dash-count__top">
        <span className="dash-icon"><Ico n={icon} /></span>
        <span className="dash-count__label">{ind.label}</span>
      </div>
      <div className="dash-count__value"><AnimatedValue value={ind.value ?? 0} /></div>
      <div className="dash-formula">{ind.formula}</div>
    </div>
  );
}

/** Carte taux : anneau + valeur + numérateur / dénominateur. */
export function RateCard({ ind, tone, icon, i = 0 }) {
  const onMove = useSpotlight();
  const has = ind.value !== null && ind.value !== undefined;
  return (
    <div className="dash-card dash-rate" style={{ "--tone": toneVar(tone), "--i": i }} onPointerMove={onMove}>
      <div className="dash-rate__head">
        <span className="dash-icon dash-icon--tone"><Ico n={icon} /></span>
        <span className="dash-rate__label">{ind.label}</span>
      </div>
      <div className="dash-rate__main">
        <Ring pct={has ? ind.value : 0} size={74} stroke={8} />
        <div className="dash-rate__nums">
          <div className="dash-rate__value"><AnimatedValue value={has ? `${Number(ind.value).toFixed(1)} %` : "—"} /></div>
          <div className="dash-rate__ratio"><b>{ind.num ?? 0}</b> / {ind.den ?? 0}</div>
          {ind.inverse ? <div className="dash-rate__hint">Plus bas = mieux</div> : null}
        </div>
      </div>
      <div className="dash-formula">{ind.formula}</div>
    </div>
  );
}

export function DashSkeleton() {
  return (
    <div className="dash-skel" aria-busy="true" aria-label="Calcul des indicateurs">
      <div className="dash-top">
        <div className="dash-card skeleton" style={{ minHeight: 240 }} />
        <div className="dash-counts">{[0, 1, 2].map((k) => <div key={k} className="dash-card skeleton" style={{ minHeight: 112 }} />)}</div>
      </div>
      <div className="dash-grid">{[0, 1, 2, 3].map((k) => <div key={k} className="dash-card skeleton" style={{ minHeight: 170 }} />)}</div>
    </div>
  );
}
