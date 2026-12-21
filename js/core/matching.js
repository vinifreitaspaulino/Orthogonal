/**
 * Orthogonal Core — Vector Matching Engine (100% pure, isomorphic: Browser + Node.js)
 */

import { DIMENSION_IDS } from './scoring.js';

const EPS = 1e-9;

/**
 * Weighted cosine similarity between two 12D vectors in [-1, +1].
 */
export function weightedCosineSimilarity(vecA, vecB, weights = null) {
  let dot = 0;
  let normASq = 0;
  let normBSq = 0;

  for (const id of DIMENSION_IDS) {
    const w = weights ? Number(weights[id] ?? 1.0) : 1.0;
    const a = Number(vecA[id] ?? 0);
    const b = Number(vecB[id] ?? 0);
    dot += w * a * b;
    normASq += w * a * a;
    normBSq += w * b * b;
  }

  const denom = Math.sqrt(normASq) * Math.sqrt(normBSq);
  if (denom < EPS) return 0;
  return dot / denom;
}

/**
 * Normalized weighted Euclidean distance in [0, 1].
 */
export function weightedEuclideanDistance(vecA, vecB, weights = null) {
  let sumSq = 0;
  let weightSum = 0;

  for (const id of DIMENSION_IDS) {
    const w = weights ? Number(weights[id] ?? 1.0) : 1.0;
    const diff = Number(vecA[id] ?? 0) - Number(vecB[id] ?? 0);
    sumSq += w * diff * diff;
    weightSum += w;
  }

  if (weightSum < EPS) return 0;
  return Math.sqrt(sumSq / (4 * weightSum));
}

/**
 * Combined affinity score in [0, 100]: 65% cosine direction + 35% Euclidean proximity.
 */
export function computeAffinity(userVec, targetVec, weights = null) {
  const cosine = weightedCosineSimilarity(userVec, targetVec, weights);
  const euclidean = weightedEuclideanDistance(userVec, targetVec, weights);
  const score = 100 * (0.65 * ((cosine + 1) / 2) + 0.35 * (1 - euclidean));
  return {
    score: Math.round(score * 10) / 10,
    cosine: Math.round(cosine * 1000) / 1000,
    euclidean: Math.round(euclidean * 1000) / 1000,
  };
}

/**
 * Rank entities (careers, archetypes, or figures) against a normalized user vector.
 */
export function rankMatches(normalizedVector, entities = [], options = {}) {
  const { limit = null } = options;

  const ranked = entities.map((entity) => {
    const target = entity.targetVector || {};
    const weights = entity.weights || null;
    const { score, cosine, euclidean } = computeAffinity(normalizedVector, target, weights);

    // Compute per-dimension alignment contribution and divergence
    const dimStats = DIMENSION_IDS.map((id) => {
      const w = weights ? Number(weights[id] ?? 1.0) : 1.0;
      const u = Number(normalizedVector[id] ?? 0);
      const t = Number(target[id] ?? 0);
      const diff = Math.abs(u - t);
      // Alignment rewards agreement in the same direction with high weight
      const alignScore = w * (u * t + (1 - diff) * 0.5);
      // Friction penalizes strong opposite polarity weighted by role importance
      const frictionScore = w * diff;
      return { id, alignScore, frictionScore, diff };
    });

    const topAlignments = [...dimStats]
      .sort((a, b) => b.alignScore - a.alignScore)
      .slice(0, 2)
      .map((d) => d.id);

    const topFrictions = [...dimStats]
      .sort((a, b) => b.frictionScore - a.frictionScore)
      .slice(0, 1)
      .map((d) => d.id);

    return {
      slug: entity.slug,
      score,
      cosine,
      euclidean,
      topAlignments,
      topFrictions,
    };
  });

  ranked.sort((a, b) => b.score - a.score || b.cosine - a.cosine || a.slug.localeCompare(b.slug));
  return limit ? ranked.slice(0, limit) : ranked;
}

/**
 * Compare two normalized 12D vectors for the #/compare view.
 */
export function compareVectors(vecA, vecB) {
  const { score: similarityPct, cosine, euclidean } = computeAffinity(vecA, vecB, null);
  const deltas = {};
  const entries = [];

  for (const id of DIMENSION_IDS) {
    const a = Number(vecA[id] ?? 0);
    const b = Number(vecB[id] ?? 0);
    const delta = Math.round((a - b) * 100) / 100;
    deltas[id] = delta;
    entries.push({ id, absDelta: Math.abs(a - b) });
  }

  const sortedByClose = [...entries].sort((x, y) => x.absDelta - y.absDelta);
  const sortedByFar = [...entries].sort((x, y) => y.absDelta - x.absDelta);

  return {
    similarityPct,
    cosine,
    euclidean,
    deltas,
    biggestOverlap: sortedByClose.slice(0, 3).map((e) => e.id),
    biggestDivergence: sortedByFar.slice(0, 3).map((e) => e.id),
  };
}
