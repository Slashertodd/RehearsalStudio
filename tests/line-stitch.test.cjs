const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm');
const window = {};
vm.runInNewContext(fs.readFileSync('line-stitch-core.js', 'utf8'), { window });
const core = window.rsLineStitchCore;
const cards = [
  { id: 'a', character: 'MARK', line: 'I kept the letter.  I thought' },
  { id: 'b', character: 'MARK', line: 'you would come back for it. But you never did.' },
  { id: 'c', character: 'LOUISA', line: 'You kept it?' },
  { id: 'd', character: 'MARK', line: 'I kept the letter.  I thought' },
  { id: 'e', character: 'MARK', line: 'you would come back for it. But you never did.' }
];
test('a speech crosses neighbouring cards but stops at another character', () => {
  const original = JSON.stringify(cards);
  const speeches = core.speeches(cards);
  assert.equal(speeches.length, 3);
  assert.equal(speeches[0].start, 0); assert.equal(speeches[0].end, 1);
  assert.equal(speeches[0].text, cards[0].line + ' ' + cards[1].line);
  assert.equal(speeches[0].tokens[6].text, 'you');
  const link = core.stitch(speeches[0], 6);
  assert.equal(link.anchor, 'kept the letter.  I thought');
  assert.equal(link.next, 'you would come back for it.');
  assert.notEqual(speeches[0].key, speeches[2].key, 'Repeated speeches must keep separate saved spots');
  assert.equal(JSON.stringify(cards), original, 'Core helpers do not mutate cards');
});
test('exact spelling, punctuation, repeated spaces and Unicode are preserved', () => {
  const [speech] = core.speeches([{ character: 'ÉLODIE', line: 'Wait…  “Café déjà-vu?”\nI can’t believe it!' }]);
  const link = core.stitch(speech, 1);
  assert.equal(link.anchor, 'Wait…');
  assert.equal(link.next, '“Café déjà-vu?”\nI can’t believe it!');
  assert.equal(link.initials, '“C… d…?”\nI… c… b… i…!');
  assert.equal(link.opening, 'Wait…', 'Opening support must never reveal the chosen trouble word');
  assert.throws(() => core.stitch(speech, 0), /Choose a word/);
  assert.throws(() => core.stitch(speech, speech.tokens.length), /Choose a word/);
});
test('a join stays short, supports final words and does not cross into a reply', () => {
  const [speech] = core.speeches([{ character: 'M', line: Array.from({length: 160}, (_, i) => `word${i}`).join(' ') }, { character: 'L', line: 'STOP' }]);
  assert.equal(core.stitch(speech, 40).next.split(' ').length, 12);
  assert.equal(core.stitch(speech, 159).next, 'word159');
  assert.equal(core.stitch(speech, 159).anchor, 'word154 word155 word156 word157 word158');
});
test('saved spots remain tied to exact speech versions and occurrences', () => {
  const all = core.speeches(cards), link = core.stitch(all[0], 6);
  const spot = { id: 'one', character: 'MARK', speechKey: all[0].key, point: 6, anchor: link.anchor, next: link.next };
  assert.equal(core.locate(spot, all).speech.start, 0);
  assert.equal(core.locate({ ...spot, point: 5 }, all), null);
  assert.equal(core.locate({ ...spot, character: 'LOUISA' }, all), null);
  const changed = cards.map(card => ({ ...card })); changed[1].line += ' Honestly.';
  assert.equal(core.locate(spot, core.speeches(changed)), null);
  assert.equal(core.locate(spot, core.speeches(cards.slice(2))), null);
  assert.equal(core.locate(spot, core.speeches(cards.map(card => ({ ...card, sub: 'Different acting note' })))).speech.start, 0);
});
test('short, empty and legacy cards are handled without joining over gaps', () => {
  assert.equal(core.speeches([]).length, 0);
  const speeches = core.speeches([{ speaker: 'Mark', line: 'No.' }, { character: 'Mark', line: '' }, { character: 'Mark', line: 'Very well.' }]);
  assert.equal(speeches.length, 2); assert.equal(speeches[0].character, 'Mark');
  assert.throws(() => core.stitch(speeches[0], 1));
  assert.equal(core.stitch(speeches[1], 1).next, 'well.');
});
test('invalid saved data is ignored and the number of stored spots is bounded', () => {
  const valid = { id: 'a', character: 'constructor', speechKey: 'key', point: 1, anchor: 'one', next: 'two' };
  assert.equal(core.savedSpots({ lineStitch: { version: 1, spots: [valid, null, { ...valid, point: -1 }] } }).length, 1);
  assert.equal(core.savedSpots({ lineStitch: { version: 2, spots: [valid] } }).length, 0);
  assert.equal(core.savedSpots({ lineStitch: { version: 1, spots: Array(100).fill(valid) } }).length, 80);
});
