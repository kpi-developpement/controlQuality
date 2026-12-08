import React from "react";

/** Lignes fantômes à la géométrie du tableau (au lieu d'un texte « Chargement… »). */
export default function SkeletonRows({ rows = 8, cols = 8 }) {
  return Array.from({ length: rows }).map((_, r) => (
    <tr key={`sk${r}`} className="g-skelrow" aria-hidden="true">
      {Array.from({ length: cols }).map((__, c) => (
        <td key={c}><span className="g-skel" style={{ width: `${40 + ((r * 7 + c * 13) % 50)}%` }} /></td>
      ))}
    </tr>
  ));
}
