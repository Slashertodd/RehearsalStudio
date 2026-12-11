import * as core from './text-work-core.mjs';

function init() {
  const api = window.rsScriptTools, nav = window.rsTextWorkNavigation;
  if (!api || !nav || document.getElementById('rsTextWork')) return;
  const $ = id => document.getElementById('rsText' + id);
  const page = document.createElement('section');
  page.id = 'rsTextWork'; page.className = 'll-v12-panel'; page.hidden = true;
  page.innerHTML = `
    <div class="ll-v12-panel-head"><button type="button" id="rsTextBack" class="ll-v12-back">Back</button><h2 tabindex="-1">Ken Rea’s Text Work</h2><button type="button" id="rsTextHome" class="ll-v12-home">Home</button></div>
    <div class="rs-text-credit"><strong>Inspired by Ken Rea’s approach to working on text</strong><p>Explore the thinking beneath the words and find choices you can play. Start with a passage, try one exercise, then compare a different approach.</p><p class="rs-text-small">These are Rehearsal Studio’s own exercises and AI suggestions, informed by the themes in Ken Rea’s public course outline.</p></div>
    <details class="rs-text-reference"><summary>About this approach</summary><p>Ken Rea’s text work teaching includes thought changes, key words, objectives, a point of concentration, initiative and mantras. Use this lab to explore those themes with your own words or your active script.</p><p>The explanations and practice prompts here are original adaptations, rather than lessons from his course. AI ideas are possibilities for you to test. This feature is independent and is not endorsed by Ken Rea.</p><p>Original teaching: <a href="https://ken-rea.com/p/ken-rea-teaches-acting" target="_blank" rel="noopener">Ken Rea Teaches Acting</a>.</p></details>
    <div class="rs-text-setup">
      <label>Practise with<select id="rsTextMode"><option value="script">My active script</option><option value="free">My own passage</option></select></label>
      <p id="rsTextScriptInfo" class="rs-text-small"></p>
      <div id="rsTextScriptFields" class="rs-text-fields"><label>Your character<select id="rsTextRole"></select></label><label>Starting card<select id="rsTextStart"></select></label><label>Passage length<select id="rsTextCount"><option value="1">One card</option><option value="3" selected>Up to three cards</option><option value="6">Up to six cards</option></select></label></div>
      <div id="rsTextFreeFields" hidden><label>Character or speaker<input id="rsTextFreeRole" maxlength="150" value="Speaker"></label><label>Your passage<textarea id="rsTextFreePassage" rows="4" maxlength="12000" placeholder="Paste a short monologue or speech here.">I kept the light on. I thought you might need it. But you have your own key now, don’t you?</textarea></label><p class="rs-text-small">The starting passage is an original example. Replace it with your own words whenever you like.</p></div>
      <details id="rsTextPassagePanel" class="rs-text-reference" open><summary id="rsTextPassageLabel">Your passage</summary><div id="rsTextPreview"></div></details>
    </div>
    <fieldset class="rs-text-methods"><legend>Choose an exercise</legend><div id="rsTextMethods" class="rs-text-method-buttons"></div></fieldset>
    <div class="rs-text-guide"><h3 id="rsTextGuideTitle" tabindex="-1"></h3><p id="rsTextGuideIdea"></p><ol id="rsTextGuideSteps"></ol><p class="rs-text-small">Keep the same words. Try the exercise aloud, then compare your two versions.</p></div>
    <div class="rs-text-notes"><label><span id="rsTextChoiceLabel"></span><textarea id="rsTextChoice" rows="3" maxlength="2000" placeholder="A choice to try…"></textarea></label>
      <div class="rs-text-ai-actions"><button type="button" id="rsTextAI" class="primary">Explore this passage with AI</button><button type="button" id="rsTextCancel" hidden>Cancel request</button></div>
      <p class="rs-text-small">Optional: sends only this passage, your selected character, exercise and written choice to OpenAI. Internet access is needed. Nothing is sent until you tap the AI button.</p>
      <p id="rsTextStatus" role="status" aria-live="polite"></p><a id="rsTextLiveApp" href="https://rehearsal-studio.netlify.app" target="_blank" rel="noopener" hidden>Open the live Netlify app for AI text work</a>
      <div id="rsTextResults" hidden><h3 tabindex="-1">AI rehearsal ideas</h3><p class="rs-text-small">These are suggested interpretations to test, rather than facts about the character or an assessment of your acting.</p><p id="rsTextSummary"></p><div id="rsTextUnits"></div><h4>Compare another approach</h4><p id="rsTextComparison"></p></div>
      <label>What did you discover?<textarea id="rsTextReflection" rows="3" maxlength="2000" placeholder="What changed when you tried it? What would you keep?"></textarea></label><p id="rsTextSaveDestination" class="rs-text-small"></p><button type="button" id="rsTextSave" class="primary">Save discovery</button>
    </div>
    <details id="rsTextSavedPanel" class="rs-text-reference" hidden><summary>Saved standalone discoveries</summary><div id="rsTextSavedNotes"></div></details>`;
  nav.register(page);
  const tile = document.createElement('button'); tile.type = 'button'; tile.id = 'rsTextTechniqueTile'; tile.className = 'll-v12-tile rs-technique-tile';
  tile.innerHTML = '<span class="ll-v12-icon" aria-hidden="true">✎</span><strong>Ken Rea’s Text Work</strong><small>Explore a passage through six exercises, with optional AI ideas</small>';
  document.querySelector('#ll-v12-techniques .rs-techniques-list')?.append(tile);
  let focus = 'thoughts', source = null, requestId = 0, controller = null, draftKey = '';
  const saved = new Set(), drafts = new Map();
  const notesKey = 'rs-text-work-discoveries-v1';
  function status(message = '') { $('Status').textContent = message; $('LiveApp').hidden = true; }
  function busy(value) { $('AI').disabled = value; $('AI').textContent = value ? 'Exploring your passage…' : 'Explore this passage with AI'; $('Cancel').hidden = !value; $('Results').setAttribute('aria-busy', String(value)); }
  function cancel(message) { requestId++; controller?.abort(); controller = null; busy(false); if (message) status(message); }
  function readSource() {
    return core.passage($('Mode').value === 'script' ? { script: api.current(), character: $('Role').value, start: Number($('Start').value), count: Number($('Count').value) } : { text: $('FreePassage').value, character: $('FreeRole').value });
  }
  function sourceKey(value) { return JSON.stringify([value?.scriptId, value?.signature, value?.character, value?.cards]); }
  function stashDraft() { if (draftKey) drafts.set(draftKey, { choice: $('Choice').value, reflection: $('Reflection').value }); }
  function loadDraft() {
    draftKey = source ? sourceKey(source) + ':' + focus : '';
    const draft = drafts.get(draftKey); $('Choice').value = draft?.choice || ''; $('Reflection').value = draft?.reflection || '';
  }
  function refreshPassage() {
    stashDraft(); cancel(); $('Results').hidden = true;
    const scriptMode = $('Mode').value === 'script'; $('ScriptFields').hidden = !scriptMode; $('FreeFields').hidden = scriptMode;
    $('ScriptInfo').hidden = !scriptMode && core.roles(api.current()).length > 0;
    $('Preview').replaceChildren(); source = null;
    try {
      source = readSource();
      $('PassageLabel').textContent = scriptMode ? 'Cards ' + source.cards[0].card + '–' + source.cards.at(-1).card + ' · original dialogue' : 'Practice passage · wording unchanged';
      for (const card of source.cards) {
        const label = document.createElement('p'); label.className = 'rs-text-small'; label.textContent = (scriptMode ? 'Card ' + card.card + ' · ' : '') + card.character;
        const words = document.createElement('blockquote'); words.textContent = card.line; $('Preview').append(label, words);
      }
      $('SaveDestination').textContent = scriptMode ? 'Save your choices to ' + source.character + '’s notebook in “' + source.title + '”, under Other character notes.' : 'Save a standalone discovery on this device. Find it below under Saved standalone discoveries.';
      $('Save').textContent = scriptMode ? 'Keep in character notebook' : 'Save standalone discovery';
      $('Save').disabled = false; status(); loadDraft();
    } catch (error) { status(error.message); $('SaveDestination').textContent = ''; $('Save').disabled = true; }
  }
  function fillStarts() {
    const script = api.current(), previous = $('Start').value;
    $('Start').replaceChildren(...(script?.cards || []).flatMap((card, index) => core.speaker(card) === $('Role').value && typeof card.line === 'string' && card.line.trim() ? [new Option('Card ' + (index + 1) + ': ' + card.line.slice(0, 70), String(index))] : []));
    if ([...$('Start').options].some(option => option.value === previous)) $('Start').value = previous;
    refreshPassage();
  }
  function refreshScript() {
    const script = api.current(), roles = core.roles(script), previous = $('Role').value;
    $('Role').replaceChildren(...roles.map(role => new Option(role, role)));
    $('Role').value = roles.includes(previous) ? previous : roles.includes(script?.selectedRole) ? script.selectedRole : roles[0] || '';
    $('Mode').options[0].disabled = !roles.length;
    if (!roles.length) $('Mode').value = 'free';
    $('ScriptInfo').textContent = roles.length ? 'Active script: ' + (script.title || 'Untitled script') + '. Passage lengths include other characters’ replies for context.' : 'No active script is needed. Try the example or paste your own passage.';
    fillStarts(); renderSaved();
  }
  function selectMethod(id) {
    stashDraft(); cancel(); focus = id; const item = core.method(id); $('Results').hidden = true;
    for (const button of $('Methods').children) button.setAttribute('aria-pressed', String(button.dataset.method === id));
    $('GuideTitle').textContent = item.name; $('GuideIdea').textContent = item.idea; $('ChoiceLabel').textContent = item.prompt;
    $('GuideSteps').replaceChildren(...item.steps.map(text => { const li = document.createElement('li'); li.textContent = text; return li; }));
    loadDraft(); status();
  }
  for (const item of core.methods) { const button = document.createElement('button'); button.type = 'button'; button.dataset.method = item.id; button.textContent = item.name; button.onclick = () => selectMethod(item.id); $('Methods').append(button); }
  function markedQuote(quote, words) {
    const block = document.createElement('blockquote'); let cursor = 0;
    const matches = [];
    for (const word of words) { let index = quote.indexOf(word); while (index >= 0) { matches.push({ index, word }); index = quote.indexOf(word, index + word.length); } }
    matches.sort((a, b) => a.index - b.index || b.word.length - a.word.length);
    for (const match of matches) { if (match.index < cursor) continue; block.append(document.createTextNode(quote.slice(cursor, match.index))); const mark = document.createElement('mark'); mark.textContent = match.word; block.append(mark); cursor = match.index + match.word.length; }
    block.append(document.createTextNode(quote.slice(cursor))); return block;
  }
  function renderResults(result) {
    $('Summary').textContent = result.summary; $('Comparison').textContent = result.comparison; $('Units').replaceChildren();
    for (const unit of result.units) {
      const article = document.createElement('article'), label = document.createElement('p'), choice = document.createElement('p'), practice = document.createElement('p'), use = document.createElement('button');
      label.className = 'rs-text-small'; label.textContent = 'Card ' + unit.card + ' · one possibility'; choice.textContent = unit.choice; practice.textContent = unit.practice;
      use.type = 'button'; use.textContent = 'Try this choice'; use.onclick = () => { $('Choice').value = unit.choice; $('Choice').focus(); status('Choice added above. Try it aloud, then write what you discover.'); };
      article.append(label, markedQuote(unit.quote, unit.keyWords), choice, practice, use); $('Units').append(article);
    }
    $('Results').hidden = false; $('Results').querySelector('h3').focus({ preventScroll: true });
  }
  async function explore() {
    let selected;
    try { selected = readSource(); } catch (error) { status(error.message); return; }
    if (sourceKey(selected) !== sourceKey(source)) refreshPassage();
    const targetKey = sourceKey(selected), requestedFocus = focus;
    cancel(); const token = requestId; controller = new AbortController(); const activeController = controller;
    const timeout = setTimeout(() => activeController.abort(), 30000); busy(true); status('Finding a few choices to try…');
    try {
      const endpoint = location.hostname.endsWith('.chatgpt.site') ? 'https://rehearsal-studio.netlify.app/.netlify/functions/text-work' : '/.netlify/functions/text-work';
      const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: activeController.signal,
        body: JSON.stringify({ title: selected.title, character: selected.character, focus, actorChoice: $('Choice').value, cards: selected.cards }) });
      if (token !== requestId) return;
      const type = response.headers.get('content-type') || '';
      if (response.status === 404 || !type.includes('application/json')) throw Object.assign(Error('AI text work needs the deployed Netlify app. The guided exercises work here.'), { liveApp: true });
      const data = await response.json();
      if (!response.ok) throw Error(data.error || 'The AI exercise could not be loaded. Please try again.');
      const result = core.validateResult(data, selected.cards, selected.character);
      if (token !== requestId || requestedFocus !== focus || targetKey !== sourceKey(readSource())) return;
      if (selected.scriptId && (api.current()?.id !== selected.scriptId || core.signature(api.current()) !== selected.signature)) return;
      renderResults(result); status('Try the suggestions aloud. Keep the choices that help you.');
    } catch (error) {
      if (token !== requestId) return;
      status(error.name === 'AbortError' ? 'The request stopped or took too long. Your notes are still here; try again when ready.' : error.message);
      $('LiveApp').hidden = !error.liveApp;
    } finally { clearTimeout(timeout); if (token === requestId) { controller = null; busy(false); } }
  }
  function standaloneNotes() { const value = JSON.parse(localStorage.getItem(notesKey) || '[]'); if (!Array.isArray(value)) throw Error('Saved discoveries could not be read.'); return value; }
  function renderSaved() {
    $('SavedNotes').replaceChildren(); $('SavedPanel').hidden = true;
    try { const entries = standaloneNotes(); for (const entry of entries.slice().reverse()) { if (typeof entry?.text !== 'string') continue; const article = document.createElement('article'); article.textContent = entry.text; $('SavedNotes').append(article); } $('SavedPanel').hidden = !$('SavedNotes').children.length; } catch {}
  }
  function saveDiscovery() {
    try {
      const selected = readSource();
      if (selected.scriptId && (api.current()?.id !== source?.scriptId || core.signature(api.current()) !== source.signature)) throw Error('The script changed. Reopen Text Work to review the new passage before saving.');
      const entry = core.noteEntry(selected, focus, $('Choice').value, $('Reflection').value), key = sourceKey(selected) + entry;
      if (saved.has(key)) { status('This discovery is already saved.'); return; }
      if (selected.scriptId) { if (!api.saveTools(core.withNotebookEntry(api.current().actorTools, selected.character, entry))) throw Error('The discovery could not be saved. Your notes are still here; please try again.'); }
      else { const entries = standaloneNotes(); entries.push({ text: entry, date: new Date().toISOString() }); localStorage.setItem(notesKey, JSON.stringify(entries)); renderSaved(); }
      saved.add(key); status(selected.scriptId ? 'Discovery kept in ' + selected.character + '’s notebook.' : 'Standalone discovery saved below.');
    } catch (error) { status(error.message || 'The discovery could not be saved. Your notes are still here.'); }
  }
  function open() { refreshScript(); nav.open(); page.querySelector('h2').focus({ preventScroll: true }); }
  tile.onclick = open; window.rsOpenTextWork = open;
  $('Back').onclick = () => { cancel(); nav.back(); }; $('Home').onclick = () => { cancel(); nav.home(); };
  $('Mode').onchange = refreshPassage; $('Role').onchange = fillStarts; $('Start').onchange = refreshPassage; $('Count').onchange = refreshPassage;
  $('FreePassage').onchange = refreshPassage; $('FreeRole').onchange = refreshPassage;
  $('FreePassage').addEventListener('input', () => { if (controller) cancel('Passage changed. Tap the AI button when you are ready.'); $('Results').hidden = true; });
  $('AI').onclick = explore; $('Cancel').onclick = () => cancel('Request cancelled. Your notes are still here.'); $('Save').onclick = saveDiscovery;
  document.addEventListener('rs-page-shown', event => { if (event.detail !== 'textWork' && controller) cancel('Request cancelled while you were away. Your notes are still here.'); });
  for (const name of ['rs-script-changing', 'rs-cards-edited', 'rs-script-deleted']) document.addEventListener(name, () => { stashDraft(); cancel(); if (!page.hidden) status('The script changed. Reopen Text Work to choose the latest passage.'); });
  window.addEventListener('pagehide', () => cancel());
  document.addEventListener('visibilitychange', () => { if (document.hidden && controller) cancel('Request cancelled while the app was in the background. Your notes are still here.'); });
  selectMethod(focus); refreshScript();
}
if (document.readyState === 'complete') init(); else document.addEventListener('DOMContentLoaded', init, { once: true });
