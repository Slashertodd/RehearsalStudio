const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm');
const window = {};
vm.runInNewContext(fs.readFileSync('vocal-warmup-core.js', 'utf8'), { window, performance });
const core = window.rsVocalWarmupCore;

test('a full routine lasts exactly ten minutes with continuous stage boundaries and usable cues', () => {
  const plan = core.buildPlan({ day: '2026-12-10' });
  assert.equal(plan.duration, 600);
  assert.deepEqual(Array.from(plan.stages, stage => stage.duration), [60, 120, 120, 120, 120, 60]);
  let boundary = 0;
  for (const stage of plan.stages) {
    assert.equal(stage.start, boundary); boundary += stage.duration;
    assert.equal(stage.cues[0].at, 0);
    for (let i = 0; i < stage.cues.length; i++) {
      assert.ok(stage.cues[i].at < stage.duration);
      assert.ok(stage.cues[i].text.length > 20);
      if (i) assert.ok(stage.cues[i].at > stage.cues[i - 1].at);
    }
  }
});

test('daily mixes are stable that day, a new mix changes material and the familiar routine stays fixed', () => {
  const first = core.buildPlan({ day: '2026-12-10' });
  assert.equal(JSON.stringify(first), JSON.stringify(core.buildPlan({ day: '2026-12-10' })));
  const another = core.buildPlan({ day: '2026-12-10', edition: 1 });
  assert.notEqual(first.stages[3].practice, another.stages[3].practice);
  assert.notEqual(first.stages[4].practice, another.stages[4].practice);
  const fixed = options => core.buildPlan({ mode: 'familiar', ...options }).stages.map(stage => stage.practice).join('|');
  assert.equal(fixed({ day: '2026-12-10' }), fixed({ day: '2026-12-11', edition: 4 }));
});

test('the final passage is exact dialogue from only the selected character, including Unicode and spacing', () => {
  const script = { id: 'scene-one', title: 'The chair', cards: [
    { character: 'LOUISA', line: 'You kept it?' },
    { character: 'MARK', line: 'Wait…  “Café déjà-vu?”\nI can’t believe it!' },
    { speaker: 'MARK', line: 'I thought you might come back.' }
  ] };
  const original = JSON.stringify(script);
  const plan = core.buildPlan({ script, character: 'MARK' });
  const card = script.cards[plan.source.card - 1];
  assert.equal(plan.source.character, 'MARK');
  assert.equal(plan.stages[5].practice, card.line);
  assert.equal(plan.scriptId, 'scene-one'); assert.equal(plan.source.isExcerpt, false);
  assert.equal(JSON.stringify(script), original);
  assert.deepEqual(Array.from(core.characters(script)), ['LOUISA', 'MARK']);
});

test('long passages are bounded exact excerpts; empty or missing roles still produce a complete routine', () => {
  const text = Array.from({ length: 80 }, (_, i) => `word${i}`).join('  ');
  const plan = core.buildPlan({ script: { id: 'long', cards: [{ character: 'M', line: text }] }, character: 'M' });
  assert.equal(plan.stages[5].practice.split(/\s+/).length, 28);
  assert.ok(text.startsWith(plan.stages[5].practice)); assert.equal(plan.source.isExcerpt, true);
  for (const script of [null, { cards: [] }, { cards: [{ character: 'M', line: '' }] }, { cards: [{ character: 'L', line: 'Hello.' }] }]) {
    const fallback = core.buildPlan({ script, character: 'M' });
    assert.equal(fallback.duration, 600); assert.equal(fallback.source, null);
    assert.ok(fallback.stages[5].practice.length > 10);
  }
  assert.equal(core.excerpt('One two three four five. Six seven eight.'), 'One two three four five.');
});

test('clock follows elapsed active time without interval drift and completes exactly at ten minutes', () => {
  let now = 0;
  const clock = new core.Clock(core.buildPlan(), () => now);
  assert.equal(clock.snapshot().status, 'ready'); clock.start();
  now = 59999; assert.equal(clock.snapshot().index, 0); assert.equal(core.formatTime(clock.snapshot().remaining), '9:01');
  now = 60000; assert.equal(clock.snapshot().index, 1); assert.equal(clock.snapshot().stageRemaining, 120);
  now = 91500; assert.equal(clock.snapshot().cueIndex, 1);
  now = 539999; assert.equal(clock.snapshot().index, 4);
  now = 540000; assert.equal(clock.snapshot().index, 5);
  now = 600000; assert.equal(clock.snapshot().status, 'complete'); assert.equal(clock.snapshot().remaining, 0);
  now = 900000; assert.equal(clock.snapshot().elapsed, 600); assert.equal(clock.snapshot().remaining, 0);
});

test('pause and resume preserve the exact remaining time through a long background gap', () => {
  let now = 0; const clock = new core.Clock(core.buildPlan(), () => now);
  clock.start(); now = 32456; clock.pause();
  const remaining = clock.snapshot().remaining;
  now += 900000; assert.equal(clock.snapshot().remaining, remaining); assert.equal(clock.snapshot().status, 'paused');
  clock.start(); now += 1000;
  assert.equal(clock.snapshot().remaining, remaining - 1);
  clock.start(); now += 1000;
  assert.equal(clock.snapshot().remaining, remaining - 2, 'Repeated start must not reset the timer');
});

test('skip preserves pause, counts skipped stages and can finish without a negative timer', () => {
  let now = 0; const clock = new core.Clock(core.buildPlan(), () => now);
  assert.equal(clock.skip().index, 0); assert.equal(clock.skipped, 0);
  clock.start(); now = 10000; clock.pause(); clock.skip();
  assert.equal(clock.snapshot().status, 'paused'); assert.equal(clock.snapshot().index, 1);
  assert.equal(clock.snapshot().remaining, 540);
  for (let i = 0; i < 5; i++) clock.skip();
  assert.equal(clock.snapshot().status, 'complete'); assert.equal(clock.snapshot().remaining, 0);
  assert.equal(clock.snapshot().skipped, 6); clock.skip(); assert.equal(clock.snapshot().skipped, 6);
});
