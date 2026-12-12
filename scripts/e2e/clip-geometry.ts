// The probe's clip geometry as plain JS, so it runs in the browser unchanged (tsx would add helpers a function passed
// to page.evaluate lacks) and in Vitest through `new Function`. `text` is the box of the glyphs (a Range over the
// element's own text nodes), never the element box: a full-width label in a pill is fine while its glyphs are.
// A radius is clamped to half the smaller side, as CSS renders it (a pill's 999px is its half height).
export const CLIP_GEOMETRY = `function clipProblems(text, box, radius) {
  const slack = 0.25;
  if (text.left < box.left - slack || text.right > box.right + slack || text.top < box.top - slack || text.bottom > box.bottom + slack) return ['box'];
  const rad = Math.min(radius, (box.right - box.left) / 2, (box.bottom - box.top) / 2);
  if (rad <= 0) return [];
  const corners = [[text.left, text.top, box.left, box.top, 1, 1], [text.right, text.top, box.right, box.top, -1, 1], [text.left, text.bottom, box.left, box.bottom, 1, -1], [text.right, text.bottom, box.right, box.bottom, -1, -1]];
  for (const [x, y, bx, by, sx, sy] of corners) {
    const dx = (x - bx) * sx, dy = (y - by) * sy;
    if (dx < rad && dy < rad && Math.hypot(rad - dx, rad - dy) > rad + slack) return ['corner'];
  }
  return [];
}`
