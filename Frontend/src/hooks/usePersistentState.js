import { useEffect, useState } from "react";

/**
 * État conservé pendant la session du navigateur (sessionStorage) :
 * les filtres restent appliqués quand on change d'onglet puis qu'on revient.
 */
export default function usePersistentState(key, initial) {
  const k = `kcq:state:${key}`;
  const [value, setValue] = useState(() => {
    try {
      const raw = sessionStorage.getItem(k);
      if (raw !== null) return JSON.parse(raw);
    } catch { /* stockage indisponible */ }
    return typeof initial === "function" ? initial() : initial;
  });
  useEffect(() => {
    try { sessionStorage.setItem(k, JSON.stringify(value)); } catch { /* stockage indisponible */ }
  }, [k, value]);
  return [value, setValue];
}
