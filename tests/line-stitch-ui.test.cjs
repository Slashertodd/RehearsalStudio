const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm');
const copy = value => JSON.parse(JSON.stringify(value));
function setup(saved) {
  const ids = new Map(), listeners = new Map();
  const doc = { readyState: 'complete', activeElement: null, getElementById: id => ids.get(id),
    createElement: tag => new Node(tag), querySelector: () => null,
    addEventListener(name, fn) { if (!listeners.has(name)) listeners.set(name, []); listeners.get(name).push(fn); },
    dispatchEvent(event) { for (const fn of listeners.get(event.type) || []) fn(event); } };
  class Node {
    constructor(tag) { this.tag = tag; this.children = []; this.listeners = {}; this.dataset = {}; this.attributes = {}; this.value = ''; this.hidden = false; this.disabled = false; this.isConnected = true; this.classList = { toggle() {} }; }
    set id(value) { this._id = value; ids.set(value, this); } get id() { return this._id; }
    set innerHTML(html) { for (const match of html.matchAll(/<(\w+)\b([^>]*\bid="([^"]+)"[^>]*)>/g)) { const node = new Node(match[1]); node.id = match[3]; node.hidden = /\bhidden\b/.test(match[2]); node.disabled = /\bdisabled\b/.test(match[2]); this.append(node); } }
    setAttribute(k, v) { this.attributes[k] = v; }
    append(...nodes) { this.children.push(...nodes); if (this.tag === 'select' && !this.value && nodes[0]) this.value = nodes[0].value; }
    replaceChildren(...nodes) { this.children = []; this.append(...nodes); if (this.tag === 'select') this.value = nodes[0]?.value || ''; }
    addEventListener(name, fn) { this.listeners[name] = fn; }
    showModal() { this.open = true; } close() { this.open = false; }
    focus() { doc.activeElement = this; }
    querySelector(selector) { if (selector === 'h3') return new Node('h3'); return null; }
    querySelectorAll(selector) { const result = []; const walk = node => { for (const child of node.children) { if (selector === 'button' && child.tag === 'button') result.push(child); walk(child); } }; walk(this); return result; }
  }
  doc.body = new Node('body'); doc.activeElement = new Node('button');
  let script = saved || { id: 'one', title: 'One', selectedRole: 'MARK', cards: [
    { id: 'a', character: 'MARK', line: 'I kept the letter. I thought' },
    { id: 'b', character: 'MARK', line: 'you would come back for it.' },
    { id: 'c', character: 'LOUISA', line: 'Why did you keep it?' },
    { id: 'd', character: 'MARK', line: 'I kept the letter. I thought you would come back for it.' }
  ], learnt: [1], practiceCounts: { 0: 3 }, actorTools: { auditionDate: '2027-01-01', characters: { MARK: { notes: 'Keep this.' } }, hotSeat: { MARK: { turns: [] } } } };
  let canSave = true, writes = 0, position = 0;
  const window = { rsScriptTools: { current: () => script, position: () => position,
    saveTools(tools) { writes++; if (!canSave) return false; script.actorTools = copy(tools); return true; } } };
  const context = vm.createContext({ window, document: doc, Event, Date, Math, alert() {},
    Option: function(text, value) { const node = new Node('option'); node.textContent = text; node.value = value; return node; } });
  for (const path of ['line-stitch-core.js', 'line-stitch.js']) vm.runInContext(fs.readFileSync(path, 'utf8'), context);
  const el = suffix => ids.get('rsStitch' + suffix), click = suffix => el(suffix).onclick();
  return { window, doc, el, click, script: () => script, setScript: value => { script = value; },
    writes: () => writes, canSave: value => { canSave = value; }, position: value => { position = value; },
    open: () => window.rsOpenLineStitch(),
    choose(point) { el('Picker').children.find(node => node.dataset.word === String(point)).onclick(); },
    character(value) { el('Character').value = value; el('Character').onchange(); },
    complete() { click('Advance'); click('Advance'); click('Advance'); } };
}

test('saves an exact cross-card join without touching script, learnt marks, notebooks or other tools', () => {
  const h = setup(), original = copy(h.script()); h.open();
  assert.equal(h.writes(), 0); assert.equal(h.el('Speech').children.length, 2);
  h.choose(6); h.click('Start');
  assert.equal(h.el('Words').textContent, 'you would come back for it.');
  assert.equal(h.el('Anchor').textContent, 'kept the letter. I thought');
  assert.equal(h.script().actorTools.lineStitch.spots.length, 1);
  h.complete();
  assert.equal(h.el('Finished').hidden, false); assert.equal(h.script().actorTools.lineStitch.spots[0].practices, 1);
  assert.deepEqual(h.script().cards, original.cards); assert.deepEqual(h.script().learnt, original.learnt);
  assert.deepEqual(h.script().practiceCounts, original.practiceCounts);
  for (const key of ['auditionDate', 'characters', 'hotSeat']) assert.deepEqual(h.script().actorTools[key], original.actorTools[key]);
});
test('using either hint or the full speech requires a fresh hidden attempt', () => {
  const h = setup(); h.open(); h.choose(6); h.click('Start'); h.click('Advance'); h.click('Help');
  assert.match(h.el('Words').textContent, /^y…/); assert.equal(h.el('Advance').textContent, 'Hide and try again');
  h.click('Help'); assert.equal(h.el('Words').textContent, 'you would come back for it.');
  h.click('Advance'); assert.equal(h.el('Phase').textContent, '2 · Keep going from memory'); assert.equal(h.el('Next').hidden, true);
  h.click('Advance'); h.click('Help'); assert.equal(h.el('Context').hidden, false);
  assert.equal(h.el('Context').children.map(node => node.textContent).join(''), h.script().cards.slice(0, 2).map(card => card.line).join(' '));
  h.click('Advance'); assert.equal(h.el('Context').hidden, true); assert.equal(h.el('Finished').hidden, true);
  assert.equal(h.script().actorTools.lineStitch.spots[0].practices, 0);
  h.click('Advance'); assert.equal(h.script().actorTools.lineStitch.spots[0].practices, 1);
});
test('saved spots reopen separately by character and repeated speech', () => {
  const h = setup(); h.open(); h.choose(6); h.click('Start'); h.complete(); h.click('Close');
  const reopened = setup(copy(h.script())); reopened.open();
  assert.equal(reopened.el('SavedTitle').textContent, 'Saved trouble spots (1)');
  reopened.character('LOUISA'); assert.equal(reopened.el('SavedTitle').textContent, 'Saved trouble spots (0)');
  reopened.character('MARK'); reopened.el('Saved').children[0].children[0].onclick();
  assert.equal(reopened.el('Phase').textContent, '1 · Make the join');
  assert.equal(reopened.el('Speech').value, reopened.el('Speech').children[0].value);
  reopened.click('Choose'); reopened.choose(6); reopened.click('Start');
  assert.equal(reopened.script().actorTools.lineStitch.spots.length, 1, 'Revisiting a point must not create duplicates');
});
test('failed initial and completion writes preserve the drill and retries count a run once', () => {
  const h = setup(); h.open(); h.choose(6); h.canSave(false); h.click('Start');
  assert.equal(h.script().actorTools.lineStitch, undefined); assert.equal(h.el('Setup').hidden, false);
  assert.equal(h.el('Start').disabled, false); assert.match(h.el('Status').textContent, /could not be saved/);
  h.canSave(true); h.click('Start'); h.click('Advance'); h.click('Advance');
  h.canSave(false); h.click('Advance'); assert.equal(h.el('Practice').hidden, false);
  assert.equal(h.script().actorTools.lineStitch.spots[0].practices, 0);
  h.canSave(true); h.click('Advance'); assert.equal(h.script().actorTools.lineStitch.spots[0].practices, 1);
});
test('changed scripts cannot receive stale saves, and script events close the drill', () => {
  const h = setup(); h.open(); h.choose(6); h.click('Start');
  h.setScript({ id: 'two', cards: [{ character: 'NEW', line: 'Different script.' }], actorTools: { notes: 'keep' } });
  h.click('Advance'); assert.match(h.el('Status').textContent, /script changed/);
  assert.equal(h.script().actorTools.lineStitch, undefined);
  h.doc.dispatchEvent(new Event('rs-script-changing')); assert.equal(h.el('Dialog').open, false);
});
test('changed dialogue leaves old spots unavailable instead of practising the wrong words', () => {
  const h = setup(); h.open(); h.choose(6); h.click('Start'); h.click('Close');
  const revised = copy(h.script()); revised.cards[1].line = 'you would leave it alone.';
  const next = setup(revised); next.open(); assert.equal(next.el('SavedTitle').textContent, 'Saved trouble spots (0)');
  assert.match(next.el('Saved').children[1].textContent, /earlier version/);
});
test('long speech selection opens near the current card and keeps a selected spot across word pages', () => {
  const sample = { id: 'long', selectedRole: 'M', cards: [
    { id: 'a', character: 'M', line: Array.from({length: 100}, (_, i) => `word${i}`).join(' ') },
    { id: 'b', character: 'M', line: Array.from({length: 100}, (_, i) => `word${i + 100}`).join(' ') }
  ] };
  const h = setup(sample); h.position(1); h.open();
  assert.equal(h.el('Pages').hidden, false); assert.equal(h.el('Picker').children[0].textContent, 'word80');
  h.choose(100); h.click('Later'); assert.equal(h.el('Start').disabled, false); h.click('Start');
  assert.equal(h.script().actorTools.lineStitch.spots[0].point, 100);
  assert.match(h.el('Words').textContent, /^word100 word101/);
});
