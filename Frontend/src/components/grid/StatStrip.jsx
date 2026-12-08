import React from "react";
import AnimatedValue from "../AnimatedValue.jsx";
import Ico from "../../ui/Ico.jsx";

/**
 * Bandeau de cartes « bento » : { key, label, value, icon, tone, hint, bar (0-100), dist: [a,b,c] }.
 */
export default function StatStrip({ items = [], loading = false }) {
  return (
    <div className="g-stats">
      {items.map((it, i) => (
        <div key={it.key} className={`g-stat g-stat--${it.tone || "neutral"}`} style={{ "--i": i }}>
          <div className="g-stat__head">
            <span className="g-stat__icon"><Ico n={it.icon || "chart"} /></span>
            <span className="g-stat__label">{it.label}</span>
            {it.pill ? <span className={`g-stat__pill g-stat__pill--${it.pillTone || "neutral"}`}>{it.pill}</span> : null}
          </div>
          <div className="g-stat__value">{loading ? <span className="g-skel g-skel--num" /> : <AnimatedValue value={it.value} duration={700} />}</div>
          {typeof it.bar === "number" && (
            <div className="g-stat__bar" aria-hidden="true"><span style={{ width: `${Math.max(0, Math.min(100, it.bar))}%` }} /></div>
          )}
          {Array.isArray(it.dist) && (
            <div className="g-stat__dist" aria-label="Répartition">
              {it.dist.map((n, k) => {
                const tot = it.dist.reduce((a, b) => a + b, 0) || 1;
                return <span key={k} className={`g-stat__seg g-stat__seg--${k}`} style={{ flexGrow: Math.max(n / tot, 0.02) }} title={`${["< 50 %", "50–79 %", "≥ 80 %"][k]} : ${n}`} />;
              })}
            </div>
          )}
          {it.hint ? <div className="g-stat__hint">{it.hint}</div> : null}
        </div>
      ))}
    </div>
  );
}
