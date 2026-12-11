const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm');
const window = {};
vm.runInNewContext(fs.readFileSync('improv-core.js', 'utf8'), { window, performance });
const core = window.rsImprovCore;

test('every surprise scene is complete, editable and different from the last scene', () => {
  for (const tone of ['comic', 'naturalistic', 'dramatic']) {
    const titles = new Set();
    for (let index = 0; index < 5; index++) {
      const scene = core.surprise(tone, '', () => index / 5);
      assert.equal(core.validate(scene).length, 0); titles.add(scene.title);
      assert.ok(scene.activity && scene.relationship && scene.partnerObjective);
      assert.notEqual(core.surprise(tone, scene.title, () => index / 5).title, scene.title);
      for (const [key, limit] of Object.entries(core.fields)) assert.ok(scene[key].length <= limit);
    }
    assert.equal(titles.size, 5);
  }
});
test('swapping roles swaps both objectives without mutating the scene', () => {
  const scene = core.surprise(), swapped = core.swap(scene);
  assert.equal(swapped.actorRole, scene.partnerRole); assert.equal(swapped.objective, scene.partnerObjective);
  assert.equal(swapped.partnerRole, scene.actorRole); assert.equal(swapped.partnerObjective, scene.objective);
  assert.deepEqual(core.swap(swapped), scene);
});
test('timing excludes pauses and request time, and remains stable at the end', () => {
  let now = 0; const clock = new core.Clock(180, () => now); clock.resume(); now = 10000;
  assert.equal(core.formatTime(clock.remaining()), '2:50'); clock.pause(); now = 90000;
  assert.equal(core.formatTime(clock.remaining()), '2:50'); clock.pause(); clock.resume(); clock.resume(); now += 5000;
  assert.equal(core.formatTime(clock.remaining()), '2:45'); now += 999999;
  assert.equal(core.formatTime(clock.remaining()), '0:00'); clock.pause(); assert.equal(clock.remaining(), 0);
});
