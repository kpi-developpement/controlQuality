// components/fx/textFx.js — texte vivant (appelé par InteractiveFX)
//  - titres de page : effet « décodage » (glyphes aléatoires qui se résolvent de gauche à droite)
//  - valeurs KPI : comptage de 0 jusqu'à la valeur affichée
// On ne touche qu'aux nœuds texte, et on rend la main à React dès qu'il modifie le texte :
// chaque image vérifie que le nœud contient encore ce que l'on y a écrit, sinon on s'arrête.

const TITLE_SEL = ".page-title,.dash-head__title";
const VALUE_SEL = ".g-stat__value,.stat-card__value,.mini-stat__value,.dash-count__value,.dash-hero__value,.dash-rate__value";
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+<>/";

const written = new WeakMap(); // nœud texte -> dernière valeur écrite par nous
const running = new WeakMap(); // nœud texte -> id requestAnimationFrame

function textNodes(el) {
  const out = [];
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement?.closest("svg") || !n.nodeValue.trim() ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  while (w.nextNode()) out.push(w.currentNode);
  return out;
}

function stop(node) {
  const id = running.get(node);
  if (id) cancelAnimationFrame(id);
  running.delete(node);
}

function animate(node, finalStr, duration, render) {
  stop(node);
  const t0 = performance.now();
  const step = (now) => {
    if (node.nodeValue !== (written.get(node) ?? node.nodeValue)) { running.delete(node); return; } // React a repris la main
    const p = Math.min(1, (now - t0) / duration);
    const s = p >= 1 ? finalStr : render(p);
    node.nodeValue = s;
    written.set(node, s);
    if (p < 1) running.set(node, requestAnimationFrame(step));
    else running.delete(node);
  };
  written.set(node, node.nodeValue);
  running.set(node, requestAnimationFrame(step));
}

export function scramble(el) {
  for (const node of textNodes(el)) {
    const final = node.nodeValue;
    animate(node, final, 650, (p) => {
      const solved = Math.floor(final.length * p);
      let s = "";
      for (let i = 0; i < final.length; i++) {
        const c = final[i];
        s += i < solved || c === " " ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      return s;
    });
  }
}

const NUM_RE = /-?\d[\d\s\u00a0\u202f]*(?:[.,]\d+)?/;

export function countUp(el) {
  for (const node of textNodes(el)) {
    const final = node.nodeValue;
    const m = final.match(NUM_RE);
    if (!m) continue;
    const raw = m[0].replace(/[\s\u00a0\u202f]+$/, "");
    const decSep = /[.,]\d+$/.test(raw) ? raw.match(/[.,](?=\d+$)/)[0] : "";
    const decimals = decSep ? raw.split(decSep).pop().length : 0;
    const grouped = /[\s\u00a0\u202f]\d/.test(raw);
    const target = parseFloat(raw.replace(/[\s\u00a0\u202f]/g, "").replace(",", "."));
    if (!Number.isFinite(target) || target === 0) continue;
    const pre = final.slice(0, m.index), post = final.slice(m.index + raw.length);
    const fmt = (v) => {
      let s = grouped
        ? v.toLocaleString("fr-FR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
        : v.toFixed(decimals);
      if (!grouped && decSep === ",") s = s.replace(".", ",");
      return pre + s + post;
    };
    animate(node, final, 900, (p) => fmt(target * (1 - Math.pow(1 - p, 3))));
  }
}

/** Observe la zone de contenu : nouveaux titres → décodage, nouvelles valeurs KPI → comptage. */
export function watchText(root) {
  if (!root || typeof MutationObserver === "undefined") return () => {};
  const seen = new WeakSet();
  const handleEl = (el) => {
    if (!(el instanceof Element)) return;
    const titles = el.matches(TITLE_SEL) ? [el] : el.querySelectorAll(TITLE_SEL);
    titles.forEach((t) => { if (!seen.has(t)) { seen.add(t); scramble(t); } });
    const vals = el.matches(VALUE_SEL) ? [el] : el.querySelectorAll(VALUE_SEL);
    vals.forEach((v) => countUp(v));
  };
  const mo = new MutationObserver((records) => {
    const vals = new Set(), titles = new Set();
    // Texte modifié à l'intérieur d'un titre / d'une valeur (composant réutilisé, données rechargées)
    const route = (node) => {
      const host = node?.nodeType === 1 ? node : node?.parentElement;
      if (!host) return;
      const t = host.closest(TITLE_SEL); if (t) titles.add(t);
      const v = host.closest(VALUE_SEL); if (v) vals.add(v);
    };
    for (const r of records) {
      if (r.type === "childList") {
        r.addedNodes.forEach((n) => {
          if (n.nodeType === 1) { handleEl(n); route(n.parentElement); }
          else if (n.nodeType === 3) route(n);
        });
      } else if (r.type === "characterData") {
        if (r.target.nodeValue === written.get(r.target)) continue; // notre propre écriture
        route(r.target);
      }
    }
    titles.forEach((t) => scramble(t));
    vals.forEach((v) => countUp(v));
  });
  mo.observe(root, { childList: true, subtree: true, characterData: true });
  handleEl(root);
  return () => mo.disconnect();
}
