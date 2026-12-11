(() => {
  'use strict';
  function init() {
    const core = window.rsImprovCore, nav = window.rsImprovNavigation;
    if (!core || !nav || document.getElementById('rsImprov')) return;
    const $ = id => document.getElementById(id), storageKey = 'rs-improv-setup-v1';
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(storageKey) || '{}') || {}; } catch {}
    const page = document.createElement('section'); page.id = 'rsImprov'; page.className = 'll-v12-panel'; page.hidden = true;
    page.innerHTML = `
      <div class="ll-v12-panel-head"><button id="rsImprovBack" type="button" class="ll-v12-back">Back</button><h2 tabindex="-1">Improv Studio</h2><button id="rsImprovHome" type="button" class="ll-v12-home">Home</button></div>
      <p id="rsImprovStatus" role="status" aria-live="polite"></p><button id="rsImprovCancel" type="button" hidden>Cancel request</button>
      <div id="rsImprovSetup">
        <p class="rs-improv-intro">A situation, someone to play, and room to discover what happens. No script needed.</p>
        <fieldset class="rs-improv-settings"><legend>Your practice</legend><div class="rs-improv-grid">
          <label>Practise with<select id="rsImprovMode"><option value="solo">Solo</option><option value="partner">AI partner</option></select></label>
          <label>Tone<select id="rsImprovTone"><option value="naturalistic">Naturalistic</option><option value="comic">Comic</option><option value="dramatic">Dramatic</option></select></label>
          <label>Length<select id="rsImprovLength"><option value="60">1 minute</option><option value="180" selected>3 minutes</option><option value="300">5 minutes</option></select></label>
        </div></fieldset>
        <div class="rs-improv-choices" aria-label="Choose how to set the scene">
          <button id="rsImprovSurprise" type="button" aria-pressed="true"><strong>Surprise me</strong><small>Give me a starting situation</small></button>
          <button id="rsImprovOwn" type="button" aria-pressed="false"><strong>Set my own scene</strong><small>Start with my idea</small></button>
        </div>
        <div id="rsImprovOwnBox" class="rs-improv-box" hidden>
          <label>Your scene idea<textarea id="rsImprovBrief" rows="4" maxlength="1600" placeholder="I’m a restaurant manager. You’re my chef, and you’ve just told me you’re leaving halfway through service."></textarea></label>
          <button id="rsImprovDictate" type="button">Dictate scene idea</button>
          <p class="rs-improv-small">Give as much or as little as you like. The AI fills gaps; you can edit everything before starting.</p>
          <div class="rs-improv-grid"><label>Your role (optional)<input id="rsImprovActorHint" maxlength="160" placeholder="For example, restaurant manager"></label><label>Partner’s role (optional)<input id="rsImprovPartnerHint" maxlength="160" placeholder="For example, chef"></label></div>
          <div class="rs-improv-actions"><button id="rsImprovDevelop" type="button" class="primary">Develop my scene</button><button id="rsImprovManual" type="button">Set the details myself</button></div>
        </div>
        <div id="rsImprovEditor" class="rs-improv-box">
          <h3>Your scene card</h3><p class="rs-improv-small">Keep what interests you. Change anything before you begin.</p>
          <label>Scene title<input id="rsImprovFieldTitle" data-scene-field="title" maxlength="120"></label>
          <div class="rs-improv-grid"><label>You play<input id="rsImprovFieldActorRole" data-scene-field="actorRole" maxlength="160"></label><label>Your partner plays<input id="rsImprovFieldPartnerRole" data-scene-field="partnerRole" maxlength="160"></label></div>
          <label>Where are you?<input id="rsImprovFieldLocation" data-scene-field="location" maxlength="240"></label>
          <label>What do you want?<input id="rsImprovFieldObjective" data-scene-field="objective" maxlength="400" placeholder="Something you want from the other person"></label>
          <label>Starting situation<textarea id="rsImprovFieldSituation" data-scene-field="situation" maxlength="1600" rows="3"></textarea></label>
          <details><summary>Relationship and physical activity</summary><div class="rs-improv-grid">
            <label>Your relationship<input id="rsImprovFieldRelationship" data-scene-field="relationship" maxlength="300"></label>
            <label>Something to do physically<input id="rsImprovFieldActivity" data-scene-field="activity" maxlength="400"></label>
            <label>What your partner wants (optional)<input id="rsImprovFieldPartnerObjective" data-scene-field="partnerObjective" maxlength="400"></label>
          </div></details>
          <div class="rs-improv-actions"><button id="rsImprovStart" type="button" class="primary">Start solo practice</button><button id="rsImprovAnother" type="button">Another situation</button></div>
        </div>
        <div id="rsImprovPartnerOptions" hidden><label>Who starts?<select id="rsImprovFirst"><option value="partner">My AI partner</option><option value="actor">I do</option></select></label></div>
      </div>
      <div id="rsImprovSession" hidden>
        <div class="rs-improv-timing"><strong id="rsImprovPhase">Your scene</strong><span id="rsImprovTime" aria-label="Time remaining" aria-live="off">3:00</span></div>
        <p id="rsImprovTimeUp" hidden>Your time is up. Bring the scene to a close when you’re ready.</p>
        <div class="rs-improv-context"><p id="rsImprovYou"></p><p id="rsImprovWant"></p></div>
        <details><summary>Scene reminder</summary><div id="rsImprovReminder"></div></details>
        <div class="rs-improv-line"><p id="rsImprovPartnerLabel"></p><p id="rsImprovPartnerLine" tabindex="-1"></p></div>
        <p id="rsImprovSoloHelp">Act aloud to an imagined person. Let their reactions affect you. Tap Give me a nudge whenever you want a fresh approach.</p>
        <div id="rsImprovReplyArea" hidden><label>Your reply<textarea id="rsImprovReply" rows="3" maxlength="1600" placeholder="Speak your reply, or type it here…"></textarea></label>
          <div class="rs-improv-actions"><button id="rsImprovSpeak" type="button">Speak my reply</button><button id="rsImprovOver" type="button" class="primary">Over to you</button></div>
          <p id="rsImprovMicHelp" class="rs-improv-small">Your partner waits until you tap Over to you. You can check or edit the recognised words first.</p>
        </div>
        <p id="rsImprovNudgeText" aria-live="polite" hidden></p>
        <div class="rs-improv-controls"><button id="rsImprovPause" type="button">Pause</button><button id="rsImprovFinish" type="button">Finish</button><button id="rsImprovRestart" type="button">Restart</button><button id="rsImprovNudge" type="button">Give me a nudge</button><button id="rsImprovRepeat" type="button">Repeat spoken cue</button></div>
      </div>
      <div id="rsImprovComplete" class="rs-improv-box" hidden><h3 tabindex="-1">Scene finished</h3><p id="rsImprovReflection"></p>
        <div class="rs-improv-actions"><button id="rsImprovAgain" type="button" class="primary">Repeat scene</button><button id="rsImprovSwap" type="button">Swap roles</button><button id="rsImprovNew" type="button">New scene</button><button id="rsImprovEdit" type="button">Edit scene</button></div>
        <details id="rsImprovHistoryDetails" hidden><summary>Your dialogue from this session</summary><div id="rsImprovHistory"></div><p class="rs-improv-small">This dialogue is kept only while this session is open. Starting another session or reloading clears it.</p></details>
      </div>
      <details id="rsImprovVoiceOptions"><summary>Spoken cues and partner voice</summary><p class="rs-improv-small">Uses voices supplied by your device.</p><label class="rs-improv-check"><input id="rsImprovSpoken" type="checkbox" checked> Read partner lines and nudges aloud</label><label>Voice<select id="rsImprovVoice"></select></label></details>
      <p class="rs-improv-small">Scene setup is saved on this device. Developing a scene sends your idea to OpenAI; AI partner turns send your scene and session dialogue. Microphone recognition may use your browser’s online speech service. Rehearsal Studio does not record microphone audio.</p>`;
    nav.register(page);
    const fields = [...page.querySelectorAll('[data-scene-field]')];
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    const speechSupported = !!(window.speechSynthesis && window.SpeechSynthesisUtterance);
    let choice = saved.choice === 'own' ? 'own' : 'surprise', preparedFor = saved.preparedFor || 'surprise';
    let scene = core.normalise(saved.scene), state = 'setup', sessionScene = null, sessionTone = '', sessionMode = '', history = [];
    let clock = null, interval = null, busy = false, requestId = 0, controller = null, sessionId = 0, pendingOpening = false;
    let recognition = null, recognitionToken = 0, recognitionStopTimer = null;
    let speechToken = 0, speechWatchdog = null, utterance = null, lastSpoken = '', wake = null, wakeToken = 0;
    const nudges = ['Try a different way of getting what you want.', 'Let a silence happen before your next response.', 'Notice one detail about the other person and respond to it.', 'Ask for something you have been avoiding.', 'Keep doing your physical activity while you speak.', 'Let your next response be simpler than you planned.', 'Allow the other person’s last words to change your approach.'];
    let lastNudge = -1;
    function status(message = '', error = false) { $('rsImprovStatus').textContent = message; $('rsImprovStatus').classList.toggle('rs-improv-error', error); }
    function readScene() { return core.normalise(Object.fromEntries(fields.map(node => [node.dataset.sceneField, node.value]))); }
    function writeScene(next) { scene = core.normalise(next); fields.forEach(node => { node.value = scene[node.dataset.sceneField]; }); }
    function persist() {
      try { localStorage.setItem(storageKey, JSON.stringify({ choice, preparedFor, scene: readScene(),
        mode: $('rsImprovMode').value, tone: $('rsImprovTone').value, seconds: $('rsImprovLength').value,
        brief: $('rsImprovBrief').value, actorHint: $('rsImprovActorHint').value, partnerHint: $('rsImprovPartnerHint').value,
        first: $('rsImprovFirst').value, spoken: $('rsImprovSpoken').checked, voice: $('rsImprovVoice').value })); }
      catch { status('Your setup could not be saved on this device. You can still practise in this session.'); }
    }
    function controls() {
      const active = state === 'running', listening = !!recognition;
      $('rsImprovSetup').hidden = state !== 'setup'; $('rsImprovSession').hidden = !['running', 'paused'].includes(state); $('rsImprovComplete').hidden = state !== 'complete';
      $('rsImprovOwnBox').hidden = choice !== 'own'; $('rsImprovEditor').hidden = preparedFor !== choice;
      $('rsImprovSurprise').setAttribute('aria-pressed', String(choice === 'surprise')); $('rsImprovOwn').setAttribute('aria-pressed', String(choice === 'own'));
      $('rsImprovAnother').hidden = choice !== 'surprise'; $('rsImprovPartnerOptions').hidden = $('rsImprovMode').value !== 'partner';
      $('rsImprovStart').textContent = $('rsImprovMode').value === 'partner' ? 'Start with AI partner' : 'Start solo practice';
      for (const node of $('rsImprovSetup').querySelectorAll('input,select,textarea,button')) node.disabled = busy;
      $('rsImprovCancel').hidden = !busy;
      $('rsImprovPause').textContent = state === 'paused' ? 'Resume' : 'Pause';
      $('rsImprovPhase').textContent = state === 'paused' ? 'Paused' : busy ? 'Your partner is thinking…' : sessionMode === 'solo' ? 'Solo practice' : recognition ? 'Listening to you…' : 'Your scene';
      $('rsImprovReply').disabled = !active || busy || listening;
      $('rsImprovOver').disabled = !active || busy;
      $('rsImprovOver').textContent = pendingOpening ? 'Get opening line' : 'Over to you';
      $('rsImprovSpeak').disabled = !Speech || !active || busy || pendingOpening;
      $('rsImprovSpeak').textContent = recognition?.target === 'rsImprovReply' ? 'Stop listening' : 'Speak my reply';
      $('rsImprovDictate').disabled = !Speech || busy;
      $('rsImprovDictate').textContent = recognition?.target === 'rsImprovBrief' ? 'Stop dictating' : 'Dictate scene idea';
      $('rsImprovBrief').disabled = busy || recognition?.target === 'rsImprovBrief';
      $('rsImprovNudge').disabled = !active || busy || listening;
      $('rsImprovRepeat').disabled = !active || busy || listening || !lastSpoken || !speechSupported || !$('rsImprovSpoken').checked;
      $('rsImprovSpoken').disabled = !speechSupported; $('rsImprovVoice').disabled = !speechSupported || !$('rsImprovSpoken').checked;
    }
    function cancelRequest() { requestId++; controller?.abort(); controller = null; busy = false; controls(); }
    async function request(payload) {
      if (busy) return null;
      const id = ++requestId, abort = new AbortController(); controller = abort; busy = true; clock?.pause(); controls();
      const timeout = setTimeout(() => abort.abort(), 35000);
      // The published Sites copy uses the same server-side AI service as the browser app.
      const endpoint = location.hostname.endsWith('.chatgpt.site') ? 'https://rehearsal-studio.netlify.app/.netlify/functions/improv' : '/.netlify/functions/improv';
      try {
        const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: abort.signal, body: JSON.stringify(payload) });
        const data = await response.json().catch(() => ({}));
        if (id !== requestId) return null;
        if (!response.ok) throw new Error(data.error || (response.status === 404 ? 'The AI service is not available here yet. Your idea is still here; Solo practice and manual scene cards are available.' : 'The AI service could not reply. Please try again.'));
        return data;
      } catch (error) {
        if (id === requestId) status(error.name === 'AbortError' ? 'The request took too long. Your words are still here; please try again.' : error.message || 'Unable to connect. Your words are still here; please try again.', true);
        return null;
      } finally {
        clearTimeout(timeout);
        if (id === requestId) { busy = false; controller = null; if (state === 'running') clock?.resume(); controls(); }
      }
    }
    function stopSpeech() { speechToken++; clearTimeout(speechWatchdog); utterance = null; window.speechSynthesis?.cancel(); }
    function speak(text) {
      lastSpoken = text; stopSpeech(); controls();
      if (!text || state !== 'running' || !$('rsImprovSpoken').checked || !speechSupported) return;
      const token = speechToken;
      try {
        utterance = new window.SpeechSynthesisUtterance(text); utterance.lang = 'en-GB'; utterance.rate = 1;
        const voices = window.speechSynthesis.getVoices();
        utterance.voice = voices.find(voice => voice.voiceURI === $('rsImprovVoice').value) || voices.find(voice => /^en[-_]GB$/i.test(voice.lang)) || voices.find(voice => /^en/i.test(voice.lang)) || null;
        utterance.onstart = () => { if (token === speechToken) clearTimeout(speechWatchdog); };
        utterance.onend = () => { if (token === speechToken) utterance = null; };
        utterance.onerror = event => { if (token === speechToken && !['canceled', 'interrupted'].includes(event.error)) { clearTimeout(speechWatchdog); utterance = null; status('The voice is unavailable. Read the cue above, or try another device voice.'); } };
        speechWatchdog = setTimeout(() => { if (token === speechToken && utterance) { stopSpeech(); status('The voice did not start. The cue is shown above.'); } }, 8000);
        window.speechSynthesis.speak(utterance);
      } catch { stopSpeech(); status('Spoken audio is unavailable. The cue is shown above.'); }
    }
    function fillVoices() {
      const select = $('rsImprovVoice'), previous = select.value || saved.voice || '';
      select.replaceChildren(new Option('Automatic · prefer a British voice', ''));
      (window.speechSynthesis?.getVoices() || []).forEach(voice => select.append(new Option(`${voice.name} (${voice.lang})`, voice.voiceURI)));
      if ([...select.options].some(option => option.value === previous)) select.value = previous;
      controls();
    }
    function abortRecognition() {
      const current = recognition; recognition = null; recognitionToken++; clearTimeout(recognitionStopTimer);
      try { current?.instance.abort(); } catch {} controls();
    }
    function finishRecognition(current) {
      if (recognition !== current || current.token !== recognitionToken) return;
      clearTimeout(recognitionStopTimer); recognition = null; controls();
      if (current.target === 'rsImprovBrief') { preparedFor = ''; persist(); controls(); }
      if (current.submit && state === 'running' && !busy) sendTurn();
      else if (!current.failed) status($(current.target).value.trim() ? 'Your words are ready to check or edit.' : 'No words were captured. Try again, or type your words.');
    }
    function stopListening(submit = false) {
      const current = recognition; if (!current) { if (submit) sendTurn(); return; }
      current.submit = submit;
      try { current.instance.stop(); } catch { finishRecognition(current); return; }
      recognitionStopTimer = setTimeout(() => { if (recognition === current) { finishRecognition(current); try { current.instance.abort(); } catch {} } }, 2000);
    }
    function listen(target) {
      if (recognition) { stopListening(); return; }
      if (!Speech || busy || target === 'rsImprovReply' && state !== 'running') return;
      stopSpeech(); const instance = new Speech(), token = ++recognitionToken;
      const current = { instance, token, target, base: $(target).value.trim(), submit: false, failed: false }; recognition = current;
      instance.lang = 'en-GB'; instance.continuous = true; instance.interimResults = true; instance.maxAlternatives = 1;
      instance.onresult = event => {
        if (recognition !== current || token !== recognitionToken) return;
        const words = Array.from(event.results).map(result => result[0]?.transcript || '').join(' ').trim();
        $(target).value = [current.base, words].filter(Boolean).join(' ').slice(0, 1600);
      };
      instance.onerror = event => {
        if (recognition !== current || token !== recognitionToken) return;
        current.failed = true; current.submit = false;
        status(['not-allowed', 'service-not-allowed'].includes(event.error) ? 'Microphone access was not allowed. You can type your words, or enable the microphone in your browser.' : 'Listening stopped. Your captured words are still here; you can edit or type them.', true);
        finishRecognition(current);
      };
      instance.onend = () => finishRecognition(current);
      try { instance.start(); status('Listening… speak naturally, then tap Stop listening or Over to you.'); controls(); }
      catch { current.failed = true; finishRecognition(current); status('The microphone could not start. You can type your words instead.', true); }
    }
    function releaseWake() { wakeToken++; const current = wake; wake = null; current?.release().catch(() => {}); }
    async function keepAwake() {
      if (wake || !navigator.wakeLock || document.hidden || state !== 'running') return;
      const token = ++wakeToken;
      try { const lock = await navigator.wakeLock.request('screen'); if (token !== wakeToken || state !== 'running' || page.hidden) await lock.release(); else { wake = lock; lock.addEventListener('release', () => { if (wake === lock) wake = null; }); } } catch {}
    }
    function quietOthers() {
      if (typeof stopReadAll === 'function') stopReadAll();
      if (typeof stopPartner === 'function') stopPartner();
      document.dispatchEvent(new Event('rs-stop-playback'));
    }
    function showSetup(message = '') {
      state = 'setup'; sessionId++; cancelRequest(); abortRecognition(); stopSpeech(); releaseWake(); clearInterval(interval); interval = null; clock = null;
      controls(); status(message); window.scrollTo?.({ top: 0, behavior: 'instant' });
    }
    function choose(next, generate = false) {
      abortRecognition(); cancelRequest(); choice = next;
      if (generate) { writeScene(core.surprise($('rsImprovTone').value, readScene().title)); preparedFor = 'surprise'; }
      controls(); persist(); status(next === 'own' ? 'Describe your idea, or set the scene card details yourself.' : 'Your starting situation is ready. Edit anything you like.');
      if (next === 'own') $('rsImprovBrief').focus();
    }
    function updateReminder() {
      $('rsImprovYou').textContent = `You: ${sessionScene.actorRole}`; $('rsImprovWant').textContent = `You want: ${sessionScene.objective}`;
      const root = $('rsImprovReminder'); root.replaceChildren();
      for (const [label, key] of [['Where', 'location'], ['Relationship', 'relationship'], ['Partner', 'partnerRole'], ['Physical activity', 'activity'], ['Situation', 'situation']]) {
        if (sessionScene[key]) { const p = document.createElement('p'); p.textContent = `${label}: ${sessionScene[key]}`; root.append(p); }
      }
    }
    function renderTime() { if (!clock) return; const remaining = clock.remaining(); $('rsImprovTime').textContent = core.formatTime(remaining); $('rsImprovTimeUp').hidden = remaining > 0; }
    async function partnerTurn(text = '') {
      if (busy || state !== 'running') return;
      if (history.length >= 80) { status('This scene has reached its dialogue limit. Finish and start another scene.'); return; }
      stopSpeech(); const id = sessionId;
      const nextHistory = text ? [...history, { role: 'user', text }] : [...history];
      status('Your partner is listening to what you have established…');
      const result = await request({ action: 'turn', tone: sessionTone, scene: sessionScene, history: nextHistory });
      if (!result || id !== sessionId || state !== 'running') return;
      if (typeof result.line !== 'string' || !result.line.trim() || result.line.length > 600) { status('The partner’s reply was incomplete. Your words are still here; try again.', true); return; }
      history = [...nextHistory, { role: 'assistant', text: result.line }]; pendingOpening = false; $('rsImprovReply').value = '';
      $('rsImprovPartnerLine').textContent = result.line; controls(); status('Your turn. Reply when you are ready.'); speak(result.line);
    }
    function sendTurn() {
      if (busy || state !== 'running') return;
      if (recognition) { stopListening(true); return; }
      if (pendingOpening) { partnerTurn(); return; }
      const text = $('rsImprovReply').value.trim();
      if (!text) { status('Speak or type your reply before handing over.'); $('rsImprovReply').focus(); return; }
      partnerTurn(text);
    }
    function start() {
      const candidate = readScene(), missing = core.validate(candidate);
      if (missing.length) { status(`Add ${missing.join(', ')} to your scene card.`, true); const first = fields.find(node => !node.value.trim() && ['location', 'actorRole', 'partnerRole', 'objective', 'situation'].includes(node.dataset.sceneField)); first?.focus(); return; }
      quietOthers(); cancelRequest(); abortRecognition(); stopSpeech(); clearInterval(interval); releaseWake();
      sessionId++; scene = candidate; sessionScene = { ...scene }; sessionTone = $('rsImprovTone').value; sessionMode = $('rsImprovMode').value; history = [];
      clock = new core.Clock(Number($('rsImprovLength').value)); clock.resume(); state = 'running'; pendingOpening = sessionMode === 'partner' && $('rsImprovFirst').value === 'partner';
      $('rsImprovReply').value = ''; $('rsImprovNudgeText').hidden = true; $('rsImprovHistory').replaceChildren(); $('rsImprovHistoryDetails').hidden = true;
      $('rsImprovReplyArea').hidden = sessionMode !== 'partner'; $('rsImprovSoloHelp').hidden = sessionMode !== 'solo';
      $('rsImprovPartnerLabel').textContent = sessionMode === 'partner' ? sessionScene.partnerRole : 'Your starting situation';
      $('rsImprovPartnerLine').textContent = sessionMode === 'solo' ? sessionScene.situation : pendingOpening ? 'Your partner is getting ready…' : 'You begin. Speak or type your opening line below.';
      lastSpoken = sessionMode === 'solo' ? sessionScene.situation : '';
      updateReminder(); controls(); renderTime(); interval = setInterval(renderTime, 250); persist(); status(''); keepAwake();
      window.scrollTo?.({ top: 0, behavior: 'instant' }); $('rsImprovPartnerLine').focus({ preventScroll: true });
      if (pendingOpening) partnerTurn();
    }
    function pause(message = 'Paused. Resume when you are ready.') {
      if (state !== 'running') return;
      state = 'paused'; clock?.pause(); clearInterval(interval); interval = null; cancelRequest(); abortRecognition(); stopSpeech(); releaseWake(); controls(); renderTime(); status(message);
    }
    function resume() {
      if (state !== 'paused') return;
      quietOthers(); state = 'running'; clock?.resume(); clearInterval(interval); interval = setInterval(renderTime, 250); controls(); status('Continue when you are ready.'); keepAwake();
      if (pendingOpening) partnerTurn();
    }
    function finish() {
      if (!['running', 'paused'].includes(state)) return;
      state = 'complete'; sessionId++; clock?.pause(); cancelRequest(); abortRecognition(); stopSpeech(); releaseWake(); clearInterval(interval); interval = null;
      $('rsImprovReflection').textContent = ['When did you change your approach to the other person?', 'What did you discover that you had not planned?', 'Which moment would you like to explore differently next time?', 'How did your physical activity affect the scene?'][Math.floor(Math.random() * 4)];
      const root = $('rsImprovHistory'); root.replaceChildren(); const draft = $('rsImprovReply').value.trim();
      const transcript = [...history, ...(draft ? [{ role: 'user', text: draft, unsent: true }] : [])];
      transcript.forEach(turn => { const item = document.createElement('div'), label = document.createElement('strong'), text = document.createElement('p');
        label.textContent = (turn.role === 'user' ? sessionScene.actorRole : sessionScene.partnerRole) + (turn.unsent ? ' · not sent' : ''); text.textContent = turn.text; item.append(label, text); root.append(item); });
      $('rsImprovHistoryDetails').hidden = !transcript.length; controls(); status(''); $('rsImprovComplete').querySelector('h3').focus();
    }
    async function develop() {
      abortRecognition(); const brief = $('rsImprovBrief').value.trim();
      if (!brief) { status('Describe your scene first, or choose Set the details myself.'); $('rsImprovBrief').focus(); return; }
      status('Developing your scene while keeping your choices…');
      const result = await request({ action: 'scene', tone: $('rsImprovTone').value, brief,
        scene: { actorRole: $('rsImprovActorHint').value.trim(), partnerRole: $('rsImprovPartnerHint').value.trim() } });
      if (!result || state !== 'setup') return;
      if (!result.scene || core.validate(result.scene).length) { status('The scene card was incomplete. Your idea is still here; try again or set the details yourself.', true); return; }
      writeScene(result.scene); preparedFor = 'own'; controls(); persist(); status('Your scene card is ready. Check it, edit anything, then start.'); $('rsImprovFieldTitle').focus();
    }
    $('rsImprovSurprise').onclick = () => choose('surprise', true);
    $('rsImprovAnother').onclick = () => choose('surprise', true);
    $('rsImprovOwn').onclick = () => { if (choice !== 'own') preparedFor = ''; choose('own'); };
    $('rsImprovDevelop').onclick = develop;
    $('rsImprovManual').onclick = () => { abortRecognition(); writeScene({ title: 'My scene', situation: $('rsImprovBrief').value,
      actorRole: $('rsImprovActorHint').value, partnerRole: $('rsImprovPartnerHint').value }); preparedFor = 'own'; controls(); persist(); status('Fill in the scene card. Your idea is kept in Starting situation.'); $('rsImprovFieldActorRole').focus(); };
    $('rsImprovDictate').onclick = () => listen('rsImprovBrief');
    $('rsImprovSpeak').onclick = () => listen('rsImprovReply');
    $('rsImprovOver').onclick = sendTurn;
    $('rsImprovStart').onclick = start; $('rsImprovRestart').onclick = start; $('rsImprovAgain').onclick = start;
    $('rsImprovPause').onclick = () => state === 'paused' ? resume() : pause(); $('rsImprovFinish').onclick = finish;
    $('rsImprovCancel').onclick = () => { cancelRequest(); if (state === 'running') clock?.resume(); status('Request cancelled. Your words are still here.'); };
    $('rsImprovNudge').onclick = () => { let index = Math.floor(Math.random() * (nudges.length - 1)); if (index >= lastNudge) index++; index %= nudges.length; lastNudge = index;
      $('rsImprovNudgeText').textContent = nudges[index]; $('rsImprovNudgeText').hidden = false; speak(nudges[index]); };
    $('rsImprovRepeat').onclick = () => speak(lastSpoken);
    $('rsImprovSwap').onclick = () => { writeScene(core.swap(sessionScene)); showSetup('Roles swapped. Check what your new character wants, then start.'); preparedFor = choice; controls(); persist(); };
    $('rsImprovEdit').onclick = () => { showSetup('Edit your scene card before the next run.'); preparedFor = choice; controls(); };
    $('rsImprovNew').onclick = () => { showSetup(); if (choice === 'surprise') choose('surprise', true); else { preparedFor = ''; controls(); $('rsImprovBrief').focus(); } };
    $('rsImprovBack').onclick = () => { pause(); abortRecognition(); cancelRequest(); nav.back(); };
    $('rsImprovHome').onclick = () => { pause(); abortRecognition(); cancelRequest(); nav.home(); };
    for (const id of ['rsImprovMode', 'rsImprovLength', 'rsImprovFirst']) $(id).onchange = () => { controls(); persist(); };
    $('rsImprovTone').onchange = () => { if (choice === 'surprise') choose('surprise', true); else { controls(); persist(); } };
    for (const id of ['rsImprovBrief', 'rsImprovActorHint', 'rsImprovPartnerHint']) $(id).addEventListener('input', () => { preparedFor = ''; controls(); persist(); });
    fields.forEach(node => node.addEventListener('input', persist));
    $('rsImprovSpoken').onchange = () => { stopSpeech(); controls(); persist(); };
    $('rsImprovVoice').onchange = () => { stopSpeech(); persist(); };
    document.addEventListener('rs-page-shown', event => { if (event.detail !== 'improv') { pause('Paused while you were away. Tap Resume when you return.'); abortRecognition(); cancelRequest(); } });
    document.addEventListener('rs-stop-playback', () => { pause('Paused while another feature uses audio.'); abortRecognition(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { pause('Paused while the app was in the background. Tap Resume to continue.'); abortRecognition(); if (state === 'setup') cancelRequest(); } });
    window.addEventListener('pagehide', () => { pause(); abortRecognition(); cancelRequest(); stopSpeech(); releaseWake(); });
    page.addEventListener('keydown', event => event.stopPropagation());
    function open() { quietOthers(); nav.open(); controls(); page.querySelector('h2').focus({ preventScroll: true }); }
    for (const selector of ['#ll-v12-dashboard .ll-v12-tiles', '#ll-v12-learning .ll-rehearsal-tiles']) {
      const root = document.querySelector(selector); if (!root) continue;
      const homeTile = selector.includes('dashboard');
      const tile = document.createElement('button'); tile.type = 'button'; tile.className = homeTile ? 'll-v12-tile' : 'll-v12-tile ll-rehearsal-tile';
      tile.innerHTML = '<span class="ll-v12-icon" aria-hidden="true">🎭</span><strong>Improv Studio</strong>' + (homeTile ? '' : '<small>Surprise scenes or your own ideas</small>'); tile.onclick = open; root.append(tile);
    }
    $('rsImprovMode').value = saved.mode === 'partner' ? 'partner' : 'solo';
    $('rsImprovTone').value = ['comic', 'naturalistic', 'dramatic'].includes(saved.tone) ? saved.tone : 'naturalistic';
    $('rsImprovLength').value = ['60', '180', '300'].includes(String(saved.seconds)) ? String(saved.seconds) : '180';
    $('rsImprovBrief').value = typeof saved.brief === 'string' ? saved.brief.slice(0, 1600) : '';
    $('rsImprovActorHint').value = typeof saved.actorHint === 'string' ? saved.actorHint.slice(0, 160) : '';
    $('rsImprovPartnerHint').value = typeof saved.partnerHint === 'string' ? saved.partnerHint.slice(0, 160) : '';
    $('rsImprovFirst').value = saved.first === 'actor' ? 'actor' : 'partner'; $('rsImprovSpoken').checked = saved.spoken !== false;
    if (core.validate(scene).length && choice === 'surprise') scene = core.surprise($('rsImprovTone').value);
    writeScene(scene); window.speechSynthesis?.addEventListener?.('voiceschanged', fillVoices); fillVoices(); controls();
    if (!Speech) $('rsImprovMicHelp').textContent = 'Voice recognition is unavailable here. Type your reply, or use your keyboard’s dictation, then tap Over to you.';
    window.rsOpenImprov = open;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
