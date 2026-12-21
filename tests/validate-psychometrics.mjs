import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DIMENSION_IDS } from '../js/core/scoring.js';
import { weightedCosineSimilarity, rankMatches } from '../js/core/matching.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const loadJson = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf-8'));

const careers = loadJson('data/core/careers.json').careers;
const archetypes = loadJson('data/core/archetypes.json').archetypes;
const figures = loadJson('data/core/figures.json').figures;

let failed = false;

// 1. Pairwise Cosine Separation Check (threshold <= 0.96)
console.log('--- 1. PAIRWISE COSINE SEPARATION (25 CAREERS) ---');
let maxPair = { a: '', b: '', cos: -1 };
const collisions = [];
for (let i = 0; i < careers.length; i++) {
  for (let j = i + 1; j < careers.length; j++) {
    const cos = weightedCosineSimilarity(careers[i].targetVector, careers[j].targetVector, null);
    if (cos > maxPair.cos) {
      maxPair = { a: careers[i].slug, b: careers[j].slug, cos };
    }
    if (cos > 0.96) {
      collisions.push({ a: careers[i].slug, b: careers[j].slug, cos });
    }
  }
}
console.log(`Max pairwise cosine: ${maxPair.a} <-> ${maxPair.b} = ${maxPair.cos.toFixed(3)}`);
if (collisions.length) {
  failed = true;
  console.error('❌ Collinear career pairs (> 0.96):', collisions);
} else {
  console.log('✅ All 300 career pairs separated (cos <= 0.96).');
}

// 2. Deterministic Top-1 Reachability
console.log('\n--- 2. DETERMINISTIC TOP-1 REACHABILITY ---');
const checkReachability = (label, entities) => {
  const unreachable = [];
  for (const e of entities) {
    const top = rankMatches(e.targetVector, entities, { limit: 1 })[0];
    if (top.slug !== e.slug) {
      unreachable.push({ slug: e.slug, beatenBy: top.slug, score: top.score });
    }
  }
  if (unreachable.length) {
    failed = true;
    console.error(`❌ ${label} unreachable as Top 1:`, unreachable);
  } else {
    console.log(`✅ ${entities.length}/${entities.length} ${label} reachable as Top 1.`);
  }
};
checkReachability('careers', careers);
checkReachability('archetypes', archetypes);
checkReachability('figures', figures);

// 3. Deterministic Monte Carlo Simulation (10,000 profiles)
// Seeded PRNG (mulberry32) for reproducible CI results
function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(42026);
const SAMPLES = 10000;

const top1Career = Object.fromEntries(careers.map((c) => [c.slug, 0]));
const top3Career = Object.fromEntries(careers.map((c) => [c.slug, 0]));
const top1Arch = Object.fromEntries(archetypes.map((a) => [a.slug, 0]));

for (let i = 0; i < SAMPLES; i++) {
  const vec = {};
  if (i % 2 === 0) {
    // Uniform-like random profile
    for (const id of DIMENSION_IDS) {
      vec[id] = (rand() * 2 - 1) * 0.95;
    }
  } else {
    // Semi-structured profile around a random career with noise
    const anchor = careers[Math.floor(rand() * careers.length)].targetVector;
    for (const id of DIMENSION_IDS) {
      const noise = (rand() + rand() - 1) * 0.9;
      vec[id] = Math.max(-1, Math.min(1, anchor[id] + noise));
    }
  }

  const cRank = rankMatches(vec, careers, { limit: 3 });
  top1Career[cRank[0].slug] += 1;
  for (const m of cRank) top3Career[m.slug] += 1;

  const aRank = rankMatches(vec, archetypes, { limit: 1 });
  top1Arch[aRank[0].slug] += 1;
}

console.log(`\n--- 3. MONTE CARLO DISTRIBUTION (${SAMPLES} PROFILES) ---`);
const hidden = [];
const dominant = [];
const careerRows = careers.map((c) => ({
  slug: c.slug,
  t1: (top1Career[c.slug] / SAMPLES) * 100,
  t3: (top3Career[c.slug] / SAMPLES) * 100,
})).sort((a, b) => b.t1 - a.t1);

for (const row of careerRows) {
  console.log(`  ${row.slug.padEnd(28)} Top1: ${row.t1.toFixed(2).padStart(5)}%  |  Top3: ${row.t3.toFixed(2).padStart(5)}%`);
  if (row.t3 < 0.5) hidden.push(row);
  if (row.t1 > 25) dominant.push(row);
}

console.log('\n--- ARCHETYPES TOP-1 ---');
for (const a of archetypes) {
  const pct = (top1Arch[a.slug] / SAMPLES) * 100;
  console.log(`  ${a.slug.padEnd(24)} Top1: ${pct.toFixed(2).padStart(5)}%`);
}

if (hidden.length) {
  console.warn('\n⚠️ Careers with Top-3 frequency < 0.5%:', hidden);
}
if (dominant.length) {
  console.warn('\n⚠️ Careers with Top-1 frequency > 25%:', dominant);
}

if (failed) {
  process.exit(1);
}
console.log('\n✅ Psychometric validation complete.');
