import * as core from './hagen-core.mjs';

function init() {
  const api = window.rsScriptTools, nav = window.rsWorkspaceNavigation, timer = window.rsVocalWarmupCore;
  if (!api || !nav || !timer || document.getElementById('rsHagen')) return;
  const $ = id => document.getElementById('rsHagen' + id);
  const page = document.createElement('section'); page.id = 'rsHagen'; page.className = 'll-v12-panel'; page.hidden = true;
  page.innerHTML = `
    <div class="ll-v12-panel-head"><button type="button" id="rsHagenBack" class="ll-v12-back">Back</button><h2 tabindex="-1">Uta Hagen</h2><button type="button" id="rsHagenHome" class="ll-v12-home">Home</button></div>
    <div class="rs-hagen-box rs-hagen-credit"><strong>Truthful acting through everyday behaviour</strong><p>Give yourself a specific need, a real task and a clear situation. Explore what you do to get what you want, and let discoveries happen in the moment.</p><p class="rs-hagen-small">Try a short practical exercise, build your character workbook, then bring your choices to the script.</p></div>
    <details class="rs-hagen-reference"><summary>About Uta Hagen’s approach</summary><p>Uta Hagen’s teaching connects truthful acting with specific circumstances, purposeful actions and close observation of everyday behaviour. Her Six Steps explore identity, circumstances, relationships, objectives, obstacles and actions.</p><p>For example, packing a bag becomes specific when you know where you are going, what you need to take and what might stop you leaving. Attend to those needs and objects as you work.</p><p>These guided prompts and timings are Rehearsal Studio’s own adaptations, informed by Hagen’s approach. They support practice alongside teaching and her books, <em>Respect for Acting</em> and <em>A Challenge for the Actor</em>.</p><p>Further reading: <a href="https://www.hbstudio.org/hagen-institute/the-uta-approach/" target="_blank" rel="noopener">HB Studio: The Uta Approach</a>, <a href="https://www.hbstudio.org/hagen-institute/hagen-summer-intensive/" target="_blank" rel="noopener">Hagen’s Six Steps at HB Studio</a> and <a href="https://artsunit.nsw.edu.au/art-bites/uta-hagens-object-exercises" target="_blank" rel="noopener">The Arts Unit: object exercises</a>.</p></details>
    <div class="rs-hagen-box rs-hagen-stack">
      <label>Practise with<select id="rsHagenSource"><option value="script">My active script</option><option value="free">Standalone practice</option></select></label>
      <p id="rsHagenScriptInfo" class="rs-hagen-small"></p>
      <div id="rsHagenScriptFields" class="rs-hagen-fields"><label>Your character<select id="rsHagenRole"></select></label><label>Starting card<select id="rsHagenStartCard"></select></label><label>Passage length<select id="rsHagenCount"><option value="1">One card</option><option value="3" selected>Up to three cards</option><option value="6">Up to six cards</option></select></label></div>
      <div id="rsHagenFreeFields" class="rs-hagen-stack" hidden><label>Character or practice name<input id="rsHagenFreeRole" value="Myself" maxlength="150"></label><label>Optional passage<textarea id="rsHagenFreePassage" rows="3" maxlength="12000" placeholder="Paste a short passage if you want AI scene ideas. The workbook and practical exercises work without one."></textarea></label></div>
    </div>
    <div class="rs-hagen-tabs" role="group" aria-label="Uta Hagen activities"><button type="button" id="rsHagenPracticeTab" aria-pressed="true">Practical exercises</button><button type="button" id="rsHagenWorkbookTab" aria-pressed="false">Character workbook</button><button type="button" id="rsHagenCoachTab" aria-pressed="false">AI scene coach</button></div>
    <section id="rsHagenPractice" aria-labelledby="rsHagenPracticeTitle"><h3 id="rsHagenPracticeTitle">Observe, recreate, discover</h3><div id="rsHagenExerciseButtons" role="group" aria-label="Choose a practical exercise"></div>
      <div class="rs-hagen-guide"><h3 id="rsHagenGuideTitle"></h3><p id="rsHagenGuideIdea"></p><ol id="rsHagenGuideSteps"></ol><p class="rs-hagen-small">Use a familiar space and ordinary objects. These exercises work seated or standing, with movements comfortable for you.</p></div>
      <label><span id="rsHagenChoiceLabel"></span><textarea id="rsHagenChoice" rows="3" maxlength="2000" placeholder="My task, my need and the circumstances I will try…"></textarea></label>
      <button type="button" id="rsHagenStart" class="primary">Start timed practice</button>
      <div id="rsHagenSession" class="rs-hagen-box" hidden><h3 id="rsHagenStage" tabindex="-1"></h3><p id="rsHagenStageCue"></p><div id="rsHagenTime" role="timer" aria-label="Practice time remaining">2:00</div><progress id="rsHagenProgress" value="0" max="120" aria-label="Practice progress"></progress><div class="rs-hagen-actions"><button type="button" id="rsHagenPause">Pause</button><button type="button" id="rsHagenNextStage">Next stage</button><button type="button" id="rsHagenFinish">Finish practice</button><button type="button" id="rsHagenReset">Stop / Reset</button></div><p id="rsHagenTimerStatus" role="status" aria-live="polite"></p></div>
      <label>What did you discover?<textarea id="rsHagenReflection" rows="3" maxlength="2000" placeholder="Where did your attention go? What felt specific? What will you keep?"></textarea></label>
    </section>
    <section id="rsHagenWorkbook" aria-labelledby="rsHagenWorkbookTitle" hidden><h3 id="rsHagenWorkbookTitle">Build your character and scene</h3><p>Keep script evidence and your acting choices clearly labelled. Leave an unanswered question open until you have something useful to test.</p><button type="button" id="rsHagenFourWs">Use my saved Four Ws answers</button><p class="rs-hagen-small">Brings relevant answers into empty workbook fields. Review how the notes apply to this passage.</p><div id="rsHagenAnswers" class="rs-hagen-stack"></div></section>
    <section id="rsHagenCoach" aria-labelledby="rsHagenCoachTitle" hidden><h3 id="rsHagenCoachTitle">Explore your scene with AI</h3><details class="rs-hagen-reference" open><summary>Your selected passage</summary><div id="rsHagenPreview"></div></details>
      <p class="rs-hagen-small">Generate scene ideas sends the displayed passage, selected character and current workbook notes to OpenAI. Review each idea as a possible interpretation. Your dialogue stays unchanged.</p><div class="rs-hagen-actions"><button type="button" id="rsHagenAI" class="primary">Generate scene ideas with AI</button><button type="button" id="rsHagenCancel" hidden>Cancel request</button></div>
      <div id="rsHagenAIResults" class="rs-hagen-box" hidden><h3 tabindex="-1">Possibilities to try</h3><p class="rs-hagen-small">The quotations below come from your passage. Objectives, obstacles and other suggestions are acting choices for you to test.</p><div id="rsHagenAIEvidence"></div><div id="rsHagenAISuggestions"></div><div id="rsHagenQuestionsPanel"><h4>Questions to explore</h4><ul id="rsHagenAIQuestions"></ul></div></div>
    </section>
    <div class="rs-hagen-reference rs-hagen-stack"><p id="rsHagenDestination" class="rs-hagen-small"></p><div class="rs-hagen-actions"><button type="button" id="rsHagenSave" class="primary">Save workbook & practice notes</button><button type="button" id="rsHagenKeep">Keep choices in character notebook</button><button type="button" id="rsHagenExport">Export as text</button></div><button type="button" id="rsHagenRehearse" class="primary">Save & rehearse this passage</button></div>
    <details id="rsHagenSavedPanel" class="rs-hagen-reference" hidden><summary>Saved standalone discoveries</summary><div id="rsHagenSavedNotes"></div></details><p id="rsHagenStatus" role="status" aria-live="polite"></p>`;
  nav.register('hagen', page);
  nav.setHelp('hagen', { title: 'Uta Hagen — Help', sections: [
    ['Practical exercises', 'Observe and recreate an everyday activity, explore the moment before an entrance, or recreate a search while preserving discovery. These are Rehearsal Studio’s adaptations informed by Uta Hagen’s approach. Source links are under About Uta Hagen’s approach.'],
    ['Timer', 'Read the instructions and make your preparations first. Start timed practice when ready. Pause and Resume retain your remaining time; Next stage moves to the next attempt. Finish ends early, while Stop / Reset returns the timer to the beginning. Leaving this page or putting the app in the background pauses the timer.'],
    ['Workbook and notes', 'Keep separate workbook answers and practice notes for each script and character. Use saved Four Ws answers imports into empty fields. Save workbook & practice notes keeps your edits on this device with the script. Keep choices in character notebook also adds a readable copy under Other character notes. Standalone practice works without a script.'],
    ['Optional AI coach', 'Generate scene ideas sends only your selected passage, character and current notes to OpenAI. Exact quotations are checked against your passage. All suggested interpretations remain choices; use Add to workbook or Add to practice notes to keep an idea. Cancel or leave the page to stop a pending request.'],
    ['Rehearse', 'Save & rehearse this passage opens the selected cards with the selected character. Uta Hagen rehearsal choices is a collapsible reminder on the cards. Return to Uta Hagen brings you back to your workbook and exercise.']
  ] });
  const tile = document.createElement('button'); tile.type = 'button'; tile.id = 'rsHagenTechniqueTile'; tile.className = 'll-v12-tile rs-technique-tile';
  tile.innerHTML = '<span class="ll-v12-icon" aria-hidden="true">◉</span><strong>Uta Hagen</strong><small>Truthful acting · everyday actions, character workbook and scene coach</small>';
  document.querySelector('#ll-v12-techniques .rs-techniques-list')?.append(tile);
  for (const field of core.fields) {
    const box = document.createElement('div'); box.className = 'rs-hagen-box';
    const label = document.createElement('label'), strong = document.createElement('strong'), help = document.createElement('p'), input = document.createElement('textarea');
    strong.textContent = field.label; help.textContent = field.help; help.className = 'rs-hagen-small';
    input.id = 'rsHagenAnswer-' + field.id; input.rows = 3; input.maxLength = 3000; input.placeholder = 'Script evidence: …\nMy acting choice: …';
    label.append(strong, input); box.append(label, help); $('Answers').append(box);
  }
  let source = null, sourceKey = '', stale = false, working = core.workbook(), tab = 'practice';
  let plan = null, clock = null, interval = null, requestId = 0, controller = null, aiResult = null, reminderSource = null;
  const drafts = new Map(), storageKey = 'rs-hagen-standalone-v1';
  const status = (text = '') => $('Status').textContent = text;
  function readForm() { return core.workbook({ ...working, answers: Object.fromEntries(core.fields.map(({ id }) => [id, $('Answer-' + id).value])), choice: $('Choice').value, reflection: $('Reflection').value }); }
  function stash() { if (sourceKey) drafts.set(sourceKey, readForm()); }
  function writeForm(value) {
    working = core.workbook(value); for (const { id } of core.fields) $('Answer-' + id).value = working.answers[id];
    $('Choice').value = working.choice; $('Reflection').value = working.reflection; renderExercise();
  }
  function standalone() {
    const value = JSON.parse(localStorage.getItem(storageKey) || '{}');
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Saved standalone work could not be read.');
    return value;
  }
  function readSource(requirePassage = false) {
    if ($('Source').value === 'script') return core.passage({ script: api.current(), character: $('Role').value, start: Number($('StartCard').value), count: Number($('Count').value) });
    const name = $('FreeRole').value.trim() || 'Myself', text = $('FreePassage').value;
    if (text.trim() || requirePassage) return core.passage({ character: name, text });
    return { scriptId: null, title: 'Standalone practice', character: name, cards: [] };
  }
  function sameSource(left, right) { return JSON.stringify([left?.scriptId, left?.character, left?.signature, left?.cards]) === JSON.stringify([right?.scriptId, right?.character, right?.signature, right?.cards]); }
  function ensureCurrent() {
    if (stale || !source || !sameSource(source, readSource()) || (source.scriptId && core.signature(api.current()) !== source.signature)) throw Error('Your script or passage changed. Reopen Uta Hagen to review it before saving or rehearsing.');
  }
  function renderExercise() {
    const item = core.exercise(working.exercise);
    $('GuideTitle').textContent = item.name; $('GuideIdea').textContent = item.idea; $('ChoiceLabel').textContent = item.prompt;
    $('GuideSteps').replaceChildren(...item.steps.map(text => { const li = document.createElement('li'); li.textContent = text; return li; }));
    for (const button of $('ExerciseButtons').children) button.setAttribute('aria-pressed', String(button.dataset.exercise === item.id));
  }
  function busy(value) { $('AI').disabled = value || stale || !source?.cards.length; $('AI').textContent = value ? 'Preparing scene ideas…' : 'Generate scene ideas with AI'; $('Cancel').hidden = !value; $('AIResults').setAttribute('aria-busy', String(value)); }
  function cancel(message) { requestId++; controller?.abort(); controller = null; busy(false); if (message) status(message); }
  function stopInterval() { clearInterval(interval); interval = null; }
  function resetTimer() { stopInterval(); clock = null; plan = null; $('Session').hidden = true; $('Start').hidden = false; $('TimerStatus').textContent = ''; }
  function refreshContext() {
    stash(); cancel(); resetTimer(); $('AIResults').hidden = true; aiResult = null; stale = false;
    const scriptMode = $('Source').value === 'script'; $('ScriptFields').hidden = !scriptMode; $('FreeFields').hidden = scriptMode; $('ScriptInfo').hidden = !scriptMode; $('FourWs').disabled = !scriptMode;
    source = null; sourceKey = ''; $('Preview').replaceChildren();
    try {
      source = readSource(); sourceKey = JSON.stringify([source.scriptId || 'standalone', source.character]);
      const value = drafts.get(sourceKey) || core.readWorkbook(source.scriptId ? api.current()?.actorTools : standalone(), source.character); writeForm(value);
      for (const card of source.cards) { const label = document.createElement('p'), quote = document.createElement('blockquote'); label.className = 'rs-hagen-small'; label.textContent = 'Card ' + card.card + ' · ' + card.character; quote.textContent = card.line; $('Preview').append(label, quote); }
      if (!source.cards.length) $('Preview').textContent = 'Add an optional passage above to use the AI scene coach. The workbook and exercises are ready to use.';
      $('Destination').textContent = source.scriptId ? 'Save this workbook and practice notes with ' + source.character + ' in “' + source.title + '” on this device. Keep choices in character notebook adds a readable copy under Other character notes.' : 'Save this standalone workbook and practice notes for ' + source.character + ' on this device.';
      $('Keep').textContent = source.scriptId ? 'Keep choices in character notebook' : 'Save standalone discovery';
      $('Save').disabled = false; $('Keep').disabled = false; $('Rehearse').hidden = !source.scriptId; $('Rehearse').disabled = false; status();
    } catch (error) { writeForm({}); $('Save').disabled = true; $('Keep').disabled = true; $('Rehearse').hidden = true; status(error.message); }
    busy(false); renderSaved();
  }
  function fillStarts() {
    const script = api.current(), previous = $('StartCard').value;
    $('StartCard').replaceChildren(...(script?.cards || []).flatMap((card, index) => core.speaker(card) === $('Role').value && typeof card.line === 'string' && card.line.trim() ? [new Option('Card ' + (index + 1) + ': ' + card.line.slice(0, 65), String(index))] : []));
    if ([...$('StartCard').options].some(option => option.value === previous)) $('StartCard').value = previous;
    refreshContext();
  }
  function refreshScript() {
    stash(); const script = api.current(), names = core.roles(script), previous = $('Role').value;
    $('Role').replaceChildren(...names.map(name => new Option(name, name)));
    $('Role').value = names.includes(previous) ? previous : names.includes(script?.selectedRole) ? script.selectedRole : names[0] || '';
    $('Source').options[0].disabled = !names.length; if (!names.length) $('Source').value = 'free';
    $('ScriptInfo').textContent = names.length ? 'Active script: ' + (script.title || 'Untitled script') + '. Passage lengths include replies for context.' : 'No script is needed for the practical exercises or character workbook.';
    fillStarts();
  }
  function selectTab(key) {
    tab = key; for (const name of ['practice', 'workbook', 'coach']) { const title = name[0].toUpperCase() + name.slice(1); $(title).hidden = name !== key; $(title + 'Tab').setAttribute('aria-pressed', String(name === key)); }
    if (key !== 'practice') pause('Practice paused while you explore another activity.');
  }
  function selectExercise(id) {
    const current = readForm(); resetTimer(); cancel();
    writeForm({ ...current, exercise: id, ...current.practices[id] }); stash(); status();
  }
  for (const item of core.exercises) { const button = document.createElement('button'); button.type = 'button'; button.dataset.exercise = item.id; button.textContent = item.name; button.onclick = () => selectExercise(item.id); $('ExerciseButtons').append(button); }
  function renderTimer() {
    if (!clock) return; const state = clock.snapshot();
    $('Time').textContent = timer.formatTime(state.remaining); $('Progress').value = state.elapsed; $('Stage').textContent = state.stage.name; $('StageCue').textContent = state.cue.text;
    $('Pause').textContent = state.status === 'paused' ? 'Resume' : 'Pause'; $('Pause').disabled = state.status === 'complete'; $('NextStage').hidden = plan.stages.length < 2; $('NextStage').disabled = state.status === 'complete'; $('Finish').disabled = state.status === 'complete';
    if (state.status === 'complete') { stopInterval(); $('TimerStatus').textContent = 'Practice complete. Write what you discovered below, or use Stop / Reset to try again.'; }
  }
  function pause(message = '') {
    if (!clock || clock.snapshot().status !== 'running') return; clock.pause(); stopInterval(); renderTimer(); if (message) $('TimerStatus').textContent = message;
  }
  function start() { resetTimer(); plan = core.makePlan(working.exercise); clock = new timer.Clock(plan); clock.start(); $('Start').hidden = true; $('Session').hidden = false; $('Progress').max = plan.duration; renderTimer(); interval = setInterval(renderTimer, 250); $('Stage').focus({ preventScroll: true }); }
  $('Pause').onclick = () => { if (!clock) return; if (clock.snapshot().status === 'running') pause('Paused. Resume when ready.'); else if (clock.snapshot().status === 'paused') { clock.start(); $('TimerStatus').textContent = ''; renderTimer(); interval = setInterval(renderTimer, 250); } };
  $('NextStage').onclick = () => { clock?.skip(); renderTimer(); };
  $('Finish').onclick = () => { pause(); stopInterval(); $('TimerStatus').textContent = 'Practice finished early. Write what you discovered below.'; $('Pause').disabled = true; $('NextStage').disabled = true; $('Finish').disabled = true; $('Reflection').focus(); };
  $('Reset').onclick = resetTimer; $('Start').onclick = start;
  function renderSaved() {
    $('SavedNotes').replaceChildren(); $('SavedPanel').hidden = true;
    try { const entries = standalone().discoveries; if (Array.isArray(entries)) for (const entry of entries.slice().reverse()) { if (typeof entry?.text !== 'string') continue; const article = document.createElement('article'); article.textContent = entry.text; $('SavedNotes').append(article); } $('SavedPanel').hidden = !$('SavedNotes').children.length; } catch {}
  }
  function saveWorkbook(keep = false) {
    try {
      ensureCurrent(); const value = readForm(), entry = keep ? core.notebookEntry(source, value) : '';
      if (source.scriptId) {
        let tools = core.withWorkbook(api.current().actorTools, source.character, value);
        const existing = tools.characters && Object.hasOwn(tools.characters, source.character) ? tools.characters[source.character]?.notes : '';
        if (keep && !String(existing || '').includes(entry)) tools = core.withNotebookEntry(tools, source.character, entry);
        if (!api.saveTools(tools)) throw Error('Your work could not be saved. Your edits are still here; please try again.');
      } else {
        const next = core.withWorkbook(standalone(), source.character, value);
        next.lastCharacter = source.character;
        if (keep) { const entries = Array.isArray(next.discoveries) ? next.discoveries : []; if (!entries.some(item => item.text === entry)) entries.push({ text: entry, date: new Date().toISOString() }); next.discoveries = entries; }
        localStorage.setItem(storageKey, JSON.stringify(next)); renderSaved();
      }
      working = value; stash(); status(keep ? source.scriptId ? 'Workbook saved and choices kept in ' + source.character + '’s notebook.' : 'Workbook and standalone discovery saved.' : 'Workbook and practice notes saved on this device.'); return true;
    } catch (error) { status(error.message || 'Your work could not be saved. Your edits are still here.'); return false; }
  }
  $('Save').onclick = () => saveWorkbook(); $('Keep').onclick = () => saveWorkbook(true);
  $('FourWs').onclick = () => {
    try {
      ensureCurrent(); const characterKey = 'll-four-ws-v1-' + source.scriptId + '-' + source.character, sceneKey = 'll-four-ws-v1-' + source.scriptId + '-';
      const own = JSON.parse(localStorage.getItem(characterKey) || 'null'), scene = JSON.parse(localStorage.getItem(sceneKey) || 'null');
      const hasAnswers = value => value && ['Who', 'Where', 'When', 'What', 'Summary'].some(key => typeof value[key] === 'string' && value[key].trim());
      const fromCharacter = hasAnswers(own), result = core.importFourWs(readForm(), fromCharacter ? own : scene); writeForm(result.value); stash();
      status(result.imported.length ? 'Brought ' + (fromCharacter ? source.character + '’s' : 'the whole scene’s') + ' saved Four Ws notes into empty fields. Review them, then save your workbook.' : hasAnswers(own) || hasAnswers(scene) ? 'The matching workbook fields already contain notes. Your writing has been kept.' : 'No saved Four Ws answers were found for this character or scene. Save an analysis in Four Ws first.');
    } catch (error) { status(error.message || 'The saved Four Ws answers could not be read.'); }
  };
  $('Export').onclick = () => {
    try {
      const entry = core.notebookEntry(source || readSource(), readForm()), blob = new Blob([entry], { type: 'text/plain;charset=utf-8' }), url = URL.createObjectURL(blob), link = document.createElement('a');
      link.href = url; link.download = ((source?.title || 'standalone').replace(/[^a-z0-9_-]+/gi, '-') || 'practice') + '-uta-hagen.txt'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); status('Your Uta Hagen notes have been exported.');
    } catch (error) { status(error.message); }
  };
  function appendIdea(id, text) {
    const target = id === 'choice' ? $('Choice') : $('Answer-' + id), limit = id === 'choice' ? 2000 : 3000;
    const extra = 'Acting choice to test (AI suggestion):\n' + text, next = [target.value.trim(), extra].filter(Boolean).join('\n\n');
    if (target.value.includes(extra)) { status('That idea is already in your notes.'); return; }
    if (next.length > limit) { status('This field is full. Shorten your notes before adding this idea.'); return; }
    target.value = next; stash(); status('Idea added to your ' + (id === 'choice' ? 'practice notes' : 'workbook') + '. Edit it as you like, then save.');
  }
  function renderCoach(value) {
    aiResult = value; $('AIEvidence').replaceChildren(); $('AISuggestions').replaceChildren();
    for (const item of value.evidence) { const label = document.createElement('p'), quote = document.createElement('blockquote'); label.className = 'rs-hagen-small'; label.textContent = 'Card ' + item.card + ' · exact words from your passage'; quote.textContent = item.quote; $('AIEvidence').append(label, quote); }
    for (const [label, text, field] of [['Possible objective', value.objective, 'objective'], ['Possible obstacle', value.obstacle, 'obstacle'], ['Actions to try', value.actions.join('\n'), 'actions'], ['Possible moment before', value.momentBefore, 'circumstances'], ['Physical activity to explore', value.activity, 'choice']]) {
      const article = document.createElement('article'), heading = document.createElement('h4'), words = document.createElement('p'), use = document.createElement('button'); heading.textContent = label; words.textContent = text; use.type = 'button'; use.textContent = field === 'choice' ? 'Add to practice notes' : 'Add to workbook'; use.onclick = () => appendIdea(field, label + ': ' + text); article.append(heading, words, use); $('AISuggestions').append(article);
    }
    $('AIQuestions').replaceChildren(...value.questions.map(text => { const li = document.createElement('li'); li.textContent = text; return li; })); $('QuestionsPanel').hidden = !value.questions.length;
    $('AIResults').hidden = false; $('AIResults').querySelector('h3').focus({ preventScroll: true });
  }
  async function explore() {
    let selected; try { ensureCurrent(); selected = readSource(true); } catch (error) { status(error.message); return; }
    cancel(); const token = requestId, snapshot = JSON.stringify(readForm()); controller = new AbortController(); const active = controller, timeout = setTimeout(() => active.abort(), 30000); busy(true); status('Preparing a few choices to test…');
    try {
      const { answers, exercise, choice, reflection } = readForm();
      const endpoint = location.hostname.endsWith('.chatgpt.site') ? 'https://rehearsal-studio.netlify.app/.netlify/functions/hagen' : '/.netlify/functions/hagen';
      const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: active.signal, body: JSON.stringify({ title: selected.title, character: selected.character, cards: selected.cards, workbook: { answers, exercise, choice, reflection } }) });
      if (token !== requestId) return;
      if (!(response.headers.get('content-type') || '').includes('application/json')) throw Error('The scene coach is temporarily unavailable. Your workbook and practical exercises still work.');
      const data = await response.json(); if (!response.ok) throw Error(data.error || 'The AI scene ideas could not be prepared. Please try again.');
      const result = core.validateCoach(data, selected.cards);
      if (token !== requestId || !sameSource(selected, readSource(true)) || snapshot !== JSON.stringify(readForm()) || stale) return;
      renderCoach(result); status('Try one possibility aloud. Add useful ideas to your notes, then save the choices you want to keep.');
    } catch (error) { if (token === requestId) status(error.name === 'AbortError' ? 'The request stopped or took too long. Your notes are still here; try again when ready.' : error.message); }
    finally { clearTimeout(timeout); if (token === requestId) { controller = null; busy(false); } }
  }
  $('AI').onclick = explore; $('Cancel').onclick = () => cancel('Request cancelled. Your notes are still here.');
  const reminder = document.createElement('details'); reminder.id = 'rsHagenReminder'; reminder.hidden = true;
  const reminderTitle = document.createElement('summary'); reminderTitle.textContent = 'Uta Hagen rehearsal choices';
  const reminderText = document.createElement('p'), returnButton = document.createElement('button'), hideButton = document.createElement('button');
  returnButton.type = 'button'; returnButton.textContent = 'Return to Uta Hagen'; hideButton.type = 'button'; hideButton.textContent = 'Hide reminder'; reminder.append(reminderTitle, reminderText, returnButton, hideButton);
  document.querySelector('#rehearsalScreen .stage')?.before(reminder);
  returnButton.onclick = () => { document.getElementById('backToOptions')?.click(); setTimeout(() => { nav.open('hagen'); page.querySelector('h2').focus({ preventScroll: true }); }, 0); };
  hideButton.onclick = () => { reminder.hidden = true; reminderSource = null; };
  $('Rehearse').onclick = () => {
    if (!saveWorkbook()) return;
    try {
      ensureCurrent(); pause(); const value = readForm();
      const hasChoices = Object.values(value.answers).some(text => text.trim()) || value.choice.trim();
      reminderText.textContent = hasChoices ? core.notebookEntry(source, { ...value, reflection: '' }) : ''; reminderSource = hasChoices ? { scriptId: source.scriptId, character: source.character } : null; reminder.hidden = !hasChoices; reminder.open = false;
      if (!api.rehearse({ scriptId: source.scriptId, character: source.character, start: source.cards[0].card - 1, end: source.cards.at(-1).card - 1 })) { reminder.hidden = true; throw Error('The passage could not open. Reopen Uta Hagen and choose the passage again.'); }
    } catch (error) { status(error.message); }
  };
  function open() {
    const script = api.current();
    if (!source || stale || (source.scriptId && (source.scriptId !== script?.id || source.signature !== core.signature(script)))) refreshScript();
    else {
      const names = core.roles(script); $('Source').options[0].disabled = !names.length;
      $('ScriptInfo').textContent = names.length ? 'Active script: ' + (script.title || 'Untitled script') + '. Passage lengths include replies for context.' : 'No script is needed for the practical exercises or character workbook.';
    }
    nav.open('hagen'); selectTab(tab); page.querySelector('h2').focus({ preventScroll: true });
  }
  tile.onclick = open; window.rsOpenHagen = open;
  $('Back').onclick = () => { stash(); cancel(); pause(); nav.back(); }; $('Home').onclick = () => { stash(); cancel(); pause(); nav.home(); };
  $('Source').onchange = refreshScript; $('Role').onchange = fillStarts; $('StartCard').onchange = refreshContext; $('Count').onchange = refreshContext;
  $('FreeRole').onchange = refreshContext; $('FreePassage').onchange = refreshContext;
  $('FreeRole').oninput = refreshContext; $('FreePassage').oninput = refreshContext;
  for (const key of ['practice', 'workbook', 'coach']) $(key[0].toUpperCase() + key.slice(1) + 'Tab').onclick = () => selectTab(key);
  page.addEventListener('input', event => { if (event.target.matches('textarea,input')) { if (controller) cancel('Your notes changed. Generate scene ideas again when ready.'); if (['rsHagenFreeRole', 'rsHagenFreePassage'].includes(event.target.id)) { $('AIResults').hidden = true; aiResult = null; } } });
  document.addEventListener('rs-page-shown', event => { if (event.detail !== 'hagen') { stash(); cancel(); pause('Paused while you were away. Resume when ready.'); } });
  for (const name of ['rs-script-changing', 'rs-cards-edited', 'rs-script-deleted', 'll-purge-current-script']) document.addEventListener(name, () => {
    if (source?.scriptId) { stash(); stale = true; cancel(); pause('Your script changed. Reset and reopen Uta Hagen to use the new passage.'); $('AIResults').hidden = true; $('Save').disabled = true; $('Keep').disabled = true; $('Rehearse').disabled = true; status('The active script changed. Reopen Uta Hagen from Techniques to review the latest passage.'); }
    reminder.hidden = true; reminderSource = null;
  });
  document.getElementById('startRehearsalTop')?.addEventListener('click', () => { if (reminderSource && (api.current()?.id !== reminderSource.scriptId || document.getElementById('roleSelect')?.value !== reminderSource.character)) reminder.hidden = true; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stash(); cancel(); pause('Paused while the app was in the background. Resume when ready.'); } });
  window.addEventListener('pagehide', () => { stash(); cancel(); pause(); });
  try { const name = standalone().lastCharacter; if (typeof name === 'string' && name.length <= 150) $('FreeRole').value = name; } catch {}
  refreshScript(); selectTab('practice');
}
if (document.readyState === 'complete') init(); else document.addEventListener('DOMContentLoaded', init, { once: true });
