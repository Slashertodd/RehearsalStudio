/* Five-minute, device-guided sessions based on Laban's Eight Effort Actions. */
(() => {
  'use strict';
  function init() {
    const core = window.rsPhysicalCharacterCore, nav = window.rsPhysicalNavigation, api = window.rsScriptTools;
    if (!core || !nav || !api || document.getElementById('rsPhysical')) return;
    const $ = id => document.getElementById(id);
    const storageKey = 'rs-physical-character-v1', notesKey = 'rs-physical-character-notes-v1';
    let prefs = { first: 'glide', second: 'press', spoken: true, voice: '', mode: 'script' };
    try { const saved = JSON.parse(localStorage.getItem(storageKey) || '{}'); if (saved && typeof saved === 'object') prefs = { ...prefs, ...saved }; } catch {}
    const page = document.createElement('section'); page.id = 'rsPhysical'; page.className = 'll-v12-panel'; page.hidden = true;
    page.innerHTML = `
      <div class="ll-v12-panel-head"><button type="button" id="rsPhysicalBack" class="ll-v12-back">Back</button><h2 tabindex="-1">Physical Character Lab</h2><button type="button" id="rsPhysicalHome" class="ll-v12-home">Home</button></div>
      <div class="rs-physical-credit"><strong>Based on Rudolf Laban’s Eight Effort Actions</strong><p class="rs-physical-small">Explore how weight, space and time shape your character’s movement and delivery. These five-minute guided sessions are Rehearsal Studio’s own adaptation of Laban’s work.</p></div>
      <div id="rsPhysicalSetup">
        <label>Practise with<select id="rsPhysicalMode"><option value="script">My active script</option><option value="free">A standalone character</option></select></label>
        <p id="rsPhysicalScriptInfo" class="rs-physical-small"></p>
        <div id="rsPhysicalScriptFields"><div class="rs-physical-fields"><label>Your character<select id="rsPhysicalRole"></select></label><label>Practice passage<select id="rsPhysicalPassage"></select></label></div><blockquote id="rsPhysicalPreview"></blockquote><p id="rsPhysicalPreviewSource" class="rs-physical-small"></p></div>
        <div id="rsPhysicalFreeFields" hidden><label>Character or role (optional)<input id="rsPhysicalFreeRole" maxlength="120" placeholder="For example, a host greeting a late guest"></label><label>Practice words<textarea id="rsPhysicalFreeLine" rows="2" maxlength="1500">I thought you might come back.</textarea></label></div>
        <div class="rs-physical-pairs"><div class="rs-physical-pair"><label>First Laban effort<select id="rsPhysicalFirst"></select></label><p id="rsPhysicalFirstQuality"></p></div><div class="rs-physical-pair"><label>Second Laban effort<select id="rsPhysicalSecond"></select></label><p id="rsPhysicalSecondQuality"></p></div></div>
        <p class="rs-physical-small">Find your starting point · explore each quality · compare · make it subtle. The timer includes instructions and practice time.</p>
        <button type="button" id="rsPhysicalStart" class="primary">Start five-minute session</button>
      </div>
      <div id="rsPhysicalSession" hidden>
        <div class="rs-physical-timing"><div><span>Session remaining</span><p id="rsPhysicalTime" aria-live="off">5:00</p></div><span id="rsPhysicalStageCount"></span></div>
        <progress id="rsPhysicalProgress" max="300" value="0" aria-label="Physical character session progress"></progress>
        <div class="rs-physical-exercise"><h3 id="rsPhysicalStageTitle"></h3><p id="rsPhysicalCue" tabindex="-1" aria-live="polite" aria-atomic="true"></p><blockquote id="rsPhysicalPractice"></blockquote><p id="rsPhysicalSource" class="rs-physical-small"></p></div>
        <div class="rs-physical-controls"><button type="button" id="rsPhysicalPause" class="primary">Pause</button><button type="button" id="rsPhysicalReset">Stop / Reset</button><button type="button" id="rsPhysicalRepeat">Repeat instructions</button><button type="button" id="rsPhysicalSkip">Skip stage</button></div>
      </div>
      <div id="rsPhysicalComplete" hidden>
        <h3 tabindex="-1">What did you discover?</h3><p id="rsPhysicalFinish"></p>
        <label>Quality to explore again<select id="rsPhysicalKeep"></select></label>
        <label>Your discovery<textarea id="rsPhysicalNote" rows="4" maxlength="2000" placeholder="What changed in your movement, voice or relationship with the other person?"></textarea></label>
        <p id="rsPhysicalSaveDestination" class="rs-physical-small"></p>
        <button type="button" id="rsPhysicalSave" class="primary">Save discovery</button>
        <div class="rs-physical-actions"><button type="button" id="rsPhysicalAgain">Another session</button><button type="button" id="rsPhysicalTechniques">Techniques</button></div>
      </div>
      <div id="rsPhysicalVoiceControls" class="rs-physical-voice"><button type="button" id="rsPhysicalSpoken" aria-pressed="true">Spoken guide: On</button><label id="rsPhysicalVoiceField">Guide voice<select id="rsPhysicalVoice"></select></label></div>
      <p id="rsPhysicalStatus" role="status" aria-live="polite"></p>
      <details class="rs-physical-reference"><summary>About Laban’s Eight Efforts</summary><p>Rudolf Laban’s Eight Effort Actions combine three movement factors: weight (light or strong), space (direct or indirect) and time (quick or sustained). Indirect is also described as flexible attention. Here, strong means a firm quality of intention; you can explore every quality through small, comfortable gestures, seated or standing.</p><div class="rs-physical-table"><table><caption>Laban’s Eight Effort Actions</caption><thead><tr><th scope="col">Effort</th><th scope="col">Weight</th><th scope="col">Space</th><th scope="col">Time</th></tr></thead><tbody id="rsPhysicalEffortTable"></tbody></table></div><p>Explore the movement quality first, then let it influence your words. These are experiments in performance: keep what helps the character, and reduce any movement that feels too large.</p><p>Learn more: <a href="https://www.rcs.ac.uk/courses/movement-exploring-laban/" target="_blank" rel="noopener">Royal Conservatoire of Scotland: Exploring Laban</a> · <a href="https://labaneffortsinaction.com/labans-efforts" target="_blank" rel="noopener">Laban’s Efforts in Action</a>.</p><p>The exercise wording and sequence were written for Rehearsal Studio, based on Laban’s work. Spoken guidance uses your device’s available voices. Leaving this screen or putting the app in the background pauses the timer and guide.</p></details>
      <details id="rsPhysicalSavedPanel" class="rs-physical-reference" hidden><summary>Saved standalone discoveries</summary><div id="rsPhysicalSavedNotes"></div></details>`;
    nav.register(page);
    const tile = document.createElement('button'); tile.type = 'button'; tile.id = 'rsPhysicalTechniqueTile'; tile.className = 'll-v12-tile rs-technique-tile';
    tile.innerHTML = '<span class="ll-v12-icon" aria-hidden="true">◈</span><strong>Physical Character Lab</strong><small>Based on Rudolf Laban’s Eight Effort Actions · 5 minutes</small>';
    tile.onclick = open; document.querySelector('#ll-v12-techniques .rs-techniques-list')?.append(tile);
    for (const id of ['rsPhysicalFirst', 'rsPhysicalSecond']) $(id).replaceChildren(...core.efforts.map(item => new Option(item.name, item.id)));
    $('rsPhysicalFirst').value = core.effort(prefs.first)?.id || 'glide';
    $('rsPhysicalSecond').value = core.effort(prefs.second)?.id || 'press';
    $('rsPhysicalFreeRole').value = typeof prefs.freeRole === 'string' ? prefs.freeRole.slice(0, 120) : '';
    if (typeof prefs.freeLine === 'string') $('rsPhysicalFreeLine').value = prefs.freeLine.slice(0, 1500);
    for (const item of core.efforts) {
      const row = document.createElement('tr');
      for (const text of [item.name, item.weight, item.space, item.time]) { const cell = document.createElement('td'); cell.textContent = text; row.append(cell); }
      $('rsPhysicalEffortTable').append(row);
    }
    let clock = null, plan = null, interval = null, lastCue = '', finished = false, savedEntry = '';
    let utterance = null, speechToken = 0, watchdog = null, speechFailed = false, claimingAudio = false;
    let wake = null, wakeToken = 0;
    const supported = !!(window.speechSynthesis && window.SpeechSynthesisUtterance);
    function status(message = '') { $('rsPhysicalStatus').textContent = message; }
    function savePrefs() {
      prefs = { first: $('rsPhysicalFirst').value, second: $('rsPhysicalSecond').value, spoken: !!prefs.spoken, voice: $('rsPhysicalVoice').value, mode: $('rsPhysicalMode').value,
        freeRole: $('rsPhysicalFreeRole').value, freeLine: $('rsPhysicalFreeLine').value };
      try { localStorage.setItem(storageKey, JSON.stringify(prefs)); } catch {}
    }
    function fillVoices() {
      const select = $('rsPhysicalVoice'), choice = select.value || prefs.voice;
      const voices = window.speechSynthesis?.getVoices() || [], english = voices.filter(voice => /^en(?:[-_]|$)/i.test(voice.lang));
      select.replaceChildren(new Option('Device default · prefer British English', ''), ...(english.length ? english : voices).map(voice => new Option(`${voice.name} · ${voice.lang}`, voice.voiceURI)));
      if ([...select.options].some(option => option.value === choice)) select.value = choice;
    }
    function voiceControls() {
      $('rsPhysicalSpoken').textContent = supported ? `Spoken guide: ${prefs.spoken ? 'On' : 'Off'}` : 'Silent mode · speech unavailable';
      $('rsPhysicalSpoken').setAttribute('aria-pressed', String(supported && prefs.spoken)); $('rsPhysicalSpoken').disabled = !supported;
      $('rsPhysicalVoiceField').hidden = !supported || !prefs.spoken;
    }
    function stopSpeech() {
      speechToken++; clearTimeout(watchdog); watchdog = null;
      if (utterance) window.speechSynthesis?.cancel(); utterance = null;
    }
    function speak(text) {
      stopSpeech();
      if (!text || !supported || !prefs.spoken || page.hidden || clock?.snapshot().status !== 'running') return;
      const token = speechToken;
      try {
        utterance = new window.SpeechSynthesisUtterance(text);
        const voices = window.speechSynthesis.getVoices();
        utterance.voice = voices.find(voice => voice.voiceURI === prefs.voice) || voices.find(voice => /^en[-_]GB$/i.test(voice.lang)) || voices.find(voice => /^en/i.test(voice.lang)) || null;
        utterance.lang = utterance.voice?.lang || 'en-GB'; utterance.rate = .95;
        utterance.onstart = () => { if (token === speechToken) clearTimeout(watchdog); };
        utterance.onend = () => { if (token === speechToken) { clearTimeout(watchdog); utterance = null; } };
        utterance.onerror = event => { if (token === speechToken && !['canceled', 'interrupted'].includes(event.error)) { clearTimeout(watchdog); utterance = null; speechFailed = true; status('The spoken guide is unavailable. Follow the written instructions or choose another voice.'); } };
        watchdog = setTimeout(() => { if (token === speechToken && utterance) { stopSpeech(); speechFailed = true; status('The voice did not start. Follow the written instructions or choose another voice.'); } }, 8000);
        window.speechSynthesis.speak(utterance);
      } catch { stopSpeech(); speechFailed = true; status('The spoken guide is unavailable. Follow the written instructions.'); }
    }
    function quietOtherPlayback() {
      claimingAudio = true;
      try {
        if (typeof stopReadAll === 'function') stopReadAll();
        if (typeof stopPartner === 'function') stopPartner();
        $('studioStop')?.click(); document.dispatchEvent(new Event('rs-stop-playback'));
      } finally { claimingAudio = false; }
    }
    function stopTimer() { clearInterval(interval); interval = null; }
    function releaseWake() { wakeToken++; const lock = wake; wake = null; lock?.release().catch(() => {}); }
    async function keepAwake() {
      if (wake || !navigator.wakeLock || document.hidden) return;
      const token = ++wakeToken;
      try {
        const lock = await navigator.wakeLock.request('screen');
        if (token !== wakeToken || page.hidden || clock?.snapshot().status !== 'running') { await lock.release(); return; }
        wake = lock; lock.addEventListener('release', () => { if (wake === lock) wake = null; });
      } catch {}
    }
    function qualityPreview() {
      $('rsPhysicalFirstQuality').textContent = core.quality(core.effort($('rsPhysicalFirst').value));
      $('rsPhysicalSecondQuality').textContent = core.quality(core.effort($('rsPhysicalSecond').value));
    }
    function passagePreview() {
      const script = api.current(), role = $('rsPhysicalRole').value;
      const selected = core.passages(script, role).find(item => item.index === Number($('rsPhysicalPassage').value));
      if (!selected) { $('rsPhysicalPreview').textContent = ''; $('rsPhysicalPreviewSource').textContent = ''; return; }
      const preview = core.buildPlan({ script, character: role, card: selected.index });
      $('rsPhysicalPreview').textContent = preview.text;
      $('rsPhysicalPreviewSource').textContent = `Card ${selected.index + 1}${preview.source.excerpt ? ' · excerpt, wording unchanged' : ' · wording unchanged'}`;
    }
    function fillPassages() {
      $('rsPhysicalPassage').replaceChildren(...core.passages(api.current(), $('rsPhysicalRole').value).map(item => new Option(`Card ${item.index + 1}: ${item.text.slice(0, 85)}`, String(item.index))));
      passagePreview();
    }
    function modeFields() {
      const useScript = $('rsPhysicalMode').value === 'script';
      $('rsPhysicalScriptFields').hidden = !useScript; $('rsPhysicalFreeFields').hidden = useScript;
      $('rsPhysicalScriptInfo').hidden = !useScript && core.characters(api.current()).length > 0;
    }
    function refreshSetup() {
      const script = api.current(), roles = core.characters(script), previous = $('rsPhysicalRole').value;
      $('rsPhysicalRole').replaceChildren(...roles.map(role => new Option(role, role)));
      $('rsPhysicalRole').value = roles.includes(previous) ? previous : roles.includes(script?.selectedRole) ? script.selectedRole : roles[0] || '';
      $('rsPhysicalMode').options[0].disabled = !roles.length;
      $('rsPhysicalMode').value = roles.length && prefs.mode !== 'free' ? 'script' : 'free';
      $('rsPhysicalScriptInfo').textContent = roles.length ? `Active script: ${script.title || 'Untitled script'}` : 'You can practise without a script. Select an imported script to use its dialogue and character notebook.';
      fillPassages(); modeFields(); qualityPreview(); renderSavedNotes();
    }
    function setup(message = '') {
      stopTimer(); stopSpeech(); releaseWake(); clock = null; plan = null; lastCue = ''; finished = false; savedEntry = '';
      page.classList.remove('rs-physical-paused');
      $('rsPhysicalSetup').hidden = false; $('rsPhysicalSession').hidden = true; $('rsPhysicalComplete').hidden = true; $('rsPhysicalVoiceControls').hidden = false;
      refreshSetup(); status(message);
    }
    function open() {
      quietOtherPlayback(); if (!clock) setup(); nav.open(); page.querySelector('h2').focus({ preventScroll: true });
    }
    function complete(state) {
      if (finished) return;
      finished = true; stopTimer(); stopSpeech(); releaseWake();
      $('rsPhysicalSession').hidden = true; $('rsPhysicalComplete').hidden = false; $('rsPhysicalVoiceControls').hidden = true;
      $('rsPhysicalFinish').textContent = `${plan.role} · ${core.effort(plan.first).name} and ${core.effort(plan.second).name}. ${state.skipped ? 'You reached the end with some stages skipped.' : 'Your five-minute exploration is finished.'}`;
      $('rsPhysicalKeep').replaceChildren(new Option('A combination / undecided', ''), ...[plan.first, plan.second].map(id => new Option(core.effort(id).name, id)));
      $('rsPhysicalNote').value = ''; savedEntry = ''; saveState();
      $('rsPhysicalSaveDestination').textContent = plan.source ? `Save to ${plan.source.character}’s notebook in “${plan.source.title}”, under Other character notes.` : 'Save as a standalone discovery on this device. You can find it below under Saved standalone discoveries.';
      $('rsPhysicalSave').textContent = plan.source ? 'Keep in character notebook' : 'Save standalone discovery';
      $('rsPhysicalComplete').querySelector('h3').focus({ preventScroll: true }); status('Session finished. Keep one discovery you would like to use again.');
    }
    function render() {
      if (!clock) return;
      const state = clock.snapshot();
      if (state.status === 'complete') { complete(state); return; }
      $('rsPhysicalTime').textContent = core.formatTime(state.remaining);
      $('rsPhysicalStageCount').textContent = `Stage ${state.index + 1} of ${plan.stages.length} · ${core.formatTime(state.stageRemaining)}`;
      $('rsPhysicalProgress').value = state.elapsed;
      $('rsPhysicalPause').textContent = state.status === 'paused' ? 'Resume' : 'Pause';
      $('rsPhysicalRepeat').disabled = state.status !== 'running'; page.classList.toggle('rs-physical-paused', state.status === 'paused');
      const key = `${state.index}:${state.cueIndex}`;
      if (key !== lastCue) {
        lastCue = key; $('rsPhysicalStageTitle').textContent = state.stage.title; $('rsPhysicalCue').textContent = state.cue.text;
        $('rsPhysicalPractice').textContent = plan.text;
        $('rsPhysicalSource').textContent = plan.source ? `${plan.source.title} · ${plan.source.character} · Card ${plan.source.card}${plan.source.excerpt ? ' · excerpt' : ''}` : plan.role;
        if (state.status === 'running') { if (!speechFailed) status(prefs.spoken && supported ? 'Follow the spoken guide or the written instructions.' : 'Silent mode. Follow the written instructions.'); speak(state.cue.text); }
      }
    }
    function pause(message = 'Paused. Tap Resume when you are ready.') {
      if (!clock || clock.snapshot().status !== 'running') return;
      clock.pause(); stopTimer(); stopSpeech(); releaseWake(); render(); status(message);
    }
    function resume() {
      if (!clock || page.hidden || document.hidden) return;
      quietOtherPlayback(); speechFailed = false; clock.start(); lastCue = ''; render(); stopTimer(); interval = setInterval(render, 200); keepAwake();
    }
    function saveState() { $('rsPhysicalSave').disabled = !$('rsPhysicalNote').value.trim() || `${$('rsPhysicalKeep').value}\n${$('rsPhysicalNote').value.trim()}` === savedEntry; }
    function readSavedNotes() {
      try { const saved = JSON.parse(localStorage.getItem(notesKey) || '[]'); return Array.isArray(saved) ? saved.filter(item => item && typeof item.entry === 'string' && typeof item.role === 'string').slice(-20) : []; } catch { return []; }
    }
    function renderSavedNotes() {
      const notes = readSavedNotes(); $('rsPhysicalSavedPanel').hidden = !notes.length; $('rsPhysicalSavedNotes').replaceChildren();
      [...notes].reverse().forEach((note, reversedIndex) => {
        const article = document.createElement('article'), title = document.createElement('strong'), text = document.createElement('p');
        title.textContent = note.role; text.textContent = note.entry;
        const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = 'Delete discovery';
        remove.onclick = () => {
          if (!window.confirm('Delete this standalone discovery?')) return;
          try {
            const latest = readSavedNotes(), index = notes.length - 1 - reversedIndex;
            if (latest[index]?.entry !== note.entry || latest[index]?.role !== note.role) { renderSavedNotes(); status('Your saved discoveries changed. Please select the discovery again.'); return; }
            latest.splice(index, 1); localStorage.setItem(notesKey, JSON.stringify(latest)); renderSavedNotes(); status('Standalone discovery deleted.');
          } catch { status('The discovery could not be deleted. Please try again.'); }
        };
        article.append(title, text, remove); $('rsPhysicalSavedNotes').append(article);
      });
    }
    $('rsPhysicalStart').onclick = () => {
      try {
        const useScript = $('rsPhysicalMode').value === 'script';
        const next = core.buildPlan({ first: $('rsPhysicalFirst').value, second: $('rsPhysicalSecond').value, script: useScript ? api.current() : null, character: $('rsPhysicalRole').value, card: $('rsPhysicalPassage').value, role: $('rsPhysicalFreeRole').value, line: $('rsPhysicalFreeLine').value });
        quietOtherPlayback(); savePrefs(); plan = next; clock = new core.Clock(plan); lastCue = ''; finished = false; speechFailed = false; clock.start();
        $('rsPhysicalSetup').hidden = true; $('rsPhysicalSession').hidden = false; $('rsPhysicalComplete').hidden = true; render(); stopTimer(); interval = setInterval(render, 200); keepAwake();
        $('rsPhysicalPause').focus({ preventScroll: true }); window.scrollTo?.({ top: 0, behavior: 'instant' });
      } catch (error) { status(error.message); }
    };
    $('rsPhysicalPause').onclick = () => clock?.snapshot().status === 'paused' ? resume() : pause();
    $('rsPhysicalReset').onclick = () => { setup('Session reset. You can start a fresh five-minute exploration.'); $('rsPhysicalStart').focus({ preventScroll: true }); };
    $('rsPhysicalSkip').onclick = () => { if (!clock) return; stopSpeech(); clock.skip(); lastCue = ''; render(); };
    $('rsPhysicalRepeat').onclick = () => { if (clock?.snapshot().status !== 'running') return; if (supported && prefs.spoken) speak(clock.snapshot().cue.text); else $('rsPhysicalCue').focus({ preventScroll: true }); };
    $('rsPhysicalSpoken').onclick = () => { prefs.spoken = !prefs.spoken; speechFailed = false; stopSpeech(); savePrefs(); voiceControls(); status(prefs.spoken ? 'Spoken guide on.' : 'Silent mode. Follow the written instructions.'); if (prefs.spoken) speak(clock?.snapshot().cue.text); };
    $('rsPhysicalVoice').onchange = () => { stopSpeech(); savePrefs(); speechFailed = false; speak(clock?.snapshot().cue.text); };
    $('rsPhysicalMode').onchange = () => { modeFields(); savePrefs(); };
    $('rsPhysicalFreeRole').oninput = savePrefs; $('rsPhysicalFreeLine').oninput = savePrefs;
    $('rsPhysicalRole').onchange = fillPassages; $('rsPhysicalPassage').onchange = passagePreview;
    for (const id of ['rsPhysicalFirst', 'rsPhysicalSecond']) $(id).onchange = () => { qualityPreview(); savePrefs(); status($('rsPhysicalFirst').value === $('rsPhysicalSecond').value ? 'Choose two different Laban efforts to compare.' : ''); };
    $('rsPhysicalNote').oninput = saveState; $('rsPhysicalKeep').onchange = saveState;
    $('rsPhysicalSave').onclick = () => {
      if (!plan || $('rsPhysicalSave').disabled) return;
      try {
        const entry = core.notebookEntry(plan, $('rsPhysicalNote').value, $('rsPhysicalKeep').value);
        if (plan.source) {
          const script = api.current();
          if (script?.id !== plan.source.scriptId) throw new Error('Your active script has changed. Your discovery is still here. Select the original script before saving it to its character notebook.');
          if (!core.characters(script).includes(plan.source.character)) throw new Error('This character is no longer in the script. Your discovery is still here to copy.');
          if (!api.saveTools(core.appendNotebook(script.actorTools, plan.source.character, entry))) throw new Error('Your discovery could not be saved. Keep this page open and try again.');
          status(`Saved to ${plan.source.character}’s notebook under Other character notes.`);
        } else {
          const notes = readSavedNotes();
          if (notes.length >= 20) throw new Error('You have 20 saved standalone discoveries. Copy a note you want to keep, then remove it below to make room.');
          notes.push({ role: plan.role, entry }); localStorage.setItem(notesKey, JSON.stringify(notes)); renderSavedNotes(); status('Standalone discovery saved on this device.');
        }
        savedEntry = `${$('rsPhysicalKeep').value}\n${$('rsPhysicalNote').value.trim()}`; saveState();
      } catch (error) { status(error.message || 'Your discovery could not be saved. Keep this page open and try again.'); }
    };
    $('rsPhysicalAgain').onclick = () => { setup(); $('rsPhysicalStart').focus(); };
    $('rsPhysicalTechniques').onclick = () => nav.techniques();
    $('rsPhysicalBack').onclick = () => { pause(); nav.back(); }; $('rsPhysicalHome').onclick = () => { pause(); nav.home(); };
    document.addEventListener('rs-page-shown', event => { if (event.detail !== 'physical') pause('Paused while you were away. Tap Resume when you return.'); });
    document.addEventListener('rs-stop-playback', () => { if (!claimingAudio) pause('Paused while another feature uses audio. Tap Resume to continue.'); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause('Paused while the app was in the background. Tap Resume to continue.'); });
    window.addEventListener('pagehide', () => pause());
    for (const event of ['rs-script-changing', 'rs-cards-edited', 'rs-script-deleted']) document.addEventListener(event, () => pause('Paused because the script changed. Your current passage stays as it was when the session started.'));
    window.speechSynthesis?.addEventListener?.('voiceschanged', fillVoices);
    fillVoices(); voiceControls(); setup(); window.rsOpenPhysicalCharacter = open;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
