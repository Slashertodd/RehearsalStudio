const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm');
const source = fs.readFileSync('character-hot-seat.js', 'utf8');
const copy = value => JSON.parse(JSON.stringify(value));
const question = (n = 1) => ({ question: `Question ${n}: what are you hoping for?`, reflection: n > 1 ? 'That is your choice.' : '', basis: 'exploration', evidence: null });

function setup(saved) {
  const ids = new Map(), docListeners = new Map(), timers = new Map(); let serial = 0;
  const doc = { readyState: 'complete', activeElement: null,
    getElementById: id => ids.get(id), createElement: tag => new Node(tag),
    addEventListener(name, fn) { if (!docListeners.has(name)) docListeners.set(name, []); docListeners.get(name).push(fn); },
    dispatchEvent(event) { for (const fn of docListeners.get(event.type) || []) fn(event); } };
  class Node {
    constructor(tag) { this.tag = tag; this.children = []; this.listeners = {}; this.dataset = {}; this.attributes = {}; this.value = ''; this.hidden = false; this.disabled = false; this.isConnected = true;
      this.classList = { toggle() {} }; }
    set id(value) { this._id = value; ids.set(value, this); } get id() { return this._id; }
    set innerHTML(html) {
      this.html = html;
      for (const match of html.matchAll(/<(\w+)\b([^>]*\bid="([^"]+)"[^>]*)>/g)) {
        const node = new Node(match[1]); node.id = match[3]; node.hidden = /\bhidden\b/.test(match[2]); this.append(node);
      }
    }
    setAttribute(k, v) { this.attributes[k] = v; }
    append(...nodes) { this.children.push(...nodes); if (this.tag === 'select' && !this.value && nodes[0]) this.value = nodes[0].value; }
    replaceChildren(...nodes) { this.children = []; this.append(...nodes); if (this.tag === 'select') this.value = nodes[0]?.value || ''; }
    addEventListener(name, fn) { this.listeners[name] = fn; }
    showModal() { this.open = true; } close() { this.open = false; }
    focus() { doc.activeElement = this; }
    querySelectorAll(selector) {
      const result = []; const walk = node => { for (const child of node.children) { if (selector === '[data-keep-answer]' && child.dataset.keepAnswer !== undefined) result.push(child); walk(child); } }; walk(this); return result;
    }
  }
  doc.body = new Node('body'); doc.activeElement = new Node('button');
  const menu = new Node('div'); menu.id = 'llMoreMenu'; const more = new Node('button'); more.id = 'llMoreButton';
  let script = saved || { id: 'one', title: 'One', selectedRole: 'MARK', cards: [{ character: 'MARK', line: 'I waited.' }, { character: 'LOUISA', line: 'Why?' }],
    actorTools: { auditionDate: '2027-01-01', characters: { MARK: { background: 'A choice', notes: 'Existing notes.' }, LOUISA: { notes: 'Keep this too.' } } } };
  const requests = [], replies = []; let canSave = true, confirms = true;
  const window = { addEventListener() {}, rsScriptTools: { current: () => script,
    saveTools(tools) { if (!canSave) return false; script.actorTools = copy(tools); return true; } } };
  const context = vm.createContext({ window, document: doc, Option: function(text, value) { const node = new Node('option'); node.textContent = text; node.value = value; return node; },
    Event, AbortController, alert() {}, confirm: () => confirms,
    setTimeout(fn) { const id = ++serial; timers.set(id, fn); return id; }, clearTimeout(id) { timers.delete(id); },
    fetch: async (_url, options) => {
      requests.push(JSON.parse(options.body)); const next = replies.shift();
      if (next instanceof Error) throw next;
      if (next && typeof next.then === 'function') return await next;
      return { ok: true, json: async () => next || question(requests.length) };
    } });
  vm.runInContext(source, context);
  return { window, doc, requests, replies, timers, el: id => ids.get('rsHotSeat' + id),
    script: () => script, setScript: value => { script = value; }, canSave: value => { canSave = value; }, confirm: value => { confirms = value; },
    open() { window.rsOpenHotSeat(); }, async start() { await ids.get('rsHotSeatStart').onclick(); },
    async answer(text) { const input = ids.get('rsHotSeatAnswer'); input.value = text; input.listeners.input(); await ids.get('rsHotSeatSend').onclick(); },
    keepButtons: () => ids.get('rsHotSeatDialog').querySelectorAll('[data-keep-answer]') };
}

test('opens without sending anything, follows answers and saves chosen answers without overwriting notebook data', async () => {
  const h = setup(); h.open(); assert.equal(h.requests.length, 0); await h.start();
  assert.equal(h.requests[0].character, 'MARK'); assert.equal(h.requests[0].history.length, 0);
  assert.equal(h.script().actorTools.hotSeat.MARK.turns.length, 1);
  await h.answer('I wanted her to feel welcome.');
  assert.equal(h.requests[1].history[0].answer, 'I wanted her to feel welcome.');
  assert.equal(h.script().actorTools.hotSeat.MARK.turns.length, 2);
  h.keepButtons()[0].onclick();
  const tools = h.script().actorTools;
  assert.equal(tools.auditionDate, '2027-01-01'); assert.equal(tools.characters.LOUISA.notes, 'Keep this too.');
  assert.equal(tools.characters.MARK.background, 'A choice'); assert.match(tools.characters.MARK.notes, /^Existing notes\./);
  assert.match(tools.characters.MARK.notes, /Hot Seat — acting choice/); assert.match(tools.characters.MARK.notes, /I wanted her/);
  assert.equal(h.keepButtons()[0].disabled, true); h.keepButtons()[0].onclick();
  assert.equal(h.script().actorTools.characters.MARK.notes, tools.characters.MARK.notes);
});

test('connection failures preserve the draft and retry sends one answer without duplicating the interview', async () => {
  const h = setup(); h.open(); await h.start(); h.replies.push(new Error('Offline'));
  await h.answer('I am afraid to ask.');
  assert.equal(h.el('Answer').value, 'I am afraid to ask.'); assert.equal(h.script().actorTools.hotSeat.MARK.turns.length, 1);
  assert.equal(h.script().actorTools.hotSeat.MARK.draft, 'I am afraid to ask.'); assert.match(h.el('Status').textContent, /Offline/);
  await h.el('Send').onclick(); assert.equal(h.requests.at(-1).history.length, 1);
  assert.equal(h.script().actorTools.hotSeat.MARK.turns.length, 2); assert.equal(h.el('Answer').value, '');
});

test('interviews and drafts resume separately for each character and survive reopening', async () => {
  const h = setup(); h.open(); await h.start(); h.el('Answer').value = 'Still thinking'; h.el('Answer').listeners.input();
  h.el('Character').value = 'LOUISA'; h.el('Character').onchange(); assert.equal(h.el('Welcome').hidden, false);
  await h.start(); assert.equal(h.requests.at(-1).character, 'LOUISA');
  h.el('Character').value = 'MARK'; h.el('Character').onchange(); assert.equal(h.el('Answer').value, 'Still thinking');
  h.el('Close').onclick(); assert.equal(h.el('Dialog').open, false);
  const reopened = setup(copy(h.script())); reopened.open(); assert.equal(reopened.el('Answer').value, 'Still thinking');
  assert.equal(reopened.requests.length, 0);
});

test('skipping is explicit and eight questions finish locally without a ninth AI request', async () => {
  const h = setup(); h.open(); await h.start(); await h.el('Skip').onclick();
  assert.deepEqual(h.requests[1].history[0], { question: question(1).question, answer: '', skipped: true });
  assert.equal(h.keepButtons().length, 0);
  for (let i = 2; i <= 8; i++) await h.answer('My choice ' + i);
  assert.equal(h.requests.length, 8); assert.equal(h.script().actorTools.hotSeat.MARK.finished, true);
  assert.equal(h.el('Complete').hidden, false); assert.equal(h.keepButtons().length, 7);
});

test('close and script changes cancel requests; late responses cannot write to a different script', async () => {
  for (const action of ['close', 'change']) {
    const h = setup(); h.open(); let resolve;
    h.replies.push(new Promise(done => { resolve = done; })); const pending = h.start();
    assert.equal(h.el('Character').disabled, true);
    if (action === 'close') h.el('Close').onclick(); else {
      h.doc.dispatchEvent(new Event('rs-script-changing')); h.setScript({ id: 'two', title: 'Two', cards: [{ character: 'B', line: 'New.' }] });
    }
    resolve({ ok: true, json: async () => question(1) }); await pending;
    assert.equal(h.el('Dialog').open, false); assert.equal(h.script().actorTools?.hotSeat, undefined);
    assert.equal(h.timers.size, 0);
  }
});

test('storage failures keep the interview open so a later save can recover it', async () => {
  const h = setup(); h.open(); h.canSave(false); await h.start();
  assert.match(h.el('Status').textContent, /could not be saved/);
  h.el('Close').onclick(); assert.equal(h.el('Dialog').open, true);
  h.canSave(true); h.el('Close').onclick(); assert.equal(h.el('Dialog').open, false);
  assert.equal(h.script().actorTools.hotSeat.MARK.turns.length, 1);
});

test('new interviews retain the old interview on failure, and rejected confirmation sends no request', async () => {
  const h = setup(); h.open(); await h.start(); await h.answer('A useful choice.');
  const saved = copy(h.script().actorTools.hotSeat.MARK);
  h.el('New').onclick(); h.el('Focus').value = 'physical'; h.confirm(false); await h.start();
  assert.equal(h.requests.length, 2); assert.deepEqual(h.script().actorTools.hotSeat.MARK, saved);
  h.confirm(true); h.replies.push(new Error('Offline')); await h.start();
  assert.deepEqual(h.script().actorTools.hotSeat.MARK, saved); assert.equal(h.el('Focus').disabled, false);
  await h.start(); assert.equal(h.requests.at(-1).focus, 'physical'); assert.equal(h.script().actorTools.hotSeat.MARK.turns.length, 1);
});
