const { test } = require('node:test');
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm');
const html = fs.readFileSync('index.html', 'utf8');
function setup() {
  const nodes = new Map(), storage = new Map(), listeners = new Map();
  const get = id => { if (!nodes.has(id)) nodes.set(id, { value: '', hidden: false, textContent: '', focus() {}, replaceChildren(...items) { this.options = items; this.value = items[0]?.value || ''; } }); return nodes.get(id); };
  const scripts = [{ id: 'one', title: 'One', cards: [{ character: 'ALEX', line: 'Hello.' }, { character: 'SAM', line: 'You came.' }] }, { id: 'two', title: 'Two', cards: [{ character: 'ALEX', line: 'Goodbye.' }] }];
  const page = { hidden: true, querySelector: () => ({ focus() {} }) };
  const sandbox = { document: { getElementById: get, addEventListener: (event, fn) => { if (!listeners.has(event)) listeners.set(event, []); listeners.get(event).push(fn); } },
    fourWsPage: page, withCurrentScript: () => scripts, roleOf: card => card.character,
    Option: function(text, value) { this.text = text; this.value = value; },
    localStorage: { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value) },
    window: { rsFourWsNavigation: { open: () => { page.hidden = false; }, back: () => { page.hidden = true; }, home: () => { page.hidden = true; }, scripts() {} } } };
  const ctx = vm.createContext(sandbox), start = html.indexOf("let fourScript=null,fourDraftKey='';"), end = html.indexOf("document.getElementById('fourExport').onclick", start);
  vm.runInContext(html.slice(start, end), ctx);
  return { ctx, get, storage, scripts, page, listeners, switchRole(role) { get('fourCharacter').value = role; get('fourCharacter').onchange(); } };
}
test('existing saved Four Ws analyses load through the unchanged script and character keys', () => {
  const h = setup(); h.storage.set('ll-four-ws-v1-one-', JSON.stringify({ Who: 'Saved scene identity.', When: 'Just before dawn.' }));
  h.storage.set('ll-four-ws-v1-one-ALEX', JSON.stringify({ Who: 'Saved Alex identity.' }));
  h.ctx.openFourWs(h.scripts[0]); assert.equal(h.get('fourWho').value, 'Saved scene identity.'); assert.equal(h.get('fourWhen').value, 'Just before dawn.');
  h.switchRole('ALEX'); assert.equal(h.get('fourWho').value, 'Saved Alex identity.');
});
test('unsaved drafts survive character switches and return navigation without leaking into other scripts', () => {
  const h = setup(); h.ctx.openFourWs(h.scripts[0]); h.switchRole('ALEX'); h.get('fourWho').value = 'My unsaved Alex choice.';
  h.switchRole('SAM'); assert.equal(h.get('fourWho').value, ''); h.get('fourWho').value = 'My Sam choice.';
  h.switchRole('ALEX'); assert.equal(h.get('fourWho').value, 'My unsaved Alex choice.');
  h.get('fourClose').onclick(); h.ctx.openFourWs(h.scripts[0]); assert.equal(h.get('fourWho').value, 'My unsaved Alex choice.');
  h.get('fourSave').onclick(); assert.equal(JSON.parse(h.storage.get('ll-four-ws-v1-one-ALEX')).Who, 'My unsaved Alex choice.');
  h.ctx.openFourWs(h.scripts[1]); assert.equal(h.get('fourWho').value, '');
  h.ctx.openFourWs(h.scripts[0]); assert.equal(h.get('fourWho').value, 'My unsaved Alex choice.');
});
test('Four Ws opens with an empty state when no script is active', () => {
  const h = setup(); h.ctx.openFourWs(null); assert.equal(h.get('fourEmpty').hidden, false); assert.equal(h.get('fourWorksheet').hidden, true); assert.equal(h.page.hidden, false);
});
