const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm');

function setup({ script = null, speech = false, storageError = false } = {}) {
  const ids = new Map(), listeners = new Map(), intervals = new Map(), timeouts = new Map();
  let now = 0, timerId = 0, activeScript = script, rehearsalStarts = 0, spoken = [], cancellations = 0;
  const document = { readyState: 'complete', hidden: false, activeElement: null,
    getElementById: id => ids.get(id), createElement: tag => new Node(tag),
    querySelector: selector => selector.includes('ll-v12-dashboard') ? homeTiles : selector.includes('ll-rehearsal-tiles') ? optionTiles : null,
    addEventListener(name, fn) { if (!listeners.has(name)) listeners.set(name, []); listeners.get(name).push(fn); },
    dispatchEvent(event) { for (const fn of listeners.get(event.type) || []) fn(event); }
  };
  class Node {
    constructor(tag) { this.tag = tag; this.children = []; this.hidden = false; this.disabled = false; this.checked = false; this.value = ''; this.attributes = {}; this.classList = { toggle() {} }; }
    set id(value) { this._id = value; ids.set(value, this); } get id() { return this._id; }
    set innerHTML(html) {
      for (const match of html.matchAll(/<(\w+)\b([^>]*)>/g)) {
        const id = match[2].match(/\bid="([^"]+)"/)?.[1];
        if (!id && !match[2].includes('name="rsWarmupMode"')) continue;
        const node = new Node(match[1]); if (id) node.id = id;
        node.hidden = /\bhidden\b/.test(match[2]); node.checked = /\bchecked\b/.test(match[2]);
        node.name = match[2].match(/\bname="([^"]+)"/)?.[1]; node.value = match[2].match(/\bvalue="([^"]+)"/)?.[1] || '';
        this.children.push(node);
      }
    }
    get options() { return this.children; }
    replaceChildren(...children) { this.children = children; if (this.tag === 'select') this.value = children[0]?.value || ''; }
    append(...children) { this.children.push(...children); }
    setAttribute(key, value) { this.attributes[key] = value; }
    querySelector(selector) {
      if (selector === 'h2') return this.heading ||= new Node('h2');
      const radios = this.children.filter(child => child.name === 'rsWarmupMode');
      return selector.includes(':checked') ? radios.find(node => node.checked) : radios.find(node => node.value === selector.match(/\[value="([^"]+)"\]/)?.[1]);
    }
    querySelectorAll() { return this.children.filter(child => child.name === 'rsWarmupMode'); }
    focus() { document.activeElement = this; }
    click() { if (!this.disabled) this.onclick?.(); }
  }
  const homeTiles = new Node('div'), optionTiles = new Node('div');
  for (const id of ['llMoreMenu', 'llMoreButton', 'startRehearsalTop', 'studioStop', 'backToOptions']) { const node = new Node('button'); node.id = id; }
  ids.get('startRehearsalTop').onclick = () => rehearsalStarts++;
  function show(key) {
    ids.get('rsWarmup').hidden = key !== 'warmup';
    document.dispatchEvent({ type: 'rs-page-shown', detail: key });
  }
  const window = {
    rsWarmupNavigation: { register() {}, open: () => show('warmup'), home: () => show('home'), back: () => show('home') },
    rsScriptTools: { current: () => activeScript }, addEventListener() {}
  };
  if (speech) {
    window.SpeechSynthesisUtterance = function(text) { this.text = text; };
    window.speechSynthesis = { getVoices: () => [{ voiceURI: 'british', name: 'British voice', lang: 'en-GB' }], addEventListener() {},
      speak(utterance) { spoken.push(utterance); utterance.onstart?.(); }, cancel() { cancellations++; } };
  }
  const context = vm.createContext({ window, document, navigator: {}, Event,
    performance: { now: () => now },
    localStorage: { getItem() { if (storageError) throw Error('unavailable'); return null; }, setItem() { if (storageError) throw Error('full'); } },
    setInterval(fn) { const id = ++timerId; intervals.set(id, fn); return id; }, clearInterval(id) { intervals.delete(id); },
    setTimeout(fn) { const id = ++timerId; timeouts.set(id, fn); return id; }, clearTimeout(id) { timeouts.delete(id); },
    Option: function(text, value) { const node = new Node('option'); node.textContent = text; node.value = value; return node; }
  });
  for (const path of ['vocal-warmup-core.js', 'vocal-warmup.js']) vm.runInContext(fs.readFileSync(path, 'utf8'), context);
  const el = suffix => ids.get('rsWarmup' + suffix);
  return { document, window, el, homeTiles, optionTiles, spoken, cancellations: () => cancellations, intervals,
    click: suffix => el(suffix).click(), open: () => window.rsOpenWarmup(), tick(ms) { now += ms; for (const fn of intervals.values()) fn(); },
    event: (type, detail) => document.dispatchEvent({ type, detail }), setScript: next => { activeScript = next; },
    rehearsalStarts: () => rehearsalStarts,
    mode(value) { const radios = el('').querySelectorAll(); radios.forEach(node => node.checked = node.value === value); radios.find(node => node.checked).onchange(); }
  };
}

test('a session works without a script, speech support or browser storage', () => {
  const h = setup({ storageError: true }); h.open();
  assert.equal(h.homeTiles.children.length, 1); assert.equal(h.optionTiles.children.length, 1);
  assert.equal(h.el('UseScript').disabled, true); assert.equal(h.el('VoiceField').hidden, true);
  h.click('Start'); assert.equal(h.el('Session').hidden, false); assert.equal(h.el('Remaining').textContent, '10:00');
  assert.equal(h.el('Speech').disabled, true); assert.equal(h.intervals.size, 1);
  h.tick(60000); assert.equal(h.el('StageTitle').textContent, 'Find an easy breath');
  h.click('Repeat'); assert.equal(h.document.activeElement, h.el('Cue'));
  h.tick(540000); assert.equal(h.el('Complete').hidden, false); assert.equal(h.intervals.size, 0);
  assert.equal(h.el('Rehearse').hidden, true); assert.match(h.el('FinishText').textContent, /ten-minute routine/);
});

test('pause, page navigation and backgrounding all preserve the timer and require explicit resume', () => {
  const h = setup(); h.open(); h.click('Start'); h.tick(10000); h.click('Pause');
  assert.equal(h.el('Pause').textContent, 'Resume'); assert.equal(h.el('Repeat').disabled, true);
  h.tick(900000); assert.equal(h.el('Remaining').textContent, '9:50');
  h.click('Pause'); h.tick(5000); assert.equal(h.el('Remaining').textContent, '9:45');
  h.click('Home'); h.tick(60000); h.open(); assert.equal(h.el('Pause').textContent, 'Resume');
  assert.equal(h.el('Remaining').textContent, '9:45');
  h.click('Pause'); h.document.hidden = true; h.event('visibilitychange'); h.tick(60000);
  h.document.hidden = false; h.event('visibilitychange'); assert.equal(h.el('Pause').textContent, 'Resume');
  assert.equal(h.el('Remaining').textContent, '9:45'); assert.equal(h.intervals.size, 0);
  h.click('Pause'); h.event('rs-page-shown', 'help:warmup'); h.tick(60000);
  assert.equal(h.el('Pause').textContent, 'Resume'); assert.equal(h.el('Remaining').textContent, '9:45');
});

test('Stop / Reset cancels a running guide and restarts at ten minutes without stale speech or timers', () => {
  const h = setup({ speech: true }); h.open(); h.mode('familiar'); h.click('Start'); h.tick(10000);
  const oldSpeech = h.spoken.at(-1), cancellations = h.cancellations();
  h.click('Reset');
  assert.equal(h.el('Setup').hidden, false); assert.equal(h.el('Session').hidden, true);
  assert.equal(h.el('Complete').hidden, true); assert.equal(h.intervals.size, 0);
  assert.ok(h.cancellations() > cancellations); assert.equal(h.document.activeElement, h.el('Start'));
  assert.match(h.el('Status').textContent, /reset/); assert.equal(h.el('NewMix').disabled, true);
  h.tick(900000); assert.equal(h.el('Complete').hidden, true);
  h.click('Start');
  assert.equal(h.el('Remaining').textContent, '10:00'); assert.equal(h.el('Progress').value, 0);
  assert.equal(h.el('StageNumber').textContent, 'Stage 1 of 6'); assert.equal(h.intervals.size, 1);
  const status = h.el('Status').textContent;
  oldSpeech.onerror({ error: 'not-allowed' }); assert.equal(h.el('Status').textContent, status);
  h.tick(5000); assert.equal(h.el('Remaining').textContent, '9:55');
});

test('Stop / Reset also restarts a paused silent session with the selected script and voice preferences', () => {
  const h = setup({ speech: true, script: { title: 'Test scene', selectedRole: 'M', cards: [{ character: 'M', line: 'Keep this line.' }] } });
  h.open(); h.el('UseScript').checked = true; h.el('UseScript').onchange();
  h.el('Voice').value = 'british'; h.el('Voice').onchange(); h.click('Speech');
  h.click('Start'); h.tick(60000); h.click('Pause'); h.click('Skip'); h.click('Reset');
  assert.equal(h.intervals.size, 0); assert.equal(h.el('Setup').hidden, false);
  assert.equal(h.el('UseScript').checked, true); assert.equal(h.el('Role').value, 'M');
  assert.equal(h.el('Voice').value, 'british'); assert.equal(h.el('Speech').attributes['aria-pressed'], 'false');
  h.click('Start'); assert.equal(h.el('Remaining').textContent, '10:00');
  assert.equal(h.el('Pause').textContent, 'Pause'); assert.equal(h.spoken.length, 0);
  h.tick(540000); assert.equal(h.el('Practice').textContent, 'Keep this line.');
  h.tick(60000); assert.match(h.el('FinishText').textContent, /finished your ten-minute routine/);
  h.click('Again'); h.click('Start'); assert.equal(h.el('Remaining').textContent, '10:00');
});

test('skipping while paused stays paused, ends cleanly and does not claim ten minutes were practised', () => {
  const h = setup(); h.open(); h.click('Start'); h.click('Pause'); h.click('Skip');
  assert.equal(h.el('Pause').textContent, 'Resume'); assert.equal(h.el('StageTitle').textContent, 'Find an easy breath');
  for (let i = 0; i < 5; i++) h.click('Skip');
  assert.equal(h.el('Complete').hidden, false); assert.match(h.el('FinishText').textContent, /skipped/);
  assert.doesNotMatch(h.el('FinishText').textContent, /finished your ten-minute/);
  assert.equal(h.intervals.size, 0); h.click('Again'); assert.equal(h.el('Setup').hidden, false);
});

test('script mode uses the chosen role, leaves all script data alone and resets after script edits', () => {
  const script = { id: 'one', title: '<script>title</script>', selectedRole: 'MARK', cards: [
    { character: 'LOUISA', line: 'Not my line.' }, { character: 'MARK', line: 'I kept the letter.  I thought you would come back.' }
  ], learnt: [1], actorTools: { notes: 'Keep.' } };
  const original = JSON.stringify(script), h = setup({ script }); h.open();
  h.el('UseScript').checked = true; h.el('UseScript').onchange();
  assert.equal(h.el('Role').value, 'MARK'); h.click('Start'); h.tick(540000);
  assert.equal(h.el('StageTitle').textContent, 'Bring in your script');
  assert.equal(h.el('Practice').textContent, script.cards[1].line); assert.match(h.el('Source').textContent, /MARK · Card 2/);
  assert.equal(JSON.stringify(script), original);
  h.event('rs-cards-edited'); assert.equal(h.el('Setup').hidden, false); assert.equal(h.intervals.size, 0);
});

test('repeat, mute, speech errors and other audio features leave the timer under user control', () => {
  const h = setup({ speech: true }); h.open(); h.click('Start');
  assert.equal(h.spoken.length, 1); assert.equal(h.spoken[0].voice.lang, 'en-GB');
  h.tick(10000); h.click('Repeat'); assert.equal(h.spoken.length, 2); assert.equal(h.el('Remaining').textContent, '9:50');
  h.click('Speech'); const count = h.spoken.length; h.click('Repeat'); assert.equal(h.spoken.length, count);
  assert.equal(h.el('Speech').attributes['aria-pressed'], 'false'); assert.ok(h.cancellations() > 0);
  h.click('Speech'); h.spoken.at(-1).onerror({ error: 'not-allowed' });
  assert.match(h.el('Status').textContent, /unavailable/); h.tick(1000); assert.equal(h.el('Remaining').textContent, '9:49');
  h.event('rs-stop-playback'); assert.equal(h.el('Pause').textContent, 'Resume'); assert.equal(h.intervals.size, 0);
  h.click('Pause'); h.tick(1000); assert.equal(h.el('Remaining').textContent, '9:48');
  h.click('Home'); assert.equal(h.intervals.size, 0);
});

test('the familiar routine disables remix and completion can enter rehearsal', () => {
  const h = setup({ script: { id: 'one', cards: [{ character: 'M', line: 'Hello there.' }] } });
  h.open(); h.mode('familiar'); assert.equal(h.el('NewMix').disabled, true);
  h.click('Start'); h.tick(600000); assert.equal(h.el('Rehearse').hidden, false);
  h.click('Rehearse'); assert.equal(h.rehearsalStarts(), 1); assert.equal(h.intervals.size, 0);
});
