import { practiceCues, scriptCues, makePlan, nextCueIndex, discoveryEntry } from './meisner-core.mjs';
import { roles, signature, withNotebookEntry } from './text-work-core.mjs';

function init() {
  const api = window.rsScriptTools, nav = window.rsMeisnerNavigation, shared = window.rsVocalWarmupCore;
  if (!api || !nav || !shared || document.getElementById('rsMeisner')) return;
  const $ = name => document.getElementById('rsMeisner' + name);
  const page = document.createElement('section'); page.id = 'rsMeisner'; page.className = 'll-v12-panel'; page.hidden = true;
  page.innerHTML = `
    <div class="ll-v12-panel-head"><button type="button" id="rsMeisnerBack" class="ll-v12-back">Back</button><h2 tabindex="-1">Meisner Practice</h2><button type="button" id="rsMeisnerHome" class="ll-v12-home">Home</button></div>
    <div class="rs-meisner-credit"><strong>Based on Sanford Meisner’s emphasis on listening and response</strong><p>Put your attention on the other person. Notice what is actually happening, hear what they give you and allow a response to emerge.</p><p class="rs-meisner-small">Try repetition with a real partner, or a clearly labelled solo listening adaptation. These short practice guides were written for Rehearsal Studio.</p></div>
    <details class="rs-meisner-reference"><summary>About Meisner’s approach</summary><p>Sanford Meisner developed actor training around truthful responses within imagined circumstances. Repetition is a foundation exercise: partners repeat an observation while attending to each other’s behaviour. Training develops through independent activities, improvisation and scene work.</p><p>The partner guide below introduces listening and repetition. Solo listening is Rehearsal Studio’s Meisner-inspired adaptation; a device voice supplies a cue, while you practise letting it reach you before responding. It does not observe or assess your acting.</p><p>Learn more: <a href="https://www.meisnerinternational.com/what-is-meisner" target="_blank" rel="noopener">Meisner International</a> · <a href="https://www.neighborhoodplayhouse.org/two-year-conservatory" target="_blank" rel="noopener">The Neighborhood Playhouse</a>.</p></details>
    <div id="rsMeisnerSetup">
      <div class="rs-meisner-modes" aria-label="Choose your practice"><button type="button" id="rsMeisnerPartnerMode" aria-pressed="true">Partner repetition</button><button type="button" id="rsMeisnerSoloMode" aria-pressed="false">Solo listening</button></div>
      <div id="rsMeisnerPartnerFields"><div class="rs-meisner-guide"><h3>Listen to a real partner</h3><ol><li>Face each other comfortably. One person makes a simple, neutral observation they can actually see.</li><li>Repeat the same words back and forth, listening each time. Allow your delivery to respond to what happens between you.</li><li>Stay with the exchange. There is no need to manufacture a feeling, change the words or rush.</li></ol><p class="rs-meisner-small">The timer leaves the pace to you. Begin with a neutral observation you both feel comfortable exploring.</p></div><label>Starting observation (optional)<input id="rsMeisnerObservation" maxlength="180" placeholder="For example, You are wearing a blue shirt — only if it is true."></label></div>
      <div id="rsMeisnerSoloFields" hidden><div class="rs-meisner-guide"><h3>Listen before you answer</h3><p class="rs-meisner-small">Meisner-inspired solo adaptation</p><ol><li>Tap Hear cue and listen to the whole line. Give yourself time to receive it.</li><li>Respond aloud to the imagined person. Use your own words for a practice situation, or the scripted reply when using your script.</li><li>Notice what the cue changed in you. Move to the next cue when you choose.</li></ol></div><label>Cue source<select id="rsMeisnerCueSource"><option value="practice">Original practice situations</option><option value="script">My active script</option><option value="own">My own cue</option></select></label><label id="rsMeisnerOwnField" hidden>Your partner’s cue<textarea id="rsMeisnerOwnCue" rows="2" maxlength="1200" placeholder="Write a short line for the imagined person to say."></textarea></label><label>Device voice<select id="rsMeisnerVoice"></select></label><p class="rs-meisner-small">Spoken cues use your device’s voices. No microphone or AI service is used. You can reveal the words if speech is unavailable.</p></div>
      <label>Keep discoveries with<select id="rsMeisnerSaveTo"><option value="free">Standalone practice</option><option value="script">My active script character</option></select></label>
      <label id="rsMeisnerRoleField" hidden>Your character<select id="rsMeisnerRole"></select></label><p id="rsMeisnerScriptInfo" class="rs-meisner-small"></p>
      <label>Practice time<select id="rsMeisnerDuration"><option value="120">2 minutes</option><option value="180">3 minutes</option><option value="300">5 minutes</option></select></label><button type="button" id="rsMeisnerStart" class="primary">Start practice</button>
    </div>
    <div id="rsMeisnerSession" hidden><div class="rs-meisner-time"><h3 id="rsMeisnerSessionTitle"></h3><p id="rsMeisnerTime" aria-live="off">2:00</p></div><progress id="rsMeisnerProgress" max="120" value="0" aria-label="Practice progress"></progress><p id="rsMeisnerGuide"></p>
      <blockquote id="rsMeisnerStartingObservation" hidden></blockquote>
      <div id="rsMeisnerCueCard" hidden><p id="rsMeisnerCueContext" class="rs-meisner-small"></p><h3 id="rsMeisnerCueSpeaker"></h3><div class="rs-meisner-actions"><button type="button" id="rsMeisnerHear" class="primary">Hear cue</button><button type="button" id="rsMeisnerReveal">Show words</button></div><div id="rsMeisnerWords" hidden><blockquote id="rsMeisnerCueWords"></blockquote><p id="rsMeisnerReplyLabel" class="rs-meisner-small" hidden>Your scripted reply</p><blockquote id="rsMeisnerReply" hidden></blockquote></div><button type="button" id="rsMeisnerNext">Next cue</button></div>
      <div class="rs-meisner-controls"><button type="button" id="rsMeisnerPause" class="primary">Pause</button><button type="button" id="rsMeisnerReset">Stop / Reset</button><button type="button" id="rsMeisnerFinish">Finish practice</button></div></div>
    <div id="rsMeisnerComplete" hidden><h3 tabindex="-1">What did you notice?</h3><p id="rsMeisnerFinishText"></p><label>Your discovery<textarea id="rsMeisnerNote" rows="4" maxlength="2000" placeholder="What did you actually hear or notice? What changed when you let yourself respond?"></textarea></label><p id="rsMeisnerSaveInfo" class="rs-meisner-small"></p><button type="button" id="rsMeisnerSave" class="primary">Save discovery</button><button type="button" id="rsMeisnerAgain">Another practice</button></div>
    <p id="rsMeisnerStatus" role="status" aria-live="polite"></p><details id="rsMeisnerSavedPanel" class="rs-meisner-reference" hidden><summary>Saved standalone discoveries</summary><div id="rsMeisnerSaved"></div></details>`;
  nav.register(page);
  const tile = document.createElement('button'); tile.type = 'button'; tile.id = 'rsMeisnerTechniqueTile'; tile.className = 'll-v12-tile rs-technique-tile';
  tile.innerHTML = '<span class="ll-v12-icon" aria-hidden="true">◌</span><strong>Meisner Practice</strong><small>Partner repetition and Meisner-inspired solo listening · 2–5 minutes</small>';
  document.querySelector('#ll-v12-techniques .rs-techniques-list')?.append(tile);
  const notesKey = 'rs-meisner-discoveries-v1', supported = !!(window.speechSynthesis && window.SpeechSynthesisUtterance);
  let mode = 'partner', plan = null, clock = null, interval = null, cueIndex = -1, elapsed = 0, savedEntry = '';
  let utterance = null, speechToken = 0, watchdog = null, claimingAudio = false;
  function status(text = '') { $('Status').textContent = text; }
  function stopSpeech() { speechToken++; clearTimeout(watchdog); watchdog = null; if (utterance) window.speechSynthesis?.cancel(); utterance = null; }
  function stopTimer() { clearInterval(interval); interval = null; }
  function fields() {
    $('PartnerFields').hidden = mode !== 'partner'; $('SoloFields').hidden = mode !== 'solo'; $('OwnField').hidden = $('CueSource').value !== 'own';
    $('PartnerMode').setAttribute('aria-pressed', String(mode === 'partner')); $('SoloMode').setAttribute('aria-pressed', String(mode === 'solo'));
    const needsRole = $('SaveTo').value === 'script' || mode === 'solo' && $('CueSource').value === 'script'; $('RoleField').hidden = !needsRole;
    $('ScriptInfo').hidden = !needsRole;
  }
  function fillVoices() {
    const selected = $('Voice').value, voices = window.speechSynthesis?.getVoices() || [], english = voices.filter(voice => /^en(?:[-_]|$)/i.test(voice.lang));
    $('Voice').replaceChildren(new Option(supported ? 'Device default · prefer British English' : 'Speech unavailable · use Show words', ''), ...(english.length ? english : voices).map(voice => new Option(voice.name + ' · ' + voice.lang, voice.voiceURI)));
    if ([...$('Voice').options].some(option => option.value === selected)) $('Voice').value = selected;
    $('Voice').disabled = !supported;
  }
  function refreshSetup() {
    const script = api.current(), names = roles(script), previous = $('Role').value;
    $('Role').replaceChildren(...names.map(role => new Option(role, role))); $('Role').value = names.includes(previous) ? previous : names.includes(script?.selectedRole) ? script.selectedRole : names[0] || '';
    $('SaveTo').options[1].disabled = !names.length; $('CueSource').options[1].disabled = !names.length;
    if (!names.length) { $('SaveTo').value = 'free'; if ($('CueSource').value === 'script') $('CueSource').value = 'practice'; }
    $('ScriptInfo').textContent = names.length ? 'Active script: ' + (script.title || 'Untitled script') : 'Select an imported script to use its cues or character notebooks.';
    fields(); renderSaved();
  }
  function reset() { stopTimer(); stopSpeech(); plan = null; clock = null; cueIndex = -1; elapsed = 0; savedEntry = ''; $('Setup').hidden = false; $('Session').hidden = true; $('Complete').hidden = true; refreshSetup(); status(); }
  function currentCue() { return plan?.cues[cueIndex]; }
  function reveal() { $('Words').hidden = !$('Words').hidden; $('Reveal').textContent = $('Words').hidden ? 'Show words' : 'Hide words'; }
  function cue() {
    stopSpeech(); const value = currentCue(); if (!value) return;
    $('CueContext').textContent = value.context || 'Your own practice cue'; $('CueSpeaker').textContent = value.character || 'The other person'; $('CueWords').textContent = value.text;
    $('Reply').textContent = value.reply || ''; $('Reply').hidden = !value.reply; $('ReplyLabel').hidden = !value.reply;
    $('Words').hidden = supported; $('Reveal').textContent = supported ? 'Show words' : 'Hide words';
    status(supported ? 'Tap Hear cue, listen, then respond aloud when you are ready.' : 'Device speech is unavailable. Read the cue, look away, then respond aloud.');
  }
  function render() {
    if (!clock) return;
    const state = clock.snapshot(); if (state.status === 'complete') { finish(); return; }
    $('Time').textContent = shared.formatTime(state.remaining); $('Progress').value = state.elapsed;
    $('Pause').textContent = state.status === 'paused' ? 'Resume' : 'Pause';
    $('Hear').disabled = !supported || state.status !== 'running'; $('Next').disabled = state.status !== 'running';
  }
  function tick() { stopTimer(); interval = setInterval(render, 250); }
  function pause(message = '') { if (!clock || clock.snapshot().status !== 'running') return; clock.pause(); stopTimer(); stopSpeech(); render(); if (message) status(message); }
  function quietOtherPlayback() {
    claimingAudio = true;
    try { if (typeof stopReadAll === 'function') stopReadAll(); if (typeof stopPartner === 'function') stopPartner(); document.getElementById('studioStop')?.click(); document.dispatchEvent(new Event('rs-stop-playback')); }
    finally { claimingAudio = false; }
  }
  function start() {
    try {
      const script = api.current(), character = $('Role').value;
      const saveSource = $('SaveTo').value === 'script' ? { id: script?.id, title: script?.title || 'Untitled script', character, signature: signature(script) } : null;
      if (saveSource && (!script || !roles(script).includes(character))) throw Error('Choose an active script character for your discovery.');
      let cues = [];
      if (mode === 'solo') cues = $('CueSource').value === 'script' ? scriptCues(script, character) : $('CueSource').value === 'own' ? [{ text: $('OwnCue').value.trim(), character: 'The other person', context: 'Your own practice cue' }] : practiceCues;
      const next = makePlan({ mode, seconds: Number($('Duration').value), observation: $('Observation').value, cues, saveSource });
      quietOtherPlayback(); stopSpeech(); stopTimer(); plan = next; clock = new shared.Clock(plan); clock.start(); savedEntry = ''; elapsed = 0;
      $('Setup').hidden = true; $('Complete').hidden = true; $('Session').hidden = false; $('SessionTitle').textContent = mode === 'partner' ? 'Partner repetition' : 'Solo listening';
      $('Guide').textContent = plan.stages[0].cues[0].text; $('StartingObservation').hidden = mode !== 'partner' || !plan.observation; $('StartingObservation').textContent = plan.observation;
      $('CueCard').hidden = mode !== 'solo'; $('Progress').max = plan.duration; $('Note').value = ''; cueIndex = 0;
      if (mode === 'solo') cue(); else status('One person begins. Keep the exchange between the two of you.');
      render(); tick(); $('SessionTitle').setAttribute('tabindex', '-1'); $('SessionTitle').focus({ preventScroll: true });
    } catch (error) { status(error.message); }
  }
  function hear() {
    const value = currentCue(); if (!value || !supported || clock?.snapshot().status !== 'running') return;
    stopSpeech(); const token = speechToken;
    try {
      const speech = new window.SpeechSynthesisUtterance(value.text), voices = window.speechSynthesis.getVoices(); utterance = speech;
      speech.voice = voices.find(voice => voice.voiceURI === $('Voice').value) || voices.find(voice => /^en[-_]GB$/i.test(voice.lang)) || voices.find(voice => /^en/i.test(voice.lang)) || null;
      speech.lang = speech.voice?.lang || 'en-GB'; speech.rate = .95;
      speech.onstart = () => { if (token === speechToken) { clearTimeout(watchdog); status('Listen to the whole cue.'); } };
      speech.onend = () => { if (token === speechToken) { clearTimeout(watchdog); utterance = null; status('Let the cue land, then respond aloud. Tap Next cue when you are ready.'); } };
      const failed = () => { if (token === speechToken) { stopSpeech(); $('Words').hidden = false; $('Reveal').textContent = 'Hide words'; status('The device voice could not play. Read the cue, look away and respond, or choose another voice in setup.'); } };
      speech.onerror = event => { if (!['canceled', 'interrupted'].includes(event.error)) failed(); };
      watchdog = setTimeout(failed, 8000); window.speechSynthesis.speak(speech);
    } catch { stopSpeech(); $('Words').hidden = false; $('Reveal').textContent = 'Hide words'; status('Speech is unavailable. You can use the written cue.'); }
  }
  function finish() {
    if (!clock || !$('Complete').hidden) return;
    const state = clock.snapshot(); elapsed = state.elapsed; stopTimer(); stopSpeech(); clock.pause(); $('Session').hidden = true; $('Complete').hidden = false;
    $('FinishText').textContent = (state.status === 'complete' ? 'Your timed practice is complete. ' : 'You finished before the timer ended. ') + 'What did listening change in your response?';
    $('SaveInfo').textContent = plan.saveSource ? 'Keep this in ' + plan.saveSource.character + '’s notebook in “' + plan.saveSource.title + '”, under Other character notes.' : 'Save a standalone discovery on this device and find it below.';
    $('Save').textContent = plan.saveSource ? 'Keep in character notebook' : 'Save standalone discovery'; $('Complete').querySelector('h3').focus({ preventScroll: true }); status();
  }
  function storedNotes() { const value = JSON.parse(localStorage.getItem(notesKey) || '[]'); if (!Array.isArray(value)) throw Error('Your saved discoveries could not be read.'); return value; }
  function renderSaved() { $('Saved').replaceChildren(); try { for (const entry of storedNotes().slice().reverse()) { if (typeof entry?.text !== 'string') continue; const article = document.createElement('article'); article.textContent = entry.text; $('Saved').append(article); } } catch {} $('SavedPanel').hidden = !$('Saved').children.length; }
  function save() {
    try {
      if (!plan) return; const entry = discoveryEntry(plan, $('Note').value, elapsed); if (entry === savedEntry) { status('This discovery is already saved.'); return; }
      if (plan.saveSource) { const script = api.current(); if (script?.id !== plan.saveSource.id || signature(script) !== plan.saveSource.signature) throw Error('The script changed. Your discovery is still here; copy it before starting a fresh practice.'); if (!api.saveTools(withNotebookEntry(script.actorTools, plan.saveSource.character, entry))) throw Error('The discovery could not be saved. Your note is still here; please try again.'); }
      else { const entries = storedNotes(); entries.push({ text: entry, date: new Date().toISOString() }); localStorage.setItem(notesKey, JSON.stringify(entries)); renderSaved(); }
      savedEntry = entry; status(plan.saveSource ? 'Discovery kept in the character notebook.' : 'Standalone discovery saved below.');
    } catch (error) { status(error.message || 'Your discovery could not be saved. Your note is still here.'); }
  }
  function open() { if (!clock) refreshSetup(); nav.open(); page.querySelector('h2').focus({ preventScroll: true }); }
  tile.onclick = open; window.rsOpenMeisner = open;
  $('PartnerMode').onclick = () => { mode = 'partner'; fields(); }; $('SoloMode').onclick = () => { mode = 'solo'; fields(); };
  $('CueSource').onchange = fields; $('SaveTo').onchange = fields; $('Start').onclick = start; $('Hear').onclick = hear; $('Reveal').onclick = reveal;
  $('Next').onclick = () => { if (clock?.snapshot().status === 'running') { cueIndex = nextCueIndex(plan.cues.length, cueIndex); cue(); } };
  $('Pause').onclick = () => { if (!clock) return; if (clock.snapshot().status === 'running') pause('Paused. Resume when you are ready.'); else if (clock.snapshot().status === 'paused') { quietOtherPlayback(); clock.start(); render(); tick(); status('Practice resumed.'); } };
  $('Reset').onclick = reset; $('Again').onclick = reset; $('Finish').onclick = finish; $('Save').onclick = save;
  $('Back').onclick = () => { pause(); nav.back(); }; $('Home').onclick = () => { pause(); nav.home(); };
  document.addEventListener('rs-page-shown', event => { if (event.detail !== 'meisner') pause('Paused while you were away. Tap Resume when you return.'); });
  document.addEventListener('rs-stop-playback', () => { if (!claimingAudio) pause('Paused while another feature uses audio.'); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause('Paused while the app was in the background.'); });
  for (const event of ['rs-script-changing', 'rs-cards-edited', 'rs-script-deleted']) document.addEventListener(event, () => pause('The script changed. Your practice passage stays as it was; reset to use the new script.'));
  window.addEventListener('pagehide', () => { pause(); stopSpeech(); }); window.speechSynthesis?.addEventListener?.('voiceschanged', fillVoices);
  fillVoices(); reset();
}
if (document.readyState === 'complete') init(); else document.addEventListener('DOMContentLoaded', init, { once: true });
