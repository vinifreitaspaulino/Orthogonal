import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DIMENSION_IDS } from '../js/core/scoring.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const loadJson = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf-8'));

const errors = [];
const assert = (cond, msg) => { if (!cond) errors.push(msg); };

const coreDims = loadJson('data/core/dimensions.json').dimensions;
const coreQuestions = loadJson('data/core/questions.json').questions;
const coreCareers = loadJson('data/core/careers.json').careers;
const coreArchetypes = loadJson('data/core/archetypes.json').archetypes;
const coreFigures = loadJson('data/core/figures.json').figures;

const i18nUi = loadJson('data/i18n/pt-BR/ui.json');
const i18nDims = loadJson('data/i18n/pt-BR/dimensions.json');
const i18nQuestions = loadJson('data/i18n/pt-BR/questions.json');
const i18nCareers = loadJson('data/i18n/pt-BR/careers.json');
const i18nArchetypes = loadJson('data/i18n/pt-BR/archetypes.json');
const i18nFigures = loadJson('data/i18n/pt-BR/figures.json');
const i18nMeth = loadJson('data/i18n/pt-BR/methodology.json');

// 1. Dimensions check
assert(coreDims.length === 12, `Expected 12 dimensions, got ${coreDims.length}`);
for (const d of coreDims) {
  assert(DIMENSION_IDS.includes(d.id), `Unknown dimension id ${d.id}`);
  assert(i18nDims[d.id], `Missing pt-BR text for dimension ${d.id}`);
  assert(Boolean(i18nDims[d.id]?.name), `Missing name for dimension ${d.id}`);
  assert(Boolean(i18nDims[d.id]?.description), `Missing description for dimension ${d.id}`);
  if (d.scale === 'bipolar') {
    assert(Boolean(i18nDims[d.id]?.leftPole && i18nDims[d.id]?.rightPole), `Missing poles for ${d.id}`);
  }
}

// 2. Questions check & exact balance (3 quick, 2 full, 2 reverse per dim)
assert(coreQuestions.length === 60, `Expected 60 questions, got ${coreQuestions.length}`);
const seenQ = new Set();
for (const q of coreQuestions) {
  assert(!seenQ.has(q.id), `Duplicate question id ${q.id}`);
  seenQ.add(q.id);
  const t = i18nQuestions[q.id];
  assert(Boolean(t), `Missing pt-BR entry for ${q.id}`);
  assert(typeof t?.statement === 'string' && t.statement.trim().length > 10, `Short/missing statement in ${q.id}`);
  for (const field of ['agree', 'exampleAgree', 'disagree', 'exampleDisagree', 'remember']) {
    assert(typeof t?.help?.[field] === 'string' && t.help[field].trim().length > 10, `Missing/short help.${field} in ${q.id}`);
  }
}
for (const dimId of DIMENSION_IDS) {
  const qs = coreQuestions.filter((q) => q.dimensionId === dimId);
  const quickCount = qs.filter((q) => q.tier === 'quick').length;
  const fullCount = qs.filter((q) => q.tier === 'full').length;
  const reverseCount = qs.filter((q) => q.reverse === true).length;
  assert(qs.length === 5, `Dimension ${dimId} expected 5 questions, got ${qs.length}`);
  assert(quickCount === 3, `Dimension ${dimId} expected 3 quick items, got ${quickCount}`);
  assert(fullCount === 2, `Dimension ${dimId} expected 2 full items, got ${fullCount}`);
  assert(reverseCount === 2, `Dimension ${dimId} expected 2 reverse items, got ${reverseCount}`);
}

// 3. Careers (25)
assert(coreCareers.length === 25, `Expected 25 careers, got ${coreCareers.length}`);
const careerSlugs = new Set(coreCareers.map((c) => c.slug));
for (const c of coreCareers) {
  for (const id of DIMENSION_IDS) {
    const v = c.targetVector?.[id];
    const w = c.weights?.[id];
    assert(typeof v === 'number' && v >= -1 && v <= 1, `Career ${c.slug} invalid vector[${id}]=${v}`);
    assert(typeof w === 'number' && w > 0 && w <= 2, `Career ${c.slug} invalid weight[${id}]=${w}`);
  }
  const tx = i18nCareers[c.slug];
  assert(Boolean(tx), `Missing pt-BR text for career ${c.slug}`);
  for (const f of ['title', 'tagline', 'summary']) {
    assert(typeof tx?.[f] === 'string' && tx[f].trim().length > 5, `Career ${c.slug} missing ${f}`);
  }
  for (const f of ['dailyWork', 'energizers', 'frictionPoints', 'beginnerPath', 'seniorPath']) {
    assert(Array.isArray(tx?.[f]) && tx[f].length >= 2, `Career ${c.slug} needs >=2 items in ${f}`);
  }
  for (const rs of tx?.relatedSlugs || []) {
    assert(careerSlugs.has(rs), `Career ${c.slug} references unknown relatedSlug ${rs}`);
  }
}

// 4. Archetypes (8)
assert(coreArchetypes.length === 8, `Expected 8 archetypes, got ${coreArchetypes.length}`);
for (const a of coreArchetypes) {
  for (const id of DIMENSION_IDS) {
    const v = a.targetVector?.[id];
    assert(typeof v === 'number' && v >= -1 && v <= 1, `Archetype ${a.slug} invalid vector[${id}]=${v}`);
  }
  const tx = i18nArchetypes[a.slug];
  assert(Boolean(tx?.name && tx?.tagline && tx?.description), `Missing pt-BR fields for archetype ${a.slug}`);
}

// 5. Figures (12)
assert(coreFigures.length === 12, `Expected 12 figures, got ${coreFigures.length}`);
for (const f of coreFigures) {
  for (const id of DIMENSION_IDS) {
    const v = f.targetVector?.[id];
    assert(typeof v === 'number' && v >= -1 && v <= 1, `Figure ${f.slug} invalid vector[${id}]=${v}`);
  }
  const tx = i18nFigures[f.slug];
  assert(Boolean(tx?.name && tx?.role && tx?.summary && tx?.contribution), `Missing pt-BR fields for figure ${f.slug}`);
}

// 6. UI & Methodology sanity
assert(Boolean(i18nUi?.home?.title && i18nUi?.quiz?.scale?.length === 5), 'Invalid ui.json structure');
assert(Array.isArray(i18nMeth?.sections) && i18nMeth.sections.length >= 4, 'Invalid methodology.json structure');

if (errors.length) {
  console.error('❌ DATA VALIDATION FAILED:');
  for (const e of errors) console.error('  -', e);
  process.exit(1);
}

console.log('✅ Data validation passed: 12 dims, 60 questions (3Q/2F/2R each), 25 careers, 8 archetypes, 12 figures, 100% pt-BR parity.');
