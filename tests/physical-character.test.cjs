const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm');
const context = vm.createContext({ window: {}, structuredClone });
for (const file of ['vocal-warmup-core.js', 'physical-character-core.js']) vm.runInContext(fs.readFileSync(file, 'utf8'), context);
const core = context.window.rsPhysicalCharacterCore;
const plain = value => JSON.parse(JSON.stringify(value));

test('the eight efforts cover the correct distinct combinations of weight, space and time', () => {
  const expected = {
    glide: ['Light', 'Direct', 'Sustained'], press: ['Strong', 'Direct', 'Sustained'],
    float: ['Light', 'Indirect', 'Sustained'], wring: ['Strong', 'Indirect', 'Sustained'],
    dab: ['Light', 'Direct', 'Quick'], punch: ['Strong', 'Direct', 'Quick'],
    flick: ['Light', 'Indirect', 'Quick'], slash: ['Strong', 'Indirect', 'Quick']
  };
  assert.equal(core.efforts.length, 8);
  for (const effort of core.efforts) assert.deepEqual([effort.weight, effort.space, effort.time], expected[effort.id]);
});

test('every valid pair creates a continuous five-minute plan with cues inside its stages', () => {
  for (const first of core.efforts) for (const second of core.efforts) {
    if (first === second) { assert.throws(() => core.buildPlan({ first: first.id, second: second.id }), /different/); continue; }
    const plan = core.buildPlan({ first: first.id, second: second.id });
    assert.equal(plan.duration, 300); assert.equal(plan.stages.length, 5);
    let elapsed = 0;
    for (const stage of plan.stages) {
      assert.equal(stage.start, elapsed); elapsed += stage.duration;
      assert.equal(stage.cues[0].at, 0);
      for (const cue of stage.cues) { assert.ok(cue.at < stage.duration); assert.ok(cue.text.trim()); }
    }
    assert.equal(elapsed, 300);
    assert.equal(plan.stages[1].effortId, first.id); assert.equal(plan.stages[2].effortId, second.id);
  }
  assert.throws(() => core.buildPlan({ first: 'unknown' }), /different/);
});

test('script practice takes an exact passage from the selected character without changing script data', () => {
  const script = { id: 'one', title: 'Scene', cards: [
    { character: 'A', line: 'Wait here.' }, { speaker: 'B', line: 'I thought you might come back.' },
    { speaker: 'B', line: 'word '.repeat(75).trim() }
  ] };
  const before = structuredClone(script);
  const plan = core.buildPlan({ script, character: 'B', card: '1' });
  assert.equal(plan.text, script.cards[1].line); assert.equal(plan.source.character, 'B');
  assert.equal(plan.source.scriptId, 'one'); assert.equal(plan.source.card, 2); assert.equal(plan.source.excerpt, false);
  const excerpt = core.buildPlan({ script, character: 'B', card: 2 });
  assert.ok(script.cards[2].line.includes(excerpt.text)); assert.equal(excerpt.source.excerpt, true);
  assert.throws(() => core.buildPlan({ script, character: 'B', card: 0 }), /passage/);
  assert.deepEqual(script, before);
  const free = core.buildPlan({ role: 'A host', line: ' Welcome home. ' });
  assert.equal(free.source, null); assert.equal(free.text, 'Welcome home.'); assert.equal(free.role, 'A host');
});

test('the session clock preserves time on pause and finishes correctly when stages are skipped', () => {
  let now = 0;
  const plan = core.buildPlan(), clock = new core.Clock(plan, () => now);
  clock.start(); now = 46000;
  assert.equal(clock.snapshot().index, 1);
  assert.equal(clock.snapshot().remaining, 254);
  clock.pause(); now = 200000;
  assert.equal(clock.snapshot().remaining, 254);
  clock.skip(); assert.equal(clock.snapshot().status, 'paused'); assert.equal(clock.snapshot().index, 2);
  clock.start(); now += 20000; assert.equal(clock.snapshot().remaining, 175);
  clock.skip(); clock.skip(); clock.skip();
  assert.equal(clock.snapshot().status, 'complete'); assert.equal(clock.snapshot().remaining, 0);
  const fresh = new core.Clock(plan, () => now); fresh.start(); assert.equal(fresh.snapshot().remaining, 300);
  now += 301000; assert.equal(fresh.snapshot().status, 'complete');
});

test('saving discoveries appends to only the chosen notebook and preserves other tools and notes', () => {
  const tools = { auditionDate: '2027-01-05', characters: { A: { background: 'A host', notes: 'Existing note' }, B: { notes: 'Leave B alone' } }, hotSeat: { A: { turns: [] } } };
  const before = structuredClone(tools), plan = core.buildPlan();
  const entry = core.notebookEntry(plan, 'My gestures got smaller.', 'glide');
  const next = core.appendNotebook(tools, 'A', entry);
  assert.match(next.characters.A.notes, /^Existing note\n\nPhysical Character Lab/);
  assert.match(next.characters.A.notes, /Rudolf Laban/);
  assert.match(next.characters.A.notes, /My gestures got smaller\./);
  assert.equal(next.characters.A.background, 'A host');
  assert.deepEqual(plain(next.characters.B), tools.characters.B);
  assert.deepEqual(plain(next.hotSeat), tools.hotSeat); assert.equal(next.auditionDate, tools.auditionDate);
  assert.deepEqual(tools, before);
  assert.throws(() => core.notebookEntry(plan, '   '), /Write/);
  assert.throws(() => core.appendNotebook({ characters: { A: { notes: 'x'.repeat(30000) } } }, 'A', entry), /full/);
  for (const character of ['__proto__', 'constructor']) {
    const saved = core.appendNotebook({}, character, entry);
    assert.ok(Object.hasOwn(saved.characters, character)); assert.equal(saved.characters[character].notes, entry);
    assert.equal({}.notes, undefined);
  }
});
