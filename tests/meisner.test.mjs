import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { practiceCues, scriptCues, makePlan, nextCueIndex, discoveryEntry } from '../meisner-core.mjs';
const context = vm.createContext({ window: {} });
vm.runInContext(fs.readFileSync('vocal-warmup-core.js', 'utf8'), context);
const Clock = context.window.rsVocalWarmupCore.Clock;

test('solo script practice uses the other character’s exact cue and the actor’s exact reply', () => {
  const script = { title: 'A visit', cards: [{ character: 'ALEX', line: 'You came back.\nI wasn’t sure.' }, { character: 'SAM', line: 'I kept my word — didn’t I?' }, { character: 'SAM', line: 'And here I am.' }] };
  const before = structuredClone(script), cues = scriptCues(script, 'SAM');
  assert.equal(cues.length, 1); assert.equal(cues[0].text, script.cards[0].line); assert.equal(cues[0].reply, script.cards[1].line);
  assert.equal(cues[0].card, 1); assert.equal(cues[0].replyCard, 2); assert.deepEqual(script, before);
  assert.deepEqual(scriptCues({ cards: [{ character: 'SAM', line: 'A monologue.' }] }, 'SAM'), []);
  assert.throws(() => makePlan({ mode: 'solo', cues: [] }));
});

test('partner work needs no script or audio and solo cues remain independent of later edits', () => {
  const plan = makePlan({ mode: 'partner', observation: 'You are wearing blue.' });
  assert.equal(plan.duration, 120); assert.equal(plan.observation, 'You are wearing blue.');
  const cues = structuredClone(practiceCues), solo = makePlan({ mode: 'solo', cues, seconds: 180 });
  cues[0].text = 'Edited'; assert.notEqual(solo.cues[0].text, 'Edited');
  assert.equal(nextCueIndex(8, 7), 0); assert.equal(nextCueIndex(8, 2), 3); assert.equal(nextCueIndex(0), -1);
  assert.throws(() => makePlan({ mode: 'solo', cues: [{ text: ' ' }] }));
  assert.throws(() => makePlan({ seconds: 10 }));
});

test('the practice clock retains remaining time on pause and completes each supported duration', () => {
  for (const seconds of [120, 180, 300]) {
    let now = 0; const clock = new Clock(makePlan({ seconds }), () => now);
    clock.start(); now = 17500; clock.pause(); assert.equal(clock.snapshot().remaining, seconds - 17.5);
    now += 600000; assert.equal(clock.snapshot().remaining, seconds - 17.5);
    clock.start(); now += (seconds - 17.5) * 1000; assert.equal(clock.snapshot().status, 'complete');
    assert.equal(clock.snapshot().remaining, 0);
  }
});

test('discoveries label solo adaptations and report actual practice time, including early finishes', () => {
  const plan = makePlan({ mode: 'solo', cues: practiceCues });
  const entry = discoveryEntry(plan, 'I waited to hear the whole cue.', 12.3);
  assert.match(entry, /Meisner-inspired solo listening/); assert.match(entry, /12 seconds/);
  assert.match(discoveryEntry(plan, 'A useful discovery.', 999), /120 seconds/);
  assert.throws(() => discoveryEntry(plan, '', 0)); assert.throws(() => discoveryEntry(plan, 'x'.repeat(2001), 0));
});
