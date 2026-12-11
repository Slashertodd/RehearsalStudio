import { test } from 'node:test';
import assert from 'node:assert/strict';
import { passage, signature, validateResult, noteEntry, withNotebookEntry } from '../text-work-core.mjs';
const script = () => ({ id: 'one', title: 'The light', selectedRole: 'MARK', cards: [
  { character: 'MARK', line: 'I kept the light on. I thought you might need it.' },
  { character: 'LOUISA', line: 'You can turn it off now.' },
  { character: 'MARK', line: 'But you have your own key now, don’t you?' } ] });
const idea = () => ({ summary: 'One possible change of thought.', comparison: 'Try asking for reassurance instead.', units: [
  { card: 1, quote: 'I kept the light on.', choice: 'Try asking the listener to acknowledge your care.', practice: 'Say the line to one imagined listener.', keyWords: ['light'] } ] });

test('selects unchanged dialogue in script order, retaining partner replies and original card numbers', () => {
  const input = script(), before = structuredClone(input), selected = passage({ script: input, character: 'MARK', count: 3 });
  assert.deepEqual(selected.cards, input.cards.map((card, index) => ({ card: index + 1, ...card })));
  assert.deepEqual(input, before); assert.equal(selected.scriptId, 'one');
  assert.equal(passage({ script: input, character: 'MARK', start: 2, count: 3 }).cards[0].card, 3);
  assert.throws(() => passage({ script: input, character: 'MARK', start: 1, count: 1 }));
  assert.throws(() => passage({ script: input, character: 'MISSING' }));
  assert.throws(() => passage({ script: input, character: 'MARK', start: -1 }));
});

test('accepts standalone text without a script and limits empty or oversized passages', () => {
  const selected = passage({ text: '  Please stay.\nI have something to tell you.  ', character: 'ALEX' });
  assert.equal(selected.scriptId, null); assert.equal(selected.cards[0].line, 'Please stay.\nI have something to tell you.');
  assert.throws(() => passage({ text: ' ' })); assert.throws(() => passage({ text: 'x'.repeat(12001) }));
});

test('script fingerprints change after editing words, speaker, order or selected script', () => {
  for (const change of [s => s.cards[0].line += '!', s => s.cards[0].character = 'OTHER', s => s.cards.reverse(), s => s.id = 'two']) {
    const input = script(); change(input); assert.notEqual(signature(input), signature(script()));
  }
});

test('accepts exact quotes only from the selected character and verifies highlighted words', () => {
  const selected = passage({ script: script(), character: 'MARK' });
  assert.equal(validateResult(idea(), selected.cards, 'MARK').units[0].keyWords[0], 'light');
  for (const change of [u => u.quote = 'I hated waiting.', u => u.card = 500, u => u.card = 2, u => u.keyWords = ['invented'], u => u.practice = '', u => u.choice = 'x'.repeat(701)]) {
    const result = idea(); change(result.units[0]); assert.throws(() => validateResult(result, selected.cards, 'MARK'));
  }
});

test('appends choices without replacing notebook fields, other characters or unrelated tools', () => {
  const tools = { auditionDate: '2027-01-01', hotSeat: { MARK: { turns: [] } }, characters: { MARK: { background: 'A host', notes: 'Existing note.' }, LOUISA: { notes: 'Keep this.' } } };
  const before = structuredClone(tools), source = passage({ script: script(), character: 'MARK' });
  const entry = noteEntry(source, 'mantras', 'Please stay.', 'Less pressure helped.');
  const next = withNotebookEntry(tools, 'MARK', entry);
  assert.deepEqual(tools, before); assert.equal(next.characters.MARK.background, 'A host');
  assert.equal(next.characters.LOUISA.notes, 'Keep this.'); assert.equal(next.auditionDate, tools.auditionDate);
  assert.deepEqual(next.hotSeat, tools.hotSeat); assert.match(next.characters.MARK.notes, /^Existing note\.\n\nText Work/);
  assert.match(entry, /acting choice/); assert.throws(() => noteEntry(source, 'thoughts', ' ', ''));
  assert.throws(() => withNotebookEntry({ characters: { MARK: { notes: 'x'.repeat(29999) } } }, 'MARK', entry));
  const unusual = withNotebookEntry({}, '__proto__', 'A character choice.');
  assert.equal(Object.getPrototypeOf(unusual.characters), Object.prototype); assert.equal(Object.hasOwn(unusual.characters, '__proto__'), true);
});
