import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { csvFor, filterModels, keys, parseWeights, rankModels, weightedScore } from '../src/score.js';
import { evaluate, makePrompt, parseAnswers, questions } from '../src/questions.js';
import { escapeText } from '../src/common.js';

const data = JSON.parse(readFileSync(new URL('../data/livebench.json', import.meta.url), 'utf8'));
const { models, weights } = data;
const reference = ['甲', 'ACDB', 8, 71, 82.5, 24, 9, '2-31', 10, '蓝/金/青/白', 'eLihcaH', 'R3,R4,R1'];
const options = { query: '', scope: 'all', orgs: new Set(), stars: new Set() };

test('each published score row has seven numeric values, a unique id and a consistent aggregate', () => {
  assert.equal(models.length, 47);
  assert.equal(new Set(models.map(m => m.id)).size, models.length);
  assert.equal(new Set(models.map(m => m.org)).size, 17);
  assert.equal(keys.length, 7);
  for (const model of models) {
    assert.match(model.id, /^[a-z0-9.-]+$/);
    for (const k of keys) {
      assert.ok(Number.isFinite(model.scores[k]) && model.scores[k] >= 0 && model.scores[k] <= 100);
    }
    assert.ok(Math.abs(weightedScore(model.scores, weights) - model.overall) <= .050001, model.id);
  }
});

test('public order, tied scores and rank numbers are preserved', () => {
  const rows = rankModels(models, {});
  assert.deepEqual(rows.map(m => m.id), models.map(m => m.id));
  assert.equal(rows[0].rank, 1);
  assert.equal(rows[0].overall, 87.4);
  const asc = rankModels(models, { metric: 'coding', ascending: true });
  assert.equal(asc.at(-1).rank, 1);
  assert.equal(asc.at(-1).value, Math.max(...models.map(m => m.scores.coding)));
});

test('query, open weights, organization and favorites work together without reranking', () => {
  const rows = rankModels(models, {});
  assert.equal(filterModels(rows, { ...options, scope: 'open' }).length, 21);
  const stars = new Set(rows.slice(0, 3).map(m => m.id));
  const result = filterModels(rows, { scope: 'stars', orgs: new Set(['OpenAI']), query: 'astra GPT', stars });
  assert.deepEqual(result.map(m => m.rank), [2]);
  assert.deepEqual(filterModels(rows, { ...options, query: 'does not exist' }), []);
});

test('comparison URL weights reject malformed or empty choices, and ignore missing values only', () => {
  for (const str of [null, '', '1', '5.5,1,1,1,1,1,1', '0,0,0,0,0,0,0', '1,1,1,1,1,1,x']) {
    assert.equal(parseWeights(str), null);
  }
  const custom = parseWeights('0,0.5,0,0,0,0,0');
  const rows = rankModels(models, { weights: custom });
  assert.equal(rows[0].overall, rows[0].scores.coding);
  assert.equal(weightedScore({ reasoning: 0, coding: null }, weights), 0);
  assert.equal(weightedScore({}, weights), null);
});

test('favorite model IDs include version dots and select only known leaderboard entries', () => {
  const dotted = models.find(model => model.id.includes('.'));
  assert.ok(dotted);
  const stars = new Set([dotted.id, 'unknown-local-model']);
  const saved = filterModels(models, { ...options, scope: 'stars', stars });
  assert.deepEqual(saved.map(model => model.id), [dotted.id]);
});

test('CSV includes every filtered result, quoted names and the active weights', () => {
  const rows = rankModels(models, {});
  const csv = csvFor(rows);
  assert.equal(csv.split('\r\n').length, 48);
  assert.ok(csv.includes('"87.4"'));
  const custom = csvFor([{ ...rows[0], name: 'model, "test"' }], weights);
  assert.ok(custom.includes('"model, ""test"""'));
  assert.ok(custom.includes('编程=1.5'));
});

test('Chinese test grades all items by group and accepts plain or fenced JSON', () => {
  assert.equal(questions.length, 12);
  assert.ok(questions.every(q => makePrompt().includes(q.prompt)));
  const reply = JSON.stringify(reference);
  const answers = parseAnswers(reply);
  assert.equal(evaluate(answers).score, '100.0');
  assert.deepEqual(parseAnswers('```json\n' + reply + '\n```'), answers);
  answers[1] = 'acdb';
  const partial = evaluate(answers);
  assert.equal(partial.score, '91.7');
  assert.deepEqual(partial.groups['逻辑推理'], { right: 2, total: 3 });
  assert.equal(evaluate(Array(12).fill('')).score, '0.0');
});

test('invalid answers are rejected, and text rendered inside reports is escaped', () => {
  for (const input of ['bad json', '["a"]', JSON.stringify(Array(12).fill({})), JSON.stringify(Array(12).fill('a'.repeat(151)))]) {
    assert.throws(() => parseAnswers(input));
  }
  assert.equal(escapeText('<img src="x">'), '&lt;img src=&quot;x&quot;&gt;');
});
