/* An actor marks a blank, rehearses the join, then recalls it within the whole speech. */
(() => {
  'use strict';
  function init() {
    const api = window.rsScriptTools, core = window.rsLineStitchCore;
    if (!api || !core || document.getElementById('rsStitchDialog')) return;
    const $ = suffix => document.getElementById('rsStitch' + suffix);
    const clone = value => JSON.parse(JSON.stringify(value));
    const dialog = document.createElement('dialog');
    dialog.id = 'rsStitchDialog'; dialog.setAttribute('aria-labelledby', 'rsStitchTitle');
    dialog.innerHTML = `<div class="rs-stitch-panel">
      <div class="rs-stitch-head"><h2 id="rsStitchTitle" tabindex="-1">Line Stitch</h2><button type="button" id="rsStitchClose">Back</button></div>
      <p id="rsStitchScript"></p>
      <div id="rsStitchSetup">
        <p>Go blank halfway through a speech? Tap the word you forget next. Practise the join, then put it back into the whole speech.</p>
        <div class="rs-stitch-fields"><label>Character<select id="rsStitchCharacter"></select></label><label>Speech<select id="rsStitchSpeech"></select></label></div>
        <p id="rsStitchPickerHelp" class="rs-stitch-small">Tap the first word that disappears from your memory.</p>
        <div id="rsStitchPicker" class="rs-stitch-picker" role="group" aria-label="Choose the word where you go blank" aria-describedby="rsStitchPickerHelp"></div>
        <div id="rsStitchPages" class="rs-stitch-pages" hidden><button type="button" id="rsStitchEarlier">Earlier words</button><span id="rsStitchPageCount" class="rs-stitch-small"></span><button type="button" id="rsStitchLater">Later words</button></div>
        <p id="rsStitchSelection" class="rs-stitch-small" role="status"></p>
        <button type="button" id="rsStitchStart" class="primary" disabled>Practise this stitch</button>
        <details id="rsStitchSavedPanel"><summary id="rsStitchSavedTitle">Saved trouble spots</summary><div id="rsStitchSaved"></div></details>
      </div>
      <div id="rsStitchPractice" hidden>
        <p id="rsStitchPhase" tabindex="-1"></p><p id="rsStitchInstruction"></p>
        <div class="rs-stitch-card">
          <div><strong id="rsStitchAnchorLabel">Run into it</strong><p id="rsStitchAnchor" class="rs-stitch-words"></p></div>
          <div id="rsStitchNext"><strong>Keep going</strong><p id="rsStitchWords" class="rs-stitch-words"></p></div>
          <p id="rsStitchHidden" hidden>Say the next words aloud.</p>
          <div id="rsStitchContext" hidden></div>
        </div>
        <div class="rs-stitch-actions"><button type="button" id="rsStitchAdvance" class="primary">Hide the next words</button><button type="button" id="rsStitchHelp" hidden>First letters</button></div>
        <button type="button" id="rsStitchChoose">Choose another spot</button>
        <p class="rs-stitch-small">Take your time and judge your own recall. Line Stitch does not listen to you or mark the line as learnt.</p>
      </div>
      <div id="rsStitchFinished" hidden><h3 tabindex="-1">Stitch practised</h3><p>You’ve recalled the join and worked it into the speech. Come back to this spot for another run later.</p><div class="rs-stitch-actions"><button type="button" id="rsStitchAgain" class="primary">Practise again</button><button type="button" id="rsStitchAnother">Another trouble spot</button></div></div>
      <p id="rsStitchStatus" role="status" aria-live="polite" class="rs-stitch-small"></p>
    </div>`;
    document.body.append(dialog);
    let scriptId = '', signature = '', all = [], speech = null, point = null, page = 0;
    let active = null, link = null, phase = 'read', hint = 0, fullShown = false, returnFocus = null;
    const pageSize = 80;
    const scriptSignature = script => core.fingerprint(JSON.stringify((script.cards || []).map(card => [card.id, core.speaker(card), card.line])));
    function current() {
      const script = api.current();
      return script?.id === scriptId && scriptSignature(script) === signature ? script : null;
    }
    function status(text = '', error = false) {
      $('Status').textContent = text; $('Status').classList.toggle('rs-stitch-error', error);
    }
    function commit(spots) {
      const script = current();
      if (!script) { status('The script has changed. Close Line Stitch and reopen it to choose a spot in the latest version.', true); return false; }
      const tools = clone(script.actorTools || {});
      tools.lineStitch = { version: 1, spots };
      try { if (api.saveTools(tools)) return true; } catch {}
      status('This stitch could not be saved. Your selection is still here; please try again.', true); return false;
    }
    function close() { dialog.close(); if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true }); }
    function setup() {
      $('Setup').hidden = false; $('Practice').hidden = true; $('Finished').hidden = true;
      active = null; status(); renderPicker(); renderSaved();
    }
    function loadSpeeches(preferredIndex) {
      const options = all.filter(item => item.character === $('Character').value);
      $('Speech').replaceChildren(...options.map(item => new Option(`Cards ${item.start + 1}${item.end > item.start ? '–' + (item.end + 1) : ''} · ${item.tokens.length} words · ${item.text.slice(0, 65)}`, item.key)));
      speech = options.find(item => preferredIndex >= item.start && preferredIndex <= item.end) || options[0] || null;
      $('Speech').value = speech?.key || ''; point = null; page = 0;
      if (speech && Number.isInteger(preferredIndex) && preferredIndex > speech.start) {
        const before = speech.cards.slice(0, preferredIndex - speech.start).map(card => card.line).join(' ');
        page = Math.floor((before.match(/\S+/gu) || []).length / pageSize);
      }
      setup();
    }
    function renderPicker() {
      const picker = $('Picker'); picker.replaceChildren();
      const size = speech?.tokens.length || 0, start = page * pageSize, end = Math.min(size, start + pageSize);
      $('PickerHelp').textContent = size < 2 ? 'This speech needs at least two words to practise a join. Choose another speech.' : 'Tap the first word that disappears from your memory.';
      for (let i = start; i < end; i++) {
        const button = document.createElement('button'); button.type = 'button'; button.textContent = speech.tokens[i].text;
        button.disabled = i === 0; button.setAttribute('aria-pressed', String(point === i));
        button.setAttribute('aria-label', `Word ${i + 1}: ${speech.tokens[i].text}`); button.dataset.word = String(i);
        button.onclick = () => {
          point = i;
          picker.querySelectorAll('button').forEach(node => node.setAttribute('aria-pressed', String(Number(node.dataset.word) === point)));
          const chosen = core.stitch(speech, point);
          $('Selection').textContent = `Your join: “…${chosen.anchor}” into “${chosen.next}”`;
          $('Start').disabled = false; status();
        };
        picker.append(button);
      }
      $('Pages').hidden = size <= pageSize;
      $('Earlier').disabled = page === 0; $('Later').disabled = end >= size;
      $('PageCount').textContent = `Words ${start + 1}–${end} of ${size}`;
      $('Start').disabled = point === null || size < 2;
      $('Selection').textContent = point === null ? '' : `Your join: “…${core.stitch(speech, point).anchor}” into “${core.stitch(speech, point).next}”`;
      picker.scrollTop = 0;
    }
    function renderSaved() {
      const saved = core.savedSpots(current()?.actorTools), character = $('Character').value;
      const mine = saved.filter(spot => spot.character === character);
      const usable = mine.filter(spot => core.locate(spot, all));
      $('SavedTitle').textContent = `Saved trouble spots (${usable.length})`;
      const root = $('Saved'); root.replaceChildren();
      if (!usable.length) { const text = document.createElement('p'); text.className = 'rs-stitch-small'; text.textContent = 'Choose a word above to save your first stitch for this character.'; root.append(text); }
      usable.sort((a, b) => (a.lastPractised || 0) - (b.lastPractised || 0)).forEach(spot => {
        const row = document.createElement('div'); row.className = 'rs-stitch-saved-row';
        const practice = document.createElement('button'); practice.type = 'button';
        practice.textContent = `…${spot.anchor} / ${spot.next}`;
        const runs = document.createElement('small'), count = Number(spot.practices) || 0;
        runs.textContent = count ? `${count} ${count === 1 ? 'full run' : 'full runs'} practised` : 'Ready to practise'; practice.append(runs);
        practice.onclick = () => { const found = core.locate(spot, all); if (!found) return; speech = found.speech; point = spot.point; $('Speech').value = speech.key; page = Math.floor(point / pageSize); active = clone(spot); link = found.link; phase = 'read'; hint = 0; fullShown = false; status(); renderPractice(true); };
        const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = 'Remove'; remove.setAttribute('aria-label', `Remove stitch at ${spot.next.slice(0, 60)}`);
        remove.onclick = () => { if (commit(core.savedSpots(current()?.actorTools).filter(item => item.id !== spot.id))) { status('Stitch removed.'); renderSaved(); } };
        row.append(practice, remove); root.append(row);
      });
      const unavailable = mine.length - usable.length;
      if (unavailable) {
        const text = document.createElement('p'); text.className = 'rs-stitch-small'; text.textContent = `${unavailable} saved ${unavailable === 1 ? 'spot belongs' : 'spots belong'} to an earlier version of the script. Choose fresh spots in changed speeches.`; root.append(text);
        const clean = document.createElement('button'); clean.type = 'button'; clean.textContent = 'Remove outdated spots';
        clean.onclick = () => { if (commit(saved.filter(spot => spot.character !== character || core.locate(spot, all)))) { renderSaved(); status('Outdated spots removed.'); } }; root.append(clean);
      }
    }
    function start() {
      if (!speech || point === null) return;
      const spots = core.savedSpots(current()?.actorTools), existing = spots.find(spot => spot.speechKey === speech.key && spot.point === point);
      if (!existing && spots.length >= 80) { status('You have 80 saved trouble spots. Remove an old one below before adding another.', true); return; }
      const chosen = core.stitch(speech, point);
      const next = existing || { id: `stitch-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`, character: speech.character, speechKey: speech.key, point, anchor: chosen.anchor, next: chosen.next, practices: 0 };
      if (!existing && !commit([...spots, next])) return;
      if (!current()) { status('The script changed. Close and reopen Line Stitch.', true); return; }
      active = clone(next); link = chosen; phase = 'read'; hint = 0; fullShown = false; status(); renderPractice(true);
    }
    function renderContext() {
      const root = $('Context'); root.replaceChildren();
      const before = document.createElement('span'); before.textContent = speech.text.slice(0, speech.tokens[point].start);
      const mark = document.createElement('mark'); mark.textContent = core.passage(speech, point, link.end);
      const after = document.createElement('span'); after.textContent = speech.text.slice(speech.tokens[link.end - 1].end);
      root.append(before, mark, after); root.scrollTop = 0;
    }
    function renderPractice(focus = false) {
      const context = phase === 'context', hidden = phase === 'recall' && hint === 0;
      $('Setup').hidden = true; $('Finished').hidden = true; $('Practice').hidden = false;
      $('Phase').textContent = { read: '1 · Make the join', recall: '2 · Keep going from memory', context: '3 · Put it back in the speech' }[phase];
      $('Instruction').textContent = phase === 'read' ? 'Say these words together a few times. Let the first phrase lead straight into the next.' : phase === 'recall' ? (hint ? 'Use the help, then hide it and try the join again.' : 'Say the lead-in aloud and keep going. No rush.') : (fullShown ? 'Read through the speech. Your stitch is highlighted. Hide the words before another attempt.' : 'Start with these opening words. Say the speech, through your stitch and on to the end.');
      $('AnchorLabel').textContent = context ? 'Start the speech' : 'Run into it';
      $('Anchor').textContent = context ? link.opening : link.anchor;
      $('Next').hidden = context || hidden;
      $('Words').textContent = phase === 'recall' && hint === 1 ? link.initials : link.next;
      $('Hidden').hidden = context ? fullShown : !hidden;
      $('Hidden').textContent = context ? 'Keep going through your trouble spot to the end.' : 'Say the next words aloud.';
      $('Context').hidden = !context || !fullShown;
      if (context && fullShown) renderContext();
      $('Advance').textContent = phase === 'read' ? 'Hide the next words' : phase === 'recall' ? (hint ? 'Hide and try again' : 'I got through it') : (fullShown ? 'Hide and try again' : 'I got through the speech');
      $('Help').hidden = phase === 'read' || fullShown;
      $('Help').textContent = context ? 'Show speech' : hint === 0 ? 'First letters' : 'Show the words';
      if (phase === 'recall' && hint === 2) $('Help').hidden = true;
      if (focus) { $('Phase').focus({ preventScroll: true }); dialog.scrollTop = 0; }
    }
    function advance() {
      if (!current()) { status('The script changed. Close and reopen Line Stitch before continuing.', true); return; }
      status();
      if (phase === 'read' || (phase === 'recall' && hint)) { phase = 'recall'; hint = 0; renderPractice(true); }
      else if (phase === 'recall') { phase = 'context'; fullShown = false; renderPractice(true); }
      else if (fullShown) { fullShown = false; renderPractice(true); }
      else {
        const spots = core.savedSpots(current().actorTools), index = spots.findIndex(spot => spot.id === active.id);
        if (index < 0) { status('This saved stitch is unavailable. Choose the trouble spot again.', true); return; }
        const next = { ...spots[index], practices: Math.min(1000000, Math.max(0, Number(spots[index].practices) || 0) + 1), lastPractised: Date.now() };
        spots[index] = next;
        if (!commit(spots)) return;
        active = next; $('Practice').hidden = true; $('Finished').hidden = false;
        $('Finished').querySelector('h3').focus?.(); dialog.scrollTop = 0;
        status('Saved with this script on this device. Your normal rehearsal progress is unchanged.');
      }
    }
    function open() {
      const script = api.current();
      if (!script?.cards?.length) { alert('Select a script with dialogue first.'); return; }
      if (typeof stopReadAll === 'function') stopReadAll();
      if (typeof stopPartner === 'function') stopPartner();
      document.getElementById('studioStop')?.click(); document.dispatchEvent(new Event('rs-stop-playback'));
      returnFocus = document.activeElement; scriptId = script.id; signature = scriptSignature(script); all = core.speeches(script.cards);
      $('Script').textContent = script.title || 'Current script';
      const characters = [...new Set(all.map(item => item.character))];
      $('Character').replaceChildren(...characters.map(name => new Option(name, name)));
      $('Character').value = characters.includes(script.selectedRole) ? script.selectedRole : characters[0] || '';
      const currentIndex = typeof api.position === 'function' ? api.position() : 0;
      loadSpeeches(currentIndex); $('SavedPanel').open = false;
      if (!dialog.open) dialog.showModal(); $('Title').focus({ preventScroll: true });
    }
    window.rsOpenLineStitch = open;
    $('Close').onclick = close;
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    dialog.addEventListener('keydown', event => event.stopPropagation());
    $('Character').onchange = () => loadSpeeches();
    $('Speech').onchange = () => { speech = all.find(item => item.key === $('Speech').value) || null; point = null; page = 0; setup(); };
    $('Earlier').onclick = () => { page = Math.max(0, page - 1); renderPicker(); };
    $('Later').onclick = () => { if ((page + 1) * pageSize < (speech?.tokens.length || 0)) page++; renderPicker(); };
    $('Start').onclick = start; $('Advance').onclick = advance;
    $('Help').onclick = () => { if (phase === 'context') fullShown = true; else hint = Math.min(2, hint + 1); renderPractice(); };
    $('Choose').onclick = setup; $('Another').onclick = setup;
    $('Again').onclick = () => { phase = 'read'; hint = 0; fullShown = false; status(); renderPractice(true); };
    const menu = document.getElementById('llMoreMenu');
    if (menu) {
      const button = document.createElement('button'); button.type = 'button'; button.id = 'rsStitchMenu'; button.textContent = 'Line Stitch';
      button.onclick = () => { menu.hidden = true; document.getElementById('llMoreButton')?.setAttribute('aria-expanded', 'false'); open(); }; menu.append(button);
    }
    const tiles = document.querySelector('#ll-v12-learning .ll-rehearsal-tiles');
    if (tiles) {
      const button = document.createElement('button'); button.type = 'button'; button.id = 'rsStitchTile'; button.className = 'll-v12-tile ll-rehearsal-tile';
      button.innerHTML = '<span class="ll-v12-icon" aria-hidden="true">🧵</span><strong>Line Stitch</strong><small>Mend the moment you go blank</small>'; button.onclick = open; tiles.append(button);
    }
    for (const event of ['rs-script-changing', 'rs-cards-edited', 'rs-script-deleted']) document.addEventListener(event, () => { if (dialog.open) close(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
