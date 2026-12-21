import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  DIMENSION_IDS,
  INTEREST_IDS,
  STYLE_IDS,
  computeProfile,
  buildQuizSequence,
  flattenScores,
} from '../js/core/scoring.js';
import { rankMatches, compareVectors } from '../js/core/matching.js';
import { computeCompass } from '../js/core/compass.js';
import { encodeProfile, decodeProfile, extractTokenFromInput } from '../js/core/codec.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const loadJson = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf-8'));

const dimensions = loadJson('data/core/dimensions.json').dimensions;
const questions = loadJson('data/core/questions.json').questions;
const careers = loadJson('data/core/careers.json').careers;

test('Independent interests do not force a sum to 100%', () => {
  const answers = {};
  for (const q of questions) {
    if (q.dimensionId === 'D01' || q.dimensionId === 'D02') {
      answers[q.id] = q.reverse ? -2 : 2;
    } else {
      answers[q.id] = 0;
    }
  }
  const profile = computeProfile(answers, questions, dimensions, careers);
  assert.equal(profile.interests.D01, 100);
  assert.equal(profile.interests.D02, 100);
  assert.equal(profile.interests.D03, 50);
  assert.equal(profile.styles.E01, 0);
});

test('Reverse scoring works accurately in unipolar and bipolar scales', () => {
  const answers = {};
  for (const q of questions) {
    // Choose raw answer opposite of target direction
    answers[q.id] = q.reverse ? 2 : -2;
  }
  const profile = computeProfile(answers, questions, dimensions, careers);
  for (const id of INTEREST_IDS) assert.equal(profile.interests[id], 0);
  for (const id of STYLE_IDS) assert.equal(profile.styles[id], -100);

  const answersPos = {};
  for (const q of questions) {
    answersPos[q.id] = q.reverse ? -2 : 2;
  }
  const profilePos = computeProfile(answersPos, questions, dimensions, careers);
  for (const id of INTEREST_IDS) assert.equal(profilePos.interests[id], 100);
  for (const id of STYLE_IDS) assert.equal(profilePos.styles[id], 100);
});

test('All-neutral answers trigger low differentiation flag', () => {
  const answers = Object.fromEntries(questions.map((q) => [q.id, 0]));
  const profile = computeProfile(answers, questions, dimensions, careers);
  assert.equal(profile.neutralRatio, 1);
  assert.equal(profile.isLowDifferentiation, true);
  assert.equal(profile.vectorNorm, 0);
});

test('buildQuizSequence enforces exact counts and no consecutive same dimension', () => {
  const quickSeq = buildQuizSequence(questions, 'quick');
  const fullSeq = buildQuizSequence(questions, 'full');

  assert.equal(quickSeq.length, 36);
  assert.equal(fullSeq.length, 60);

  for (const seq of [quickSeq, fullSeq]) {
    for (let i = 1; i < seq.length; i++) {
      assert.notEqual(
        seq[i].dimensionId,
        seq[i - 1].dimensionId,
        `Consecutive questions share dimension ${seq[i].dimensionId} at index ${i}`
      );
    }
  }
});

test('codec.js round-trip accuracy <= 0.5 and rejects corrupted tokens', () => {
  const sample = {
    D01: 87.5, D02: 12.5, D03: 64.2, D04: 99.8, D05: 0, D06: 50,
    E01: -73.4, E02: 41.9, E03: -100, E04: 100, E05: 0, E06: 22.6,
  };
  const token = encodeProfile(sample);
  assert.equal(token.length, 18);
  assert.match(token, /^[A-Za-z0-9_-]{18}$/);

  const decoded = decodeProfile(token);
  assert.ok(decoded !== null);
  assert.equal(decoded.version, 1);

  for (const id of DIMENSION_IDS) {
    assert.ok(
      Math.abs(sample[id] - decoded.scores[id]) <= 0.5 + 1e-9,
      `Round-trip error exceeded 0.5 for ${id}: ${sample[id]} vs ${decoded.scores[id]}`
    );
  }

  // Invalid inputs
  assert.equal(decodeProfile(''), null);
  assert.equal(decodeProfile('too-short'), null);
  assert.equal(decodeProfile('!!!!!!!!!!!!!!!!!!'), null);
  assert.equal(decodeProfile(null), null);
  // Wrong version byte (0x02 => first char 'A' becomes 'A' shifted; force version 2)
  assert.equal(decodeProfile(encodeProfile(sample, 2)), null);

  // URL extraction
  assert.equal(
    extractTokenFromInput(`https://example.github.io/orthogonal/#/result?v=${token}&m=quick`),
    token
  );
  assert.equal(extractTokenFromInput('not a valid link'), null);
});

test('compass.js clamps extreme vectors to [-100, 100]', () => {
  const maxRightTop = {};
  const maxLeftBot = {};
  for (const id of DIMENSION_IDS) {
    maxRightTop[id] = ['D04', 'D01', 'D05', 'E01', 'D03'].includes(id) ? -1 : 1;
    maxLeftBot[id] = -maxRightTop[id];
  }
  const p1 = computeCompass(maxRightTop);
  const p2 = computeCompass(maxLeftBot);
  assert.ok(p1.x >= -100 && p1.x <= 100 && p1.y >= -100 && p1.y <= 100);
  assert.ok(p2.x >= -100 && p2.x <= 100 && p2.y >= -100 && p2.y <= 100);
  assert.equal(p1.quadrantId, 'people_ideas');
  assert.equal(p2.quadrantId, 'things_data');
});

test('matching & compareVectors return ordered valid scores', () => {
  const sreCore = careers.find((c) => c.slug === 'sre');
  const matches = rankMatches(sreCore.targetVector, careers);
  assert.equal(matches[0].slug, 'sre');
  assert.ok(matches[0].score > 99.5);
  assert.equal(matches[0].topAlignments.length, 2);
  assert.equal(matches[0].topFrictions.length, 1);

  const sameCmp = compareVectors(sreCore.targetVector, sreCore.targetVector);
  assert.ok(sameCmp.similarityPct > 99.5);
});
