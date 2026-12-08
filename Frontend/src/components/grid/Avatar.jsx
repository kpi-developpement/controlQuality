import React from "react";

const hue = (s) => { let h = 0; for (const c of String(s || "")) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const initialsOf = (name) => {
  const p = String(name || "").trim().split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] || "?") + (p[1]?.[0] || "")).toUpperCase();
};

/** Pastille d'initiales, teinte stable par nom. */
export default function Avatar({ name, size = 24 }) {
  const h = hue(name);
  return (
    <span className="g-avatar" aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.4), "--av-h": h }}>
      {initialsOf(name)}
    </span>
  );
}

/** Nom + avatar + sous-titre, avec carte d'aperçu au survol. */
export function Person({ name, sub, preview }) {
  return (
    <span className="g-person" tabIndex={preview ? 0 : undefined}>
      <Avatar name={name} />
      <span className="g-person__txt">
        <span className="g-person__name">{name || "—"}</span>
        {sub ? <span className="g-person__sub">{sub}</span> : null}
      </span>
      {preview ? <span className="g-peek" role="tooltip">{preview}</span> : null}
    </span>
  );
}
