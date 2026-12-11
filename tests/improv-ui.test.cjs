const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm');
const flush = async () => { for (let i = 0; i < 6; i++) await new Promise(resolve => setImmediate(resolve)); };
function setup({ microphone = false, storageError = false } = {}) {
  const ids = new Map(), listeners = new Map(), intervals = new Map(), timeouts = new Map(), requests = [], microphones = [], spoken = [];
  let now = 0, timerId = 0, stored = null;
  const document = { readyState: 'complete', hidden: false, activeElement: null,
    getElementById: id => ids.get(id), createElement: tag => new Node(tag),
    querySelector: selector => selector.includes('dashboard') ? homeTiles : selector.includes('rehearsal-tiles') ? optionTiles : null,
    addEventListener(name, fn) { if (!listeners.has(name)) listeners.set(name, []); listeners.get(name).push(fn); },
    dispatchEvent(event) { for (const fn of listeners.get(event.type) || []) fn(event); }
  };
  class Node {
    constructor(tag) { this.tag = tag; this.children = []; this.dataset = {}; this.listeners = {}; this.value = ''; this.hidden = false; this.disabled = false; this.checked = false; this.attributes = {}; this.classList = { toggle() {} }; }
    set id(value) { this._id = value; ids.set(value, this); } get id() { return this._id; }
    set innerHTML(html) {
      for (const match of html.matchAll(/<(\w+)\b([^>]*)>/g)) {
        const id = match[2].match(/\bid="([^"]+)"/)?.[1]; if (!id) continue;
        const node = new Node(match[1]); node.id = id; node.hidden = /\bhidden\b/.test(match[2]); node.checked = /\bchecked\b/.test(match[2]);
        const field = match[2].match(/data-scene-field="([^"]+)"/)?.[1]; if (field) node.dataset.sceneField = field;
        this.children.push(node);
      }
    }
    get options() { return this.children; }
    replaceChildren(...nodes) { this.children = nodes; if (this.tag === 'select') this.value = nodes[0]?.value || ''; }
    append(...nodes) { this.children.push(...nodes); }
    setAttribute(key, value) { this.attributes[key] = value; }
    addEventListener(name, fn) { this.listeners[name] = fn; }
    querySelector(selector) { if (selector === 'h2' || selector === 'h3') return new Node(selector); return null; }
    querySelectorAll(selector) {
      if (selector === '[data-scene-field]') return [...ids.values()].filter(node => node.dataset.sceneField);
      if (selector === 'input,select,textarea,button') return [...ids.values()].filter(node => node.dataset.sceneField || /rsImprov(Mode|Tone|Length|Surprise|Own|Brief|Dictate|ActorHint|PartnerHint|Develop|Manual|Start|Another|First)$/.test(node.id || ''));
      return [];
    }
    focus() { document.activeElement = this; }
    click() { if (!this.disabled) return this.onclick?.(); }
  }
  const homeTiles = new Node('div'), optionTiles = new Node('div');
  const show = key => { ids.get('rsImprov').hidden = key !== 'improv'; document.dispatchEvent({ type: 'rs-page-shown', detail: key }); };
  const window = { rsImprovNavigation: { register() {}, open: () => show('improv'), home: () => show('home'), back: () => show('home') }, addEventListener() {}, scrollTo() {},
    SpeechSynthesisUtterance: function(text) { this.text = text; }, speechSynthesis: { cancel() {}, getVoices: () => [], addEventListener() {}, speak(value) { spoken.push(value); value.onstart?.(); } } };
  if (microphone) window.SpeechRecognition = class { constructor() { microphones.push(this); } start() {} stop() { this.stopped = true; } abort() { this.aborted = true; } };
  const context = vm.createContext({ window, document, navigator: {}, location: { hostname: 'localhost' }, Event, AbortController,
    performance: { now: () => now },
    fetch(url, options) { return new Promise(resolve => requests.push({ url, options, payload: JSON.parse(options.body), resolve })); },
    localStorage: { getItem() { if (storageError) throw Error('unavailable'); return null; }, setItem(key, value) { if (storageError) throw Error('full'); stored = value; } },
    setInterval(fn) { const id = ++timerId; intervals.set(id, fn); return id; }, clearInterval(id) { intervals.delete(id); },
    setTimeout(fn) { const id = ++timerId; timeouts.set(id, fn); return id; }, clearTimeout(id) { timeouts.delete(id); },
    Option: function(text, value) { const node = new Node('option'); node.textContent = text; node.value = value; return node; }
  });
  for (const path of ['improv-core.js', 'improv.js']) vm.runInContext(fs.readFileSync(path, 'utf8'), context);
  const el = suffix => ids.get('rsImprov' + suffix);
  return { el, window, document, requests, microphones, spoken, intervals, homeTiles, optionTiles, stored: () => JSON.parse(stored || '{}'),
    open: () => window.rsOpenImprov(), click: suffix => el(suffix).click(),
    change(suffix, value) { el(suffix).value = value; el(suffix).onchange?.(); },
    input(suffix, value) { el(suffix).value = value; el(suffix).listeners.input?.(); },
    tick(ms) { now += ms; for (const fn of intervals.values()) fn(); },
    event: (type, detail) => document.dispatchEvent({ type, detail }),
    answer(index, value, status = 200) { requests[index].resolve(Response.json(value, { status })); }
  };
}

test('solo needs no script or API; timer, pause, background, reset and completion work', () => {
  const h = setup({ storageError: true }); h.open(); assert.equal(h.homeTiles.children.length, 1); assert.equal(h.optionTiles.children.length, 1);
  h.click('Start'); assert.equal(h.el('Session').hidden, false); assert.equal(h.requests.length, 0);
  h.tick(10000); h.click('Pause'); h.tick(60000); assert.equal(h.el('Time').textContent, '2:50');
  h.click('Pause'); h.document.hidden = true; h.event('visibilitychange'); h.tick(60000); h.document.hidden = false;
  assert.equal(h.el('Pause').textContent, 'Resume'); assert.equal(h.el('Time').textContent, '2:50');
  h.click('Restart'); assert.equal(h.el('Time').textContent, '3:00');
  h.tick(180000); assert.equal(h.el('TimeUp').hidden, false); assert.equal(h.el('Session').hidden, false);
  h.click('Finish'); assert.equal(h.el('Complete').hidden, false); assert.equal(h.intervals.size, 0);
});
test('own scene preserves the brief and assigned roles and checks missing fields', () => {
  const h = setup(); h.open(); h.click('Own'); h.input('Brief', 'My chef is leaving halfway through service.');
  h.input('ActorHint', 'Manager'); h.input('PartnerHint', 'Chef'); h.click('Manual');
  assert.equal(h.el('FieldActorRole').value, 'Manager'); assert.equal(h.el('FieldPartnerRole').value, 'Chef');
  assert.equal(h.el('FieldSituation').value, h.el('Brief').value);
  h.click('Start'); assert.match(h.el('Status').textContent, /where the scene takes place/); assert.equal(h.el('Session').hidden, true);
  h.input('FieldLocation', 'Kitchen'); h.input('FieldObjective', 'Persuade the chef to stay'); h.click('Start');
  assert.equal(h.el('Session').hidden, false); assert.equal(h.requests.length, 0);
});
test('cancelled setup requests cannot overwrite the scene or the actor’s idea', async () => {
  const h = setup(); h.open(); h.click('Own'); h.input('Brief', 'Two neighbours in a garden.'); h.click('Develop');
  assert.equal(h.requests.length, 1); h.click('Cancel'); assert.equal(h.requests[0].options.signal.aborted, true);
  h.answer(0, { scene: h.window.rsImprovCore.surprise('dramatic') }); await flush();
  assert.equal(h.el('Editor').hidden, true); assert.equal(h.el('Brief').value, 'Two neighbours in a garden.');
});
test('AI turns wait for explicit handover, retain failed replies and preserve established history on retry', async () => {
  const h = setup(); h.open(); h.change('Mode', 'partner'); h.click('Start');
  assert.equal(h.requests[0].payload.history.length, 0); h.tick(15000); assert.equal(h.el('Time').textContent, '3:00', 'AI wait does not spend acting time');
  h.answer(0, { line: 'You kept my keys.' }); await flush(); assert.equal(h.el('PartnerLine').textContent, 'You kept my keys.');
  h.input('Reply', 'Alex asked me to keep them.'); assert.equal(h.requests.length, 1);
  h.click('Over'); assert.equal(h.requests[1].payload.history.at(-1).text, 'Alex asked me to keep them.');
  h.answer(1, { error: 'Please try again.' }, 502); await flush(); assert.equal(h.el('Reply').value, 'Alex asked me to keep them.');
  h.click('Over'); h.answer(2, { line: 'Alex knows how to make an entrance.' }); await flush();
  assert.equal(h.el('Reply').value, ''); h.click('Finish');
  assert.equal(h.el('History').children.length, 3, 'Retries do not duplicate actor turns');
  assert.ok(!JSON.stringify(h.stored()).includes('Alex'), 'Dialogue is never written to local storage');
});
test('pause and navigation abort pending replies and ignore late responses', async () => {
  const h = setup(); h.open(); h.change('Mode', 'partner'); h.change('First', 'actor'); h.click('Start');
  h.input('Reply', 'Wait for me.'); h.click('Over'); h.click('Home');
  assert.equal(h.requests[0].options.signal.aborted, true); h.answer(0, { line: 'A late line.' }); await flush();
  h.open(); assert.equal(h.el('Pause').textContent, 'Resume'); assert.notEqual(h.el('PartnerLine').textContent, 'A late line.');
  assert.equal(h.el('Reply').value, 'Wait for me.'); h.click('Pause'); h.click('Over');
  h.answer(1, { line: 'I am here.' }); await flush(); assert.equal(h.el('PartnerLine').textContent, 'I am here.');
});
test('explicit microphone handover waits for final recognition, and stale microphone events cannot change a reset scene', async () => {
  const h = setup({ microphone: true }); h.open(); h.change('Mode', 'partner'); h.change('First', 'actor'); h.click('Start'); h.click('Speak');
  const mic = h.microphones[0]; mic.onresult({ results: [[{ transcript: 'I wanted to' }]] });
  assert.equal(h.requests.length, 0); h.click('Over'); assert.equal(mic.stopped, true); assert.equal(h.requests.length, 0);
  mic.onresult({ results: [[{ transcript: 'I wanted to tell you about Alex.' }]] }); mic.onend();
  assert.equal(h.requests[0].payload.history[0].text, 'I wanted to tell you about Alex.');
  h.answer(0, { line: 'Tell me.' }); await flush(); h.click('Speak'); const old = h.microphones[1]; h.click('Restart');
  assert.equal(old.aborted, true); old.onresult({ results: [[{ transcript: 'Stale words' }]] }); old.onend();
  assert.equal(h.el('Reply').value, ''); assert.equal(h.el('Time').textContent, '3:00');
});
