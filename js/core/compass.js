/**
 * Orthogonal Core — 2D Prediger Compass Projection (100% pure, isomorphic)
 */

const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

/**
 * Project a 12D normalized vector [-1, +1]^12 onto Prediger 2D coordinates [-100, +100]^2.
 *
 * X axis: Coisas/Sistemas (left, -) vs Pessoas/Negócio (right, +)
 * Y axis: Dados/Estrutura (bottom, -) vs Ideias/Exploração (top, +)
 */
export function computeCompass(u) {
  const rawX =
    0.35 * Number(u.D06 ?? 0) +
    0.15 * Number(u.D02 ?? 0) +
    0.20 * Number(u.E04 ?? 0) +
    0.20 * Number(u.E05 ?? 0) -
    0.30 * Number(u.D04 ?? 0) -
    0.20 * Number(u.D01 ?? 0) -
    0.15 * Number(u.D05 ?? 0);

  const rawY =
    -0.35 * Number(u.E01 ?? 0) +
    0.30 * Number(u.E03 ?? 0) +
    0.25 * Number(u.D02 ?? 0) +
    0.15 * Number(u.E06 ?? 0) -
    0.30 * Number(u.D03 ?? 0) -
    0.20 * Number(u.D05 ?? 0);

  const x = Math.round(clamp(rawX, -1, 1) * 100);
  const y = Math.round(clamp(rawY, -1, 1) * 100);

  let quadrantId;
  if (Math.abs(x) < 8 && Math.abs(y) < 8) {
    quadrantId = 'center';
  } else if (x >= 0 && y >= 0) {
    quadrantId = 'people_ideas';
  } else if (x < 0 && y >= 0) {
    quadrantId = 'things_ideas';
  } else if (x < 0 && y < 0) {
    quadrantId = 'things_data';
  } else {
    quadrantId = 'people_data';
  }

  return { x, y, quadrantId };
}
