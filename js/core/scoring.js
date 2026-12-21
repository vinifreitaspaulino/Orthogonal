/**
 * Orthogonal Core — Scoring Engine (100% pure, isomorphic: Browser + Node.js)
 */

export const INTEREST_IDS = ['D01', 'D02', 'D03', 'D04', 'D05', 'D06'];
export const STYLE_IDS = ['E01', 'E02', 'E03', 'E04', 'E05', 'E06'];
export const DIMENSION_IDS = [...INTEREST_IDS, ...STYLE_IDS];

const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

/**
 * Compute mean target vector across careers (or any entity list) for distinctive traits.
 */
export function computeMeanVector(entities = []) {
  const mean = {};
  for (const id of DIMENSION_IDS) {
    mean[id] = 0;
  }
  if (!entities.length) return mean;

  for (const entity of entities) {
    const vec = entity.targetVector || {};
    for (const id of DIMENSION_IDS) {
      mean[id] += Number(vec[id] ?? 0);
    }
  }
  for (const id of DIMENSION_IDS) {
    mean[id] = mean[id] / entities.length;
  }
  return mean;
}

/**
 * Normalize 0..100 interests and -100..+100 styles into [-1, +1]^12.
 */
export function normalizeScores(interests, styles) {
  const normalizedVector = {};
  for (const id of INTEREST_IDS) {
    const val = Number(interests[id] ?? 50);
    normalizedVector[id] = clamp((val - 50) / 50, -1, 1);
  }
  for (const id of STYLE_IDS) {
    const val = Number(styles[id] ?? 0);
    normalizedVector[id] = clamp(val / 100, -1, 1);
  }
  return normalizedVector;
}

/**
 * Split normalized vector [-1, +1]^12 back into interests (0..100) and styles (-100..+100).
 */
export function denormalizeVector(normalizedVector) {
  const interests = {};
  const styles = {};
  for (const id of INTEREST_IDS) {
    interests[id] = Math.round(clamp((Number(normalizedVector[id] ?? 0) * 50) + 50, 0, 100) * 10) / 10;
  }
  for (const id of STYLE_IDS) {
    styles[id] = Math.round(clamp(Number(normalizedVector[id] ?? 0) * 100, -100, 100) * 10) / 10;
  }
  return { interests, styles };
}

/**
 * Compute Euclidean norm of a 12D normalized vector.
 */
export function vectorNorm(vec) {
  let sumSq = 0;
  for (const id of DIMENSION_IDS) {
    const v = Number(vec[id] ?? 0);
    sumSq += v * v;
  }
  return Math.sqrt(sumSq);
}

/**
 * Compute top distinctive traits relative to reference mean vector (careers mean).
 */
export function computeDistinctiveTraits(normalizedVector, careers = [], limit = 3) {
  const meanVec = computeMeanVector(careers);
  const deltas = DIMENSION_IDS.map((dimensionId) => {
    const userVal = Number(normalizedVector[dimensionId] ?? 0);
    const meanVal = Number(meanVec[dimensionId] ?? 0);
    return {
      dimensionId,
      userVal,
      meanVal,
      deltaFromMean: Math.round((userVal - meanVal) * 100) / 100,
      absDelta: Math.abs(userVal - meanVal),
    };
  });

  deltas.sort((a, b) => b.absDelta - a.absDelta);
  return deltas.slice(0, limit).map(({ dimensionId, deltaFromMean, userVal, meanVal }) => ({
    dimensionId,
    deltaFromMean,
    userVal,
    meanVal,
  }));
}

/**
 * Build a profile object directly from decoded scores (used by #/result?v=... and #/compare).
 */
export function buildProfileFromScores(scores, careers = []) {
  const interests = {};
  const styles = {};
  for (const id of INTEREST_IDS) {
    interests[id] = clamp(Number(scores[id] ?? 50), 0, 100);
  }
  for (const id of STYLE_IDS) {
    styles[id] = clamp(Number(scores[id] ?? 0), -100, 100);
  }
  const normalizedVector = normalizeScores(interests, styles);
  const norm = vectorNorm(normalizedVector);
  return {
    interests,
    styles,
    normalizedVector,
    vectorNorm: norm,
    neutralRatio: null,
    isLowDifferentiation: norm < 0.05,
    distinctiveTraits: computeDistinctiveTraits(normalizedVector, careers),
  };
}

/**
 * Compute full psychometric profile from Likert answers (-2..+2).
 */
export function computeProfile(answers, questions, dimensions, careers = []) {
  const dimMap = new Map((dimensions || []).map((d) => [d.id, d]));
  const sums = {};
  const weightTotals = {};

  for (const id of DIMENSION_IDS) {
    sums[id] = 0;
    weightTotals[id] = 0;
  }

  let answeredCount = 0;
  let neutralCount = 0;

  for (const q of questions) {
    if (!Object.prototype.hasOwnProperty.call(answers, q.id)) continue;
    const raw = Number(answers[q.id]);
    if (!Number.isFinite(raw) || raw < -2 || raw > 2) continue;

    answeredCount += 1;
    if (raw === 0) neutralCount += 1;

    const rPrime = q.reverse ? -raw : raw;
    const w = Number(q.weight ?? 1.0);
    const dim = dimMap.get(q.dimensionId);
    const isUnipolar = dim ? dim.scale === 'unipolar' : INTEREST_IDS.includes(q.dimensionId);

    if (isUnipolar) {
      sums[q.dimensionId] += w * (rPrime + 2);
      weightTotals[q.dimensionId] += 4 * w;
    } else {
      sums[q.dimensionId] += w * rPrime;
      weightTotals[q.dimensionId] += 2 * w;
    }
  }

  const interests = {};
  const styles = {};

  for (const id of INTEREST_IDS) {
    const denom = weightTotals[id];
    const score = denom > 0 ? (sums[id] / denom) * 100 : 50;
    interests[id] = Math.round(clamp(score, 0, 100) * 10) / 10;
  }

  for (const id of STYLE_IDS) {
    const denom = weightTotals[id];
    const score = denom > 0 ? (sums[id] / denom) * 100 : 0;
    styles[id] = Math.round(clamp(score, -100, 100) * 10) / 10;
  }

  const normalizedVector = normalizeScores(interests, styles);
  const neutralRatio = answeredCount > 0 ? neutralCount / answeredCount : 1;
  const norm = vectorNorm(normalizedVector);
  const isLowDifferentiation = neutralRatio >= 0.7 || norm < 0.05;
  const distinctiveTraits = computeDistinctiveTraits(normalizedVector, careers);

  return {
    interests,
    styles,
    normalizedVector,
    vectorNorm: norm,
    neutralRatio,
    isLowDifferentiation,
    distinctiveTraits,
  };
}

/**
 * Flatten interests & styles into a single 12-key map.
 */
export function flattenScores(profile) {
  return {
    ...profile.interests,
    ...profile.styles,
  };
}

/**
 * Deterministic interleaved quiz order so no two consecutive questions share the same dimension.
 */
export function buildQuizSequence(questions, mode = 'quick') {
  const filtered = mode === 'full'
    ? [...questions]
    : questions.filter((q) => q.tier === 'quick');

  // Group by dimensionId in canonical order
  const groups = new Map();
  for (const id of DIMENSION_IDS) {
    groups.set(id, []);
  }
  for (const q of filtered) {
    if (!groups.has(q.dimensionId)) groups.set(q.dimensionId, []);
    groups.get(q.dimensionId).push(q);
  }

  // Deterministic pseudo-random rotation per round so interests & styles alternate naturally
  const roundOrder = [
    ['D01', 'E01', 'D02', 'E02', 'D03', 'E03', 'D04', 'E04', 'D05', 'E05', 'D06', 'E06'],
    ['D04', 'E05', 'D02', 'E03', 'D06', 'E01', 'D01', 'E06', 'D05', 'E02', 'D03', 'E04'],
    ['D06', 'E02', 'D03', 'E06', 'D01', 'E04', 'D05', 'E01', 'D04', 'E03', 'D02', 'E05'],
    ['D02', 'E06', 'D05', 'E04', 'D04', 'E02', 'D03', 'E05', 'D06', 'E03', 'D01', 'E01'],
    ['D03', 'E01', 'D06', 'E05', 'D02', 'E04', 'D01', 'E02', 'D04', 'E06', 'D05', 'E03'],
  ];

  const maxRounds = Math.max(...Array.from(groups.values()).map((g) => g.length));
  const result = [];

  for (let r = 0; r < maxRounds; r++) {
    const order = roundOrder[r % roundOrder.length];
    for (const dimId of order) {
      const bucket = groups.get(dimId);
      if (bucket && bucket[r]) {
        result.push(bucket[r]);
      }
    }
  }

  return result;
}
