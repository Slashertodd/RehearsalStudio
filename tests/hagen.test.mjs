import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as core from '../hagen-core.mjs';

const cards = [{ card: 3, character: 'ALEX', line: 'I kept the light on. I thought you might need it.' }, { card: 4, character: 'SAM', line: 'You can turn it off now.' }];
const idea = () => ({ evidence: [{ card: 3, quote: 'I kept the light on.' }], objective: 'I want you to stay.', obstacle: 'You may be ready to leave.', actions: ['Reassure the listener.'], momentBefore: 'Perhaps you have been waiting for a reply.', activity: 'Try folding a scarf while waiting.', questions: ['Is this a shared home?'] });

test('each practical exercise has its own complete timed sequence', () => {
  const scope = vm.createContext({ window: {} }); vm.runInContext(fs.readFileSync('vocal-warmup-core.js', 'utf8'), scope);
  for (const [id, duration, stages] of [['everyday', 120, 1], ['before', 180, 3], ['discovery', 240, 2]]) {
    const plan = core.makePlan(id); assert.equal(plan.duration, duration); assert.equal(plan.stages.length, stages);
    let now = 0; const clock = new scope.window.rsVocalWarmupCore.Clock(plan, () => now);
    clock.start(); now = 15500; clock.pause(); assert.equal(clock.snapshot().remaining, duration - 15.5);
    now += 600000; assert.equal(clock.snapshot().remaining, duration - 15.5);
    clock.start(); clock.skip(); assert.equal(clock.snapshot().elapsed, plan.stages[0].duration);
    now += duration * 1000; assert.equal(clock.snapshot().status, 'complete'); assert.equal(clock.snapshot().remaining, 0);
  }
  assert.throws(() => core.makePlan('unknown'));
});

test('workbooks stay separate by character and preserve existing script tools and notebook data', () => {
  const original = { auditionDate: '2027-02-03', characters: { ALEX: { background: 'Already written', notes: 'Existing note' } }, otherFeature: { keep: true } };
  const before = structuredClone(original), first = core.withWorkbook(original, 'ALEX', { answers: { objective: 'Get you to stay.' }, choice: 'Fold a scarf.' });
  const next = core.withWorkbook(first, 'SAM', { answers: { objective: 'Leave with my keys.' } });
  assert.deepEqual(original, before); assert.deepEqual(next.characters, before.characters); assert.deepEqual(next.otherFeature, before.otherFeature);
  assert.equal(core.readWorkbook(next, 'ALEX').answers.objective, 'Get you to stay.'); assert.equal(core.readWorkbook(next, 'SAM').answers.objective, 'Leave with my keys.');
  for (const name of ['__proto__', 'constructor', 'toString']) {
    const saved = JSON.parse(JSON.stringify(core.withWorkbook(next, name, { choice: 'Pack my bag.' })));
    assert.equal(core.readWorkbook(saved, name).choice, 'Pack my bag.'); assert.equal({}.choice, undefined);
  }
  assert.equal(core.readWorkbook(null, 'ALEX').choice, '');
});

test('practice notes survive switching exercise and malformed saved data is bounded', () => {
  let value = core.workbook({ exercise: 'everyday', choice: 'Pack a bag.', reflection: 'I checked twice.' });
  value = core.workbook({ ...value, exercise: 'before', choice: 'I received good news.', reflection: 'I forgot my keys.' });
  assert.equal(value.practices.everyday.choice, 'Pack a bag.'); assert.equal(value.practices.before.choice, 'I received good news.');
  const restored = core.workbook({ ...value, exercise: 'everyday', ...value.practices.everyday }); assert.equal(restored.reflection, 'I checked twice.');
  const bad = core.workbook({ answers: { identity: 'x'.repeat(5000), actions: ['invalid'] }, exercise: 'unknown', choice: 7, practices: [] });
  assert.equal(bad.answers.identity.length, 3000); assert.equal(bad.answers.actions, ''); assert.equal(bad.exercise, 'everyday'); assert.equal(bad.choice, '');
});

test('Four Ws imports only relevant empty fields and leaves the source and personal choices intact', () => {
  const four = { Who: 'Script evidence: siblings.', Where: 'A kitchen.', When: 'Just after a phone call.', What: 'Waiting to leave.', Summary: 'A difficult farewell.' }, original = structuredClone(four);
  const result = core.importFourWs({ answers: { identity: 'My existing interpretation.', objective: 'I need you to stay.' } }, four);
  assert.deepEqual(result.imported, ['circumstances']); assert.equal(result.value.answers.identity, 'My existing interpretation.'); assert.equal(result.value.answers.objective, 'I need you to stay.');
  assert.match(result.value.answers.circumstances, /A kitchen/); assert.match(result.value.answers.circumstances, /phone call/); assert.deepEqual(four, original);
  assert.deepEqual(core.importFourWs({}, null).imported, []);
});

test('notebook copies retain the exact passage and are labelled as actor choices', () => {
  const script = { id: 'script-a', title: 'Light', cards: cards.map(({ character, line }) => ({ character, line })) }, before = structuredClone(script);
  const passage = core.passage({ script, character: 'ALEX', start: 0, count: 3 });
  const entry = core.notebookEntry(passage, { answers: { objective: 'Get you to stay.' }, choice: 'Fold a scarf.', reflection: 'A pause happened naturally.' });
  assert.match(entry, /my interpretation/); assert.match(entry, /cards 1–2/); assert.match(entry, /A pause happened naturally/); assert.deepEqual(script, before);
  assert.throws(() => core.notebookEntry(passage, {}));
  assert.match(core.notebookEntry({ scriptId: null, character: 'Myself', cards: [] }, { choice: 'Pack a bag.' }), /Standalone practice/);
});

test('AI input limits exclude invalid and ambiguous passages before any request', () => {
  const input = { character: 'ALEX', cards, workbook: { answers: { objective: 'Get you to stay.' } } };
  assert.equal(core.validateInput(input).workbook.answers.objective, 'Get you to stay.');
  for (const bad of [null, [], { ...input, character: 'MISSING' }, { ...input, cards: [] }, { ...input, cards: [cards[0], cards[0]] }, { ...input, cards: [{ ...cards[0], card: -1 }] }, { ...input, cards: [{ ...cards[0], line: 'x'.repeat(18001) }] }]) assert.throws(() => core.validateInput(bad));
});

test('AI quotes must be exact, belong to supplied card numbers and fit the response bounds', () => {
  assert.equal(core.validateCoach(idea(), cards).objective, 'I want you to stay.');
  for (const change of [v => v.evidence[0].quote = 'A made-up line.', v => v.evidence[0].card = 99, v => v.evidence = [], v => v.actions = [], v => v.questions = Array(5).fill('Too many?'), v => v.activity = '', v => v.objective = 'x'.repeat(901)]) {
    const value = idea(); change(value); assert.throws(() => core.validateCoach(value, cards));
  }
});
