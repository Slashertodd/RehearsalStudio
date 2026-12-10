/* Guided warm-ups use device speech; scripts and preferences stay on this device. */
(() => {
  'use strict';
  function init() {
    const core = window.rsVocalWarmupCore, nav = window.rsWarmupNavigation;
    if (!core || !nav || document.getElementById('rsWarmup')) return;
    const $ = id => document.getElementById(id);
    const page = document.createElement('section'); page.id = 'rsWarmup'; page.className = 'll-v12-panel'; page.hidden = true;
    page.innerHTML = `
      <div class="ll-v12-panel-head"><button type="button" id="rsWarmupBack" class="ll-v12-back">Back</button><h2 tabindex="-1">Vocal warm-up</h2><button type="button" id="rsWarmupHome" class="ll-v12-home">Home</button></div>
      <div id="rsWarmupSetup" class="rs-warmup-setup">
        <div><p class="rs-warmup-kicker">TEN MINUTES FOR YOUR VOICE</p><p class="rs-warmup-intro">Follow a gentle, guided warm-up before you rehearse. We’ll leave you time to practise each exercise.</p></div>
        <fieldset class="rs-warmup-modes"><legend>Your routine</legend><div>
          <label><input type="radio" name="rsWarmupMode" value="daily" checked><span><strong>Daily mix</strong><small>Fresh practice phrases each day</small></span></label>
          <label><input type="radio" name="rsWarmupMode" value="familiar"><span><strong>Familiar routine</strong><small>The same phrases each time</small></span></label>
        </div></fieldset>
        <div class="rs-warmup-script"><label class="rs-warmup-check"><input id="rsWarmupUseScript" type="checkbox"> Use my script for the final minute</label><p id="rsWarmupScriptInfo" class="rs-warmup-small"></p><label id="rsWarmupRoleField" class="rs-warmup-field" hidden>Your character<select id="rsWarmupRole"></select></label></div>
        <div class="rs-warmup-plan" aria-label="Warm-up stages"><span>Release · 1 min</span><span>Breathing · 2 min</span><span>Humming · 2 min</span><span>Diction · 2 min</span><span>Expression · 2 min</span><span>Put it together · 1 min</span></div>
        <div class="rs-warmup-setup-actions"><button type="button" id="rsWarmupStart" class="primary">Start 10-minute warm-up</button><button type="button" id="rsWarmupNewMix">Try another mix</button></div>
        <p id="rsWarmupMixInfo" class="rs-warmup-small"></p>
      </div>
      <div id="rsWarmupSession" class="rs-warmup-session" hidden>
        <div class="rs-warmup-timing"><div><span class="rs-warmup-small">Session remaining</span><strong id="rsWarmupRemaining" aria-live="off">10:00</strong></div><div><span id="rsWarmupStageNumber"></span><span id="rsWarmupStageRemaining" aria-live="off"></span></div></div>
        <progress id="rsWarmupProgress" max="600" value="0" aria-label="Warm-up progress"></progress>
        <div class="rs-warmup-exercise"><h3 id="rsWarmupStageTitle"></h3><p id="rsWarmupCue" tabindex="-1" aria-live="polite" aria-atomic="true"></p><blockquote id="rsWarmupPractice" hidden></blockquote><p id="rsWarmupSource" class="rs-warmup-small" hidden></p></div>
        <div class="rs-warmup-controls"><button type="button" id="rsWarmupPause" class="primary">Pause</button><button type="button" id="rsWarmupReset">Stop / Reset</button><button type="button" id="rsWarmupRepeat">Repeat instructions</button><button type="button" id="rsWarmupSkip">Skip exercise</button></div>
      </div>
      <div id="rsWarmupComplete" class="rs-warmup-complete" hidden><p class="rs-warmup-kicker">READY WHEN YOU ARE</p><h3>Warm-up finished</h3><p id="rsWarmupFinishText"></p><div class="rs-warmup-setup-actions"><button type="button" id="rsWarmupRehearse" class="primary">Start rehearsal</button><button type="button" id="rsWarmupAgain">Another warm-up</button></div></div>
      <div id="rsWarmupVoiceControls" class="rs-warmup-voice"><button type="button" id="rsWarmupSpeech" aria-pressed="true">Spoken guide: On</button><label class="rs-warmup-field" id="rsWarmupVoiceField">Guide voice<select id="rsWarmupVoice"></select></label></div>
      <p id="rsWarmupStatus" role="status" aria-live="polite"></p>
      <p class="rs-warmup-small rs-warmup-care">Keep sounds and movements comfortable. Rest or skip an exercise if it feels uncomfortable. No microphone is needed.</p>
      <details class="rs-warmup-help"><summary>How this works</summary><p>The timer includes instructions and time to practise. Pause whenever you need to; skipping makes the session shorter. Stop / Reset stops the guide and returns to setup, ready for a fresh ten-minute session. Leaving this screen or putting the app in the background pauses the session.</p><p>Daily mixes vary a built-in library of practice phrases. The exercise sequence stays the same. Your script is used exactly as written for a short final passage.</p><p>The spoken guide uses your device’s text-to-speech voice. Voice availability and any internet requirement depend on your device. Silent mode shows the same written instructions.</p><p>Exercise categories are informed by the <a href="https://www.youtube.com/watch?v=CFXqyl4C1J4" target="_blank" rel="noopener">National Theatre’s vocal warm-up</a>. This is an independently written routine.</p></details>`;
    nav.register(page);
    const icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M4 10v4m4-8v12m4-15v18m4-15v12m4-8v4"/></svg>';
    function tile(parent, id, className) {
      if (!parent) return;
      const button = document.createElement('button'); button.type = 'button'; button.id = id; button.className = className;
      button.innerHTML = `<span class="ll-v12-icon rs-warmup-icon" aria-hidden="true">${icon}</span><strong>Vocal warm-up</strong>`;
      button.onclick = open; parent.append(button);
    }
    tile(document.querySelector('#ll-v12-dashboard .ll-v12-tiles'), 'rsWarmupHomeTile', 'll-v12-tile');
    tile(document.querySelector('#ll-v12-learning .ll-rehearsal-tiles'), 'rsWarmupOptionsTile', 'll-v12-tile ll-rehearsal-tile');
    const menu = $('llMoreMenu');
    if (menu) {
      const button = document.createElement('button'); button.type = 'button'; button.textContent = 'Vocal warm-up';
      button.onclick = () => { menu.hidden = true; $('llMoreButton')?.setAttribute('aria-expanded', 'false'); $('backToOptions')?.click(); open(); }; menu.append(button);
    }
    const supported = !!(window.speechSynthesis && window.SpeechSynthesisUtterance);
    let prefs = { spoken: true, voice: '', mode: 'daily', useScript: false };
    try { prefs = { ...prefs, ...JSON.parse(localStorage.getItem('rs-vocal-warmup-v1') || '{}') }; } catch {}
    let clock = null, plan = null, edition = 0, interval = null, lastCue = '', wakeLock = null, wakeRequest = 0;
    let utterance = null, speechToken = 0, speechWatchdog = null, voiceFailed = false, shownStatus = '';
    const current = () => window.rsScriptTools?.current();
    const mode = () => page.querySelector('input[name="rsWarmupMode"]:checked').value;
    function status(text) { if (shownStatus !== text) { shownStatus = text; $('rsWarmupStatus').textContent = text; } }
    function savePreferences() {
      prefs = { spoken: !!prefs.spoken, voice: $('rsWarmupVoice').value, mode: mode(), useScript: $('rsWarmupUseScript').checked };
      try { localStorage.setItem('rs-vocal-warmup-v1', JSON.stringify(prefs)); } catch {}
    }
    function fillVoices() {
      const chosen = $('rsWarmupVoice').value || prefs.voice;
      const voices = window.speechSynthesis?.getVoices() || [];
      const english = voices.filter(voice => /^en(?:-|$)/i.test(voice.lang));
      $('rsWarmupVoice').replaceChildren(new Option('Device default · prefer British English', ''),
        ...(english.length ? english : voices).map(voice => new Option(`${voice.name} · ${voice.lang}`, voice.voiceURI)));
      if ([...$('rsWarmupVoice').options].some(option => option.value === chosen)) $('rsWarmupVoice').value = chosen;
    }
    function stopSpeech() {
      speechToken++; clearTimeout(speechWatchdog); speechWatchdog = null;
      if (utterance) window.speechSynthesis?.cancel(); utterance = null;
    }
    function speak(text) {
      stopSpeech();
      if (!supported || !prefs.spoken || page.hidden || clock?.snapshot().status !== 'running') return;
      const token = speechToken;
      try {
        utterance = new window.SpeechSynthesisUtterance(text);
        const voices = window.speechSynthesis.getVoices();
        const voice = voices.find(item => item.voiceURI === prefs.voice) || voices.find(item => /^en-GB$/i.test(item.lang)) || voices.find(item => /^en/i.test(item.lang));
        if (voice) utterance.voice = voice;
        utterance.lang = voice?.lang || 'en-GB'; utterance.rate = 0.94; utterance.pitch = 1;
        utterance.onend = () => { if (token === speechToken) { clearTimeout(speechWatchdog); utterance = null; } };
        utterance.onerror = event => {
          if (token !== speechToken || ['canceled', 'interrupted'].includes(event.error)) return;
          clearTimeout(speechWatchdog); utterance = null; voiceFailed = true;
          status('The spoken guide is unavailable. Follow the written instructions, or pause and try another guide voice.');
        };
        // Some device voices fail without sending an error. Written cues and timing remain available.
        utterance.onstart = () => { if (token === speechToken) clearTimeout(speechWatchdog); };
        speechWatchdog = setTimeout(() => { if (token === speechToken && utterance) { stopSpeech(); voiceFailed = true; status('The voice did not start. You can follow the written instructions or try another guide voice.'); } }, 8000);
        window.speechSynthesis.speak(utterance);
      } catch { stopSpeech(); voiceFailed = true; status('Speech is unavailable. Follow the written instructions to continue.'); }
    }
    function updateVoiceControls() {
      $('rsWarmupSpeech').textContent = !supported ? 'Silent mode · speech unavailable' : `Spoken guide: ${prefs.spoken ? 'On' : 'Off'}`;
      $('rsWarmupSpeech').setAttribute('aria-pressed', String(supported && prefs.spoken)); $('rsWarmupSpeech').disabled = !supported;
      $('rsWarmupVoiceField').hidden = !supported || !prefs.spoken;
    }
    function refreshScript() {
      const script = current(), roles = core.characters(script), select = $('rsWarmupRole');
      const previous = select.value;
      select.replaceChildren(...roles.map(role => new Option(role, role)));
      select.value = roles.includes(previous) ? previous : roles.includes(script?.selectedRole) ? script.selectedRole : roles[0] || '';
      $('rsWarmupUseScript').disabled = !roles.length;
      $('rsWarmupUseScript').checked = !!prefs.useScript && !!roles.length;
      $('rsWarmupScriptInfo').textContent = roles.length ? `Active script: ${script.title || 'Untitled script'}` : 'Select an imported script to finish with your own dialogue. You can still warm up without one.';
      $('rsWarmupRoleField').hidden = !$('rsWarmupUseScript').checked;
    }
    function setup(message = '') {
      stopTimer(); stopSpeech(); releaseWake(); clock = null; plan = null; lastCue = '';
      page.classList.toggle('rs-warmup-paused', false);
      $('rsWarmupSetup').hidden = false; $('rsWarmupSession').hidden = true; $('rsWarmupComplete').hidden = true;
      $('rsWarmupVoiceControls').hidden = false; refreshScript(); updateMix(); status(message);
    }
    function updateMix() {
      const familiar = mode() === 'familiar'; $('rsWarmupNewMix').disabled = familiar;
      $('rsWarmupMixInfo').textContent = familiar ? 'A consistent routine with the same practice phrases each time.' : `Today’s mix${edition ? ` · variation ${edition + 1}` : ''}. Try another mix for different phrases.`;
    }
    function stopTimer() { clearInterval(interval); interval = null; }
    function releaseWake() {
      wakeRequest++; const lock = wakeLock; wakeLock = null; lock?.release().catch(() => {});
    }
    async function keepAwake() {
      if (wakeLock || !navigator.wakeLock || document.hidden) return;
      const request = ++wakeRequest;
      try {
        const lock = await navigator.wakeLock.request('screen');
        if (request !== wakeRequest || clock?.snapshot().status !== 'running' || page.hidden) { await lock.release(); return; }
        wakeLock = lock; lock.addEventListener('release', () => { if (wakeLock === lock) wakeLock = null; });
      } catch {}
    }
    function quietOtherPlayback() {
      if (typeof stopReadAll === 'function') stopReadAll();
      if (typeof stopPartner === 'function') stopPartner();
      $('studioStop')?.click(); document.dispatchEvent(new Event('rs-stop-playback'));
    }
    function open() {
      quietOtherPlayback();
      if (!clock) setup();
      nav.open(); page.querySelector('h2').focus({ preventScroll: true });
    }
    function render() {
      if (!clock) return;
      const state = clock.snapshot();
      if (state.status === 'complete') {
        stopTimer(); stopSpeech(); releaseWake();
        $('rsWarmupSession').hidden = true; $('rsWarmupComplete').hidden = false; $('rsWarmupVoiceControls').hidden = true;
        $('rsWarmupFinishText').textContent = state.skipped ? 'You reached the end of the routine. Some exercises were skipped. Take a moment, then rehearse when you are ready.' : 'You have finished your ten-minute routine. Take a moment, then rehearse when you are ready.';
        $('rsWarmupRehearse').hidden = !core.characters(current()).length; status('Warm-up finished.');
        return;
      }
      $('rsWarmupRemaining').textContent = core.formatTime(state.remaining);
      $('rsWarmupStageRemaining').textContent = `${core.formatTime(state.stageRemaining)} in this exercise`;
      $('rsWarmupStageNumber').textContent = `Stage ${state.index + 1} of ${plan.stages.length}`;
      $('rsWarmupProgress').value = state.elapsed;
      $('rsWarmupPause').textContent = state.status === 'paused' ? 'Resume' : 'Pause';
      $('rsWarmupRepeat').disabled = state.status !== 'running';
      page.classList.toggle('rs-warmup-paused', state.status === 'paused');
      const key = `${state.index}:${state.cueIndex}`;
      if (key !== lastCue) {
        lastCue = key; $('rsWarmupStageTitle').textContent = state.stage.title; $('rsWarmupCue').textContent = state.cue.text;
        $('rsWarmupPractice').textContent = state.stage.practice; $('rsWarmupPractice').hidden = !state.stage.practice;
        const source = state.index === 5 ? plan.source : null;
        $('rsWarmupSource').hidden = !source;
        $('rsWarmupSource').textContent = source ? `${source.title} · ${source.character} · Card ${source.card}${source.isExcerpt ? ' · excerpt' : ''}` : '';
        if (state.status === 'running') {
          if (!voiceFailed) status(`${state.stage.title}. ${supported && prefs.spoken ? 'Follow the spoken guide or the written instructions.' : 'Silent mode. Follow the written instructions.'}`);
          speak(state.cue.text);
        }
      }
    }
    function pause(message = 'Paused. Take your time, then tap Resume.') {
      if (!clock || clock.snapshot().status !== 'running') return;
      clock.pause(); stopTimer(); stopSpeech(); releaseWake(); render(); status(message);
    }
    function resume() {
      if (!clock || page.hidden || document.hidden) return;
      quietOtherPlayback(); voiceFailed = false; clock.start(); lastCue = ''; status('Warm-up resumed.'); render();
      stopTimer(); interval = setInterval(render, 200); keepAwake();
    }
    $('rsWarmupStart').onclick = () => {
      quietOtherPlayback(); savePreferences();
      plan = core.buildPlan({ mode: mode(), edition, script: $('rsWarmupUseScript').checked ? current() : null, character: $('rsWarmupRole').value });
      clock = new core.Clock(plan); lastCue = ''; voiceFailed = false; clock.start();
      $('rsWarmupSetup').hidden = true; $('rsWarmupSession').hidden = false; $('rsWarmupComplete').hidden = true;
      stopTimer(); render(); interval = setInterval(render, 200); keepAwake(); $('rsWarmupPause').focus({ preventScroll: true });
      window.scrollTo?.({ top: 0, behavior: 'instant' });
    };
    $('rsWarmupPause').onclick = () => clock?.snapshot().status === 'paused' ? resume() : pause();
    $('rsWarmupReset').onclick = () => {
      setup('Warm-up reset. Tap Start to begin a fresh ten-minute session.');
      $('rsWarmupStart').focus({ preventScroll: true });
    };
    $('rsWarmupRepeat').onclick = () => {
      if (clock?.snapshot().status !== 'running') return;
      if (supported && prefs.spoken) speak(clock.snapshot().cue.text);
      else { $('rsWarmupCue').focus({ preventScroll: true }); status('The current instructions are shown above. Pause if you need more time to practise.'); }
    };
    $('rsWarmupSkip').onclick = () => { if (!clock) return; stopSpeech(); clock.skip(); lastCue = ''; render(); };
    $('rsWarmupSpeech').onclick = () => {
      prefs.spoken = !prefs.spoken; voiceFailed = false; stopSpeech(); savePreferences(); updateVoiceControls();
      status(prefs.spoken ? 'Spoken guide on.' : 'Silent mode. Follow the written instructions.');
      if (prefs.spoken) speak(clock?.snapshot().cue.text || '');
    };
    $('rsWarmupVoice').onchange = () => { stopSpeech(); savePreferences(); voiceFailed = false; if (clock?.snapshot().status === 'running') speak(clock.snapshot().cue.text); };
    $('rsWarmupUseScript').onchange = () => { $('rsWarmupRoleField').hidden = !$('rsWarmupUseScript').checked; savePreferences(); };
    page.querySelectorAll('input[name="rsWarmupMode"]').forEach(input => input.onchange = () => { edition = 0; updateMix(); savePreferences(); });
    $('rsWarmupNewMix').onclick = () => { edition++; updateMix(); status('A different mix is ready. The exercise sequence and ten-minute duration stay the same.'); };
    $('rsWarmupAgain').onclick = () => { if (mode() === 'daily') edition++; setup(); $('rsWarmupStart').focus(); };
    $('rsWarmupRehearse').onclick = () => { setup(); nav.home(); $('startRehearsalTop')?.click(); };
    $('rsWarmupBack').onclick = () => { pause(); nav.back(); };
    $('rsWarmupHome').onclick = () => { pause(); nav.home(); };
    document.addEventListener('rs-page-shown', event => { if (event.detail !== 'warmup') pause('Paused while you were away. Tap Resume when you return.'); });
    document.addEventListener('rs-stop-playback', () => pause('Paused while another feature uses audio. Tap Resume when you are ready.'));
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause('Paused while the app was in the background. Tap Resume to continue.'); });
    window.addEventListener('pagehide', () => pause('Paused. Tap Resume to continue.'));
    for (const event of ['rs-script-changing', 'rs-cards-edited', 'rs-script-deleted']) document.addEventListener(event, () => {
      if (clock && plan?.source) setup('Your script changed. Start a fresh warm-up to use the latest dialogue.');
    });
    page.querySelector(`input[name="rsWarmupMode"][value="${prefs.mode === 'familiar' ? 'familiar' : 'daily'}"]`).checked = true;
    window.speechSynthesis?.addEventListener?.('voiceschanged', fillVoices);
    fillVoices(); updateVoiceControls(); setup(); window.rsOpenWarmup = open;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
