import { CLIP_GEOMETRY } from './clip-geometry'

// The in-page part of the clip probe: finds every element whose own text is exactly `text` (through shadow roots) and
// reports each ancestor that clips its glyphs. Returns JS source for page.evaluate.
export const probeScript = (text: string, debug = false): string => `((text) => {
  globalThis.__dbg = ${debug ? 'true' : 'false'};
  const found = [];
  const walk = (root) => root.childNodes.forEach((n) => {
    if (n.nodeType === 1) {
      const own = [...n.childNodes].filter((c) => c.nodeType === 3).map((c) => c.textContent).join('').trim();
      if (own === text) found.push(n);
      if (n.shadowRoot) walk(n.shadowRoot);
    }
    walk(n);
  });
  walk(document);
  const problems = [];
  let crop = null;
  ${CLIP_GEOMETRY}
  // The box of the glyphs: a Range over the element's own text nodes (the element box of a full-width label is wider).
  const glyphs = (el) => {
    const boxes = [...el.childNodes].filter((c) => c.nodeType === 3 && c.textContent.trim()).flatMap((c) => {
      const range = document.createRange();
      range.selectNodeContents(c);
      return [...range.getClientRects()];
    });
    return { left: Math.min(...boxes.map((b) => b.left)), top: Math.min(...boxes.map((b) => b.top)), right: Math.max(...boxes.map((b) => b.right)), bottom: Math.max(...boxes.map((b) => b.bottom)) };
  };
  found.forEach((el, i) => {
    el.scrollIntoView({ block: 'center' });
    const r = glyphs(el);
    if (i === 0) crop = { x: Math.max(0, r.left - 40), y: Math.max(0, r.top - 40), width: r.right - r.left + 80, height: r.bottom - r.top + 80 };
    let a = el.parentNode;
    while (a) {
      if (a.nodeType === 11) { a = a.host; continue; }
      if (a.nodeType === 1) {
        const cs = getComputedStyle(a);
        if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') {
          const b = a.getBoundingClientRect();
          const tag = a.tagName.toLowerCase();
          if (globalThis.__dbg) problems.push('DBG [' + i + '] ' + tag + ' glyphs=' + [r.left, r.top, r.right, r.bottom].map(Math.round) + ' box=' + [b.left, b.top, b.right, b.bottom].map(Math.round));
          const rad = parseFloat(cs.borderTopLeftRadius) || 0;
          for (const kind of clipProblems(r, b, rad)) {
            if (kind === 'box') problems.push('"' + text + '" [' + i + '] is cut by the box of <' + tag + '> (' + Math.round(r.left - b.left) + ',' + Math.round(r.top - b.top) + ',' + Math.round(b.right - r.right) + ',' + Math.round(b.bottom - r.bottom) + ' px free left,top,right,bottom)');
            else problems.push('"' + text + '" [' + i + '] glyphs are cut by the rounded corner (radius ' + rad + 'px) of <' + tag + '>');
          }
        }
      }
      a = a.parentNode;
    }
  });
  return { count: found.length, problems, crop };
})(${JSON.stringify(text)})`
