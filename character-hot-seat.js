/* Interviews and chosen answers belong to the active script and character. */
(() => {
  'use strict';
  function init() {
    const api = window.rsScriptTools;
    if (!api || document.getElementById('rsHotSeatDialog')) return;
    const $ = id => document.getElementById(id);
    const clone = value => JSON.parse(JSON.stringify(value));
    const own = (map, key) => Object.hasOwn(map || {}, key) ? map[key] : undefined;
    const speaker = card => String(card.character || card.speaker || 'Sherlock').trim() || 'Sherlock';
    const maxTurns = 8;
    const focuses = { character: 'Explore the character', motives: 'Motives and stakes', relationships: 'Relationships and status', before: 'The moment before the scene', physical: 'Physical choices' };
    const dialog = document.createElement('dialog');
    dialog.id = 'rsHotSeatDialog'; dialog.setAttribute('aria-labelledby', 'rsHotSeatTitle');
    dialog.innerHTML = `<div class="rs-hot-seat-panel">
      <div class="rs-hot-seat-head"><h2 id="rsHotSeatTitle" tabindex="-1">Character Hot Seat</h2><button type="button" id="rsHotSeatClose">Back</button></div>
      <p id="rsHotSeatScript"></p>
      <p>Answer as your character, in the first person. Explore what you want, what you hide and what brings you into this scene.</p>
      <div class="rs-hot-seat-fields"><label>Character<select id="rsHotSeatCharacter"></select></label><label>Interview focus<select id="rsHotSeatFocus"></select></label></div>
      <p class="rs-hot-seat-small">Your answers are acting choices, not established script facts. Only quoted dialogue is shown as script evidence.</p>
      <div id="rsHotSeatWelcome"><p id="rsHotSeatWelcomeText">An interview has up to eight questions. Take your time; you can skip a question or finish whenever you like.</p><button type="button" id="rsHotSeatStart" class="primary">Start interview</button></div>
      <div id="rsHotSeatCurrent" class="rs-hot-seat-card" hidden>
        <p id="rsHotSeatCount" class="rs-hot-seat-small"></p><p id="rsHotSeatReflection" hidden></p>
        <p id="rsHotSeatBasis"></p><p id="rsHotSeatQuestion" tabindex="-1"></p><blockquote id="rsHotSeatEvidence" hidden></blockquote>
        <label>Answer in character<textarea id="rsHotSeatAnswer" rows="4" maxlength="2000" placeholder="I…" aria-describedby="rsHotSeatAnswerHelp"></textarea></label>
        <p id="rsHotSeatAnswerHelp" class="rs-hot-seat-small">Use your own words. Your answer stays here if the next question cannot be loaded.</p>
        <div class="rs-hot-seat-actions"><button type="button" id="rsHotSeatSend" class="primary">Answer and continue</button><button type="button" id="rsHotSeatSkip">Skip question</button></div>
      </div>
      <div id="rsHotSeatComplete" hidden><h3>Interview finished</h3><p>Keep the answers that help you play this character. You can find them in Character notebook under Other character notes.</p></div>
      <div class="rs-hot-seat-actions" id="rsHotSeatSessionActions" hidden><button type="button" id="rsHotSeatFinish">Finish interview</button><button type="button" id="rsHotSeatNew">New interview</button></div>
      <details id="rsHotSeatHistoryPanel" hidden><summary id="rsHotSeatHistoryTitle">Your interview</summary><div id="rsHotSeatHistory"></div></details>
      <p id="rsHotSeatStatus" role="status" aria-live="polite" class="rs-hot-seat-small"></p>
      <a id="rsHotSeatLiveApp" href="https://rehearsal-studio.netlify.app" target="_blank" rel="noopener" hidden>Open the live browser app</a>
      <button type="button" id="rsHotSeatCancel" hidden>Cancel request</button>
      <p class="rs-hot-seat-small">Requesting a question sends this script, the selected character’s notebook and your interview answers to OpenAI. Internet access is needed. Interviews are saved with the script on this device and included in script backups.</p>
    </div>`;
    document.body.append(dialog);
    for (const [value, label] of Object.entries(focuses)) $('rsHotSeatFocus').append(new Option(label, value));
    let scriptId = '', signature = '', character = '', session = null, returnFocus = null;
    let busy = false, choosingNew = false, requestId = 0, controller = null, draftTimer = null;

    function scriptSignature(script) {
      const text = JSON.stringify((script.cards || []).map(card => [speaker(card), card.line]));
      let hash = 2166136261;
      for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
      return (hash >>> 0).toString(16) + ':' + text.length;
    }
    function currentScript() {
      const script = api.current();
      return script?.id === scriptId && scriptSignature(script) === signature ? script : null;
    }
    function status(text = '', error = false) {
      $('rsHotSeatStatus').textContent = text;
      $('rsHotSeatStatus').classList.toggle('rs-hot-seat-error', error);
      $('rsHotSeatLiveApp').hidden = true;
    }
    function storedSession() {
      const saved = own(api.current()?.actorTools?.hotSeat, character);
      if (!saved || !Array.isArray(saved.turns) || saved.turns.length > maxTurns ||
        !Object.hasOwn(focuses, saved.focus) || saved.turns.some(turn => !turn || typeof turn.question !== 'string' ||
          (turn.answer !== null && typeof turn.answer !== 'string') || typeof turn.skipped !== 'boolean')) return null;
      return clone(saved);
    }
    function persist(next) {
      const script = currentScript();
      if (!script) { status('The script has changed. Close Hot Seat and reopen it to use the latest script.', true); return false; }
      const tools = clone(script.actorTools || {});
      tools.hotSeat = Object.assign(Object.create(null), tools.hotSeat || {});
      tools.hotSeat[character] = next;
      try {
        if (!api.saveTools(tools)) { status('Your interview could not be saved. Keep this page open and try again.', true); return false; }
      } catch { status('Your interview could not be saved. Keep this page open and try again.', true); return false; }
      return true;
    }
    function flushDraft() {
      clearTimeout(draftTimer); draftTimer = null;
      if (session && session.signature === signature && !session.finished) {
        session.draft = $('rsHotSeatAnswer').value;
        return persist(session);
      }
      return true;
    }
    function setBusy(value) {
      busy = value; dialog.setAttribute('aria-busy', String(value));
      for (const id of ['rsHotSeatCharacter', 'rsHotSeatFocus', 'rsHotSeatStart', 'rsHotSeatSend', 'rsHotSeatSkip', 'rsHotSeatFinish', 'rsHotSeatNew', 'rsHotSeatAnswer']) $(id).disabled = value;
      dialog.querySelectorAll('[data-keep-answer]').forEach(button => { button.disabled = value || button.dataset.kept === 'true'; });
      $('rsHotSeatCancel').hidden = !value;
    }
    function cancel(message = '') {
      requestId++; controller?.abort(); controller = null; setBusy(false);
      $('rsHotSeatFocus').disabled = !!session && session.signature === signature && !choosingNew;
      if (message) status(message);
    }
    function close(discardDraft = false) {
      if (!discardDraft && dialog.open && !flushDraft()) return;
      clearTimeout(draftTimer); draftTimer = null; cancel(); dialog.close();
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    }
    function addText(parent, tag, text, className = '') {
      const node = document.createElement(tag); node.textContent = text;
      if (className) node.className = className;
      parent.append(node); return node;
    }
    function keepAnswer(index) {
      if (busy || !currentScript()) return;
      const turn = session?.turns[index];
      if (!turn?.answer || turn.kept) return;
      if (!flushDraft()) return;
      const script = currentScript(), tools = clone(script.actorTools || {});
      tools.characters = Object.assign(Object.create(null), tools.characters || {});
      const notebook = { ...(own(tools.characters, character) || {}) };
      const entry = `Hot Seat — acting choice\nQuestion: ${turn.question}\nMy answer: ${turn.answer}`;
      const notes = [notebook.notes || '', entry].filter(Boolean).join('\n\n');
      if (notes.length > 30000) { status('This character’s notebook is full. Shorten Other character notes before keeping another answer.', true); return; }
      notebook.notes = notes; tools.characters[character] = notebook;
      const next = clone(session); next.turns[index].kept = true;
      tools.hotSeat = Object.assign(Object.create(null), tools.hotSeat || {}); tools.hotSeat[character] = next;
      try {
        if (!api.saveTools(tools)) throw new Error('save');
      } catch { status('The answer could not be saved to your notebook. Please try again.', true); return; }
      session = next; renderHistory(); status('Kept in this character’s notebook as an acting choice.');
    }
    function renderHistory() {
      const history = $('rsHotSeatHistory'); history.replaceChildren();
      const answered = (session?.turns || []).filter(turn => turn.answer !== null || turn.skipped);
      $('rsHotSeatHistoryPanel').hidden = !answered.length;
      $('rsHotSeatHistoryTitle').textContent = `Your interview · ${answered.length} ${answered.length === 1 ? 'response' : 'responses'}`;
      (session?.turns || []).forEach((turn, index) => {
        if (turn.answer === null && !turn.skipped) return;
        const item = document.createElement('div'); item.className = 'rs-hot-seat-turn';
        addText(item, 'strong', `${index + 1}. ${turn.question}`);
        addText(item, 'p', turn.skipped ? 'Question skipped.' : turn.answer, 'rs-hot-seat-answer');
        if (!turn.skipped) {
          addText(item, 'p', 'Your acting choice', 'rs-hot-seat-small');
          const keep = document.createElement('button'); keep.type = 'button'; keep.dataset.keepAnswer = String(index); keep.dataset.kept = String(!!turn.kept);
          keep.textContent = turn.kept ? 'Kept in notebook' : 'Keep in character notebook'; keep.disabled = busy || !!turn.kept;
          keep.onclick = () => keepAnswer(index); item.append(keep);
        }
        history.append(item);
      });
    }
    function render() {
      const stale = session && session.signature !== signature;
      const turn = session?.turns.at(-1);
      const active = !!turn && !session.finished && !stale;
      $('rsHotSeatWelcome').hidden = !!session && !stale;
      $('rsHotSeatCurrent').hidden = !active;
      $('rsHotSeatComplete').hidden = !session?.finished || stale;
      $('rsHotSeatSessionActions').hidden = !session || !!stale;
      $('rsHotSeatFinish').hidden = !active;
      $('rsHotSeatWelcomeText').textContent = stale ? 'This script has changed since your last interview. You can still keep earlier answers below. Start a new interview to explore the revised scene.' : 'An interview has up to eight questions. Take your time; you can skip a question or finish whenever you like.';
      if (active) {
        $('rsHotSeatCount').textContent = `Question ${session.turns.length} of ${maxTurns} · ${focuses[session.focus]}`;
        $('rsHotSeatQuestion').textContent = turn.question;
        $('rsHotSeatReflection').textContent = turn.reflection || '';
        $('rsHotSeatReflection').hidden = !turn.reflection;
        $('rsHotSeatBasis').textContent = turn.basis === 'script' && turn.evidence ? 'From the script' : 'Explore a character choice';
        const evidence = turn.evidence;
        $('rsHotSeatEvidence').hidden = !evidence;
        $('rsHotSeatEvidence').textContent = evidence ? `Card ${evidence.card} · ${evidence.character}: “${evidence.quote}”` : '';
        $('rsHotSeatAnswer').value = session.draft || '';
        $('rsHotSeatSend').textContent = session.turns.length >= maxTurns ? 'Save answer and finish' : 'Answer and continue';
      } else $('rsHotSeatAnswer').value = '';
      renderHistory();
      $('rsHotSeatFocus').disabled = busy || (!!session && !stale);
    }
    function loadCharacter() {
      character = $('rsHotSeatCharacter').value; session = storedSession(); choosingNew = false;
      if (session) $('rsHotSeatFocus').value = session.focus;
      status(); render();
    }
    function open() {
      const script = api.current();
      if (!script?.cards?.length) { alert('Select an imported script first.'); return; }
      returnFocus = document.activeElement; scriptId = script.id; signature = scriptSignature(script);
      const roles = [...new Set(script.cards.map(speaker))];
      $('rsHotSeatCharacter').replaceChildren(...roles.map(role => new Option(role, role)));
      $('rsHotSeatCharacter').value = roles.includes(script.selectedRole) ? script.selectedRole : roles[0];
      $('rsHotSeatFocus').value = 'character'; $('rsHotSeatScript').textContent = script.title || 'Current script';
      $('rsHotSeatHistoryPanel').open = false; loadCharacter();
      if (!dialog.open) dialog.showModal();
      $('rsHotSeatTitle').focus({ preventScroll: true });
      if (typeof stopReadAll === 'function') stopReadAll();
      if (typeof stopPartner === 'function') stopPartner();
      document.dispatchEvent(new Event('rs-stop-playback'));
    }
    async function question(action) {
      if (busy) return;
      const script = currentScript();
      if (!script) { status('The script has changed. Close Hot Seat and reopen it.', true); return; }
      clearTimeout(draftTimer); draftTimer = null;
      const next = action === 'start' ? { focus: $('rsHotSeatFocus').value, signature, draft: '', finished: false, turns: [] } : clone(session);
      if (!next || (action !== 'start' && next.signature !== signature)) return;
      if (action !== 'start') {
        const answer = $('rsHotSeatAnswer').value.trim();
        if (action === 'answer' && !answer) { status('Answer in character, or choose Skip question.'); $('rsHotSeatAnswer').focus(); return; }
        if (!flushDraft()) return;
        const last = next.turns.at(-1); last.answer = action === 'skip' ? '' : answer; last.skipped = action === 'skip'; next.draft = '';
        if (next.turns.length >= maxTurns) {
          next.finished = true;
          if (persist(next)) { session = next; render(); $('rsHotSeatHistoryPanel').open = true; status('Interview saved. Keep any useful answers in your character notebook.'); }
          return;
        }
      }
      const request = ++requestId, requestedCharacter = character;
      controller = new AbortController(); const activeController = controller;
      const timeout = setTimeout(() => activeController.abort(), 35000);
      setBusy(true); status(action === 'start' ? 'Preparing your first question…' : 'Thinking about your answer…');
      const notebook = own(script.actorTools?.characters, character) || {};
      try {
        const response = await fetch('/.netlify/functions/character-hot-seat', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: activeController.signal,
          body: JSON.stringify({ title: script.title, character, focus: next.focus,
            cards: script.cards.map(card => ({ character: speaker(card), line: card.line })),
            notebook: Object.entries(notebook).map(([label, text]) => `${label}: ${text}`).join('\n'),
            history: next.turns.map(turn => ({ question: turn.question, answer: turn.answer, skipped: turn.skipped })) })
        });
        const result = await response.json().catch(() => ({}));
        if (request !== requestId || requestedCharacter !== character || !currentScript() || !dialog.open) return;
        if (!response.ok) throw Object.assign(new Error(response.status === 404 ? 'Use the live browser app for Character Hot Seat. Your scripts are saved separately on each site.' : result.error || 'The next question could not be loaded. Please try again.'), { liveApp: response.status === 404 });
        if (typeof result.question !== 'string' || !result.question.trim() || result.question.length > 600 || typeof result.reflection !== 'string' ||
          !['script', 'exploration'].includes(result.basis)) throw new Error('The AI returned an incomplete question. Please try again.');
        next.turns.push({ question: result.question, reflection: result.reflection, basis: result.basis, evidence: result.evidence || null, answer: null, skipped: false, kept: false });
        session = next; choosingNew = false;
        const saved = persist(next); render();
        if (saved) status('Answer as your character.');
        $('rsHotSeatQuestion').focus?.({ preventScroll: true });
      } catch (error) {
        if (request !== requestId) return;
        status(error.name === 'AbortError' ? 'The question took too long. Your answer is still here; please try again.' : error.message || 'Hot Seat could not connect. Please try again.', true);
        $('rsHotSeatLiveApp').hidden = !error.liveApp;
      } finally {
        clearTimeout(timeout);
        if (request === requestId) { controller = null; setBusy(false); $('rsHotSeatFocus').disabled = !!session && session.signature === signature && !choosingNew; }
      }
    }
    window.rsOpenHotSeat = open;
    $('rsHotSeatClose').onclick = () => close();
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    dialog.addEventListener('keydown', event => event.stopPropagation());
    $('rsHotSeatCharacter').onchange = () => { if (!flushDraft()) { $('rsHotSeatCharacter').value = character; return; } cancel(); loadCharacter(); };
    $('rsHotSeatStart').onclick = () => {
      if (session && !confirm('Start a new interview for this character? Answers already kept in the notebook will stay there.')) return;
      return question('start');
    };
    $('rsHotSeatSend').onclick = () => question('answer');
    $('rsHotSeatSkip').onclick = () => {
      if ($('rsHotSeatAnswer').value.trim() && !confirm('Skip this question and discard the answer you have typed?')) return;
      return question('skip');
    };
    $('rsHotSeatCancel').onclick = () => cancel('Request cancelled. Your answer is still here.');
    $('rsHotSeatAnswer').addEventListener('input', () => {
      if (!session) return; session.draft = $('rsHotSeatAnswer').value;
      clearTimeout(draftTimer); draftTimer = setTimeout(flushDraft, 300);
    });
    $('rsHotSeatFinish').onclick = () => {
      if (busy || !session) return;
      const answer = $('rsHotSeatAnswer').value.trim(), next = clone(session);
      if (answer) next.turns.at(-1).answer = answer;
      next.finished = true; next.draft = '';
      clearTimeout(draftTimer); draftTimer = null;
      if (persist(next)) { session = next; render(); $('rsHotSeatHistoryPanel').open = true; status('Interview saved. You can keep useful answers below.'); }
    };
    $('rsHotSeatNew').onclick = () => {
      if (busy || !session || !flushDraft()) return;
      // Retain the previous interview until the replacement question is ready.
      choosingNew = true;
      $('rsHotSeatWelcome').hidden = false; $('rsHotSeatCurrent').hidden = true;
      $('rsHotSeatComplete').hidden = true; $('rsHotSeatSessionActions').hidden = true;
      $('rsHotSeatWelcomeText').textContent = 'Choose an interview focus, then start when you are ready.';
      $('rsHotSeatFocus').disabled = false;
    };
    const menu = $('llMoreMenu');
    if (menu) {
      const button = document.createElement('button'); button.type = 'button'; button.textContent = 'Character Hot Seat';
      button.onclick = () => { menu.hidden = true; $('llMoreButton')?.setAttribute('aria-expanded', 'false'); open(); };
      menu.append(button);
    }
    document.addEventListener('rs-script-changing', () => { if (dialog.open) close(true); });
    document.addEventListener('rs-cards-edited', () => { if (dialog.open) close(true); });
    window.addEventListener('pagehide', () => { if (dialog.open) { flushDraft(); cancel(); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
