/* Navigation only: reuse live controls and existing per-script data stores. */
(() => {
  function init() {
    const $ = id => document.getElementById(id), nav = window.rsWorkspaceNavigation;
    if (!nav || $('rsWorkspaceContext')) return;
    const shell = $('ll-v12-shell'), dashboard = $('ll-v12-dashboard');
    const learning = $('ll-v12-learning'), prepare = $('rs-script-studio');
    const originalTiles = [...dashboard.querySelector('.ll-v12-tiles').children];
    const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
    const button = (text, action, parent, cls = '') => { const b = make('button', cls, text); b.type = 'button'; b.onclick = action; parent?.append(b); return b; };
    const current = () => window.rsScriptTools.current();
    let prepareTab = 'script', voiceTab = 'device';
    function openPrepare() {
      const row = document.querySelector('#llSavedScriptsList .ll-current-script');
      if (!row?.rsStudioMenu) { nav.open('scripts'); return; }
      document.dispatchEvent(new CustomEvent('rs-open-script-studio', { detail: { title: row.rsScriptTitle, menu: row.rsStudioMenu } }));
    }
    function pane(key, title, intro) {
      const p = make('section', 'll-v12-panel rs-workspace-page'); p.id = 'rsWorkspace-' + key; p.hidden = true;
      const head = make('div', 'll-v12-panel-head');
      button('Back', () => nav.back(), head, 'll-v12-back');
      const h = make('h2', '', title); h.tabIndex = -1; head.append(h);
      button('Home', () => nav.home(), head, 'll-v12-home'); p.append(head);
      if (intro) p.append(make('p', 'rs-workspace-intro', intro));
      nav.register(key, p); return p;
    }
    function tile(text, description, action, parent) {
      const b = button('', action, parent, 'rs-workspace-tile'); b.append(make('strong', '', text), make('small', '', description)); return b;
    }
    function section(parent, title) { const s = make('section', 'rs-workspace-section'); s.append(make('h3', '', title)); parent.append(s); return s; }
    function tabs(parent, entries, select) {
      const row = make('div', 'rs-workspace-tabs'); row.setAttribute('role', 'group');
      for (const [key, label] of entries) { const b = button(label, () => select(key), row); b.dataset.workspaceTab = key; }
      parent.append(row); return row;
    }

    const context = make('div', 'rs-workspace-context'); context.id = 'rsWorkspaceContext';
    const contextTitle = make('span'); button('Change script', () => nav.open('scripts'), context); context.prepend(contextTitle);
    context.hidden = true;
    shell.append(context);

    // Home is the active script workspace; general practice remains script-optional.
    dashboard.querySelector('.ll-v12-resume > strong').textContent = 'Active script';
    const homeActions = make('div', 'rs-workspace-home-actions');
    const prepareHome = button('Prepare', openPrepare, homeActions);
    const rehearseHome = button('Rehearse', () => nav.open('learning'), homeActions);
    const tapeHome = button('Self-Tape', () => $('stOpen').click(), homeActions);
    dashboard.querySelector('.ll-v12-resume').append(homeActions);
    const homeRole = make('p', 'rs-workspace-role'); homeRole.id = 'rsWorkspaceHomeRole'; $('ll-v12-current').after(homeRole);
    const emptyHome = make('div', 'rs-workspace-empty'); emptyHome.id = 'rsWorkspaceEmpty';
    emptyHome.append(make('h2', '', 'Start with a script'), make('p', '', 'Import a script, check the cards, then prepare and rehearse. You can also explore techniques and practice without one.'));
    button('Import a script', () => $('importBtn').click(), emptyHome, 'primary'); dashboard.querySelector('.ll-v12-resume').after(emptyHome);
    const techniquesList = $('ll-v12-techniques').querySelector('.rs-techniques-list');
    const practiceTiles = [];
    for (const t of originalTiles) {
      const label = t.querySelector('strong')?.textContent || '';
      if (['Scripts', 'Settings'].includes(label)) continue;
      if (label === 'Techniques') { t.querySelector('strong').textContent = 'Techniques & practice'; continue; }
      if (['Vocal warm-up', 'Improv Studio'].includes(label)) {
        t.classList.add('rs-technique-tile');
        t.append(make('small', '', label === 'Vocal warm-up' ? 'A guided ten-minute routine, with or without a script' : 'Set a scene and practise solo or with an AI partner'));
        practiceTiles.push(t); continue;
      }
      t.hidden = true;
    }
    $('ll-v12-techniques').querySelector('h2').textContent = 'Techniques & practice';
    $('ll-v12-techniques').querySelector('.rs-techniques-intro').textContent = 'Warm up, improvise or explore your character. Choose a practice to begin.';
    const hotSeatTile = tile('Character Hot Seat', 'Answer an AI interviewer as your active script’s character', () => window.rsOpenHotSeat?.());
    hotSeatTile.id = 'rsHotSeatTechniqueTile'; hotSeatTile.className = 'll-v12-tile rs-technique-tile';
    techniquesList.prepend(...practiceTiles, hotSeatTile);

    // The legacy controls keep their IDs, listeners and hidden experimental tools.
    window.rsWorkspaceActive = true;
    window.rsLegacyVoiceObserver?.disconnect();
    const fields = learning.querySelector('.settings-fields'), aids = learning.querySelector('.settings-buttons');
    const start = learning.querySelector('.ll-v12-start');
    const partnerTile = $('rsPartnerTile'), stitchTile = $('rsStitchTile'), sectionTile = $('rsSectionOptions');
    const directorTile = [...learning.querySelectorAll('.ll-rehearsal-tile')].find(n => n.textContent.includes('Director’s Challenge'));
    const parking = make('div'); parking.id = 'rsLegacyRehearsal'; parking.hidden = true; shell.append(parking);
    const learnPage = pane('learnLines', 'Learn my lines', 'Choose your character, passage and memory aids, then start your card rehearsal.');
    const scope = section(learnPage, 'What to rehearse'); scope.append(fields);
    const scopeActions = make('div', 'rs-workspace-actions'); scope.append(scopeActions);
    scopeActions.append(sectionTile); sectionTile.className = 'rs-workspace-secondary'; sectionTile.innerHTML = 'Choose a section';
    sectionTile.onclick = () => window.rsOpenTool('section', { onSelect: () => nav.open('learnLines') });
    const clearSection = button('Use whole script', () => { $('rsSectionBar').querySelectorAll('button')[1]?.click(); refresh(); }, scopeActions);
    const selection = make('p', 'rs-workspace-summary'); selection.id = 'rsWorkspaceSelection'; scope.append(selection);
    section(learnPage, 'Help on the cards').append(aids);
    const memory = section(learnPage, 'Work on a trouble spot'); memory.append(stitchTile);
    start.textContent = 'Start card rehearsal'; learnPage.append(start);

    const listenPage = pane('listen', 'Voices & listening', 'Set the voices for this script, listen to the dialogue, or return to Scene Partner to rehearse.');
    const voicePanels = { device: make('div', 'rs-workspace-voice'), ai: make('div', 'rs-workspace-voice') };
    function chooseVoices(key) {
      voiceTab = key;
      Object.entries(voicePanels).forEach(([k, p]) => { p.hidden = k !== key; });
      voiceTabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.workspaceTab === key)));
    }
    const voiceTabs = tabs(listenPage, [['device', 'Device voices'], ['ai', 'AI voices']], chooseVoices);
    voicePanels.device.append($('llListenVoicePanel'), $('llListenLaunch'));
    voicePanels.ai.append($('llAiVoicePanel'));
    listenPage.append(voicePanels.device, voicePanels.ai); chooseVoices(voiceTab);

    const partnerSetup = $('rsPartnerSetup');
    const partnerActions = make('div', 'rs-workspace-actions');
    button('Change voices / prepare audio', () => { nav.open('listen'); chooseVoices($('rsPartnerVoices').value === 'ai' ? 'ai' : 'device'); }, partnerActions);
    button('Choose a section', () => window.rsOpenTool('section', { onSelect: () => partnerTile.click() }), partnerActions);
    partnerSetup.querySelector('#rsPartnerSection').after(partnerActions);
    const touch = make('details', 'rs-workspace-section'); touch.append(make('summary', '', 'Rehearse by touch with AI voices'));
    touch.append(make('p', '', 'Use the character selected above. This mode rehearses the whole script with prepared AI audio.'));
    const aiRole = $('llAiPartnerRole').closest('label') || $('llAiPartnerRole').parentElement;
    const aiPartner = [...$('llAiVoicePanel').querySelectorAll('button')].find(b => b.textContent.includes('Rehearse with AI scene partner'));
    const touchHint = aiPartner.parentElement.querySelector('small');
    // The existing AI engine reads this select; both engines now use the visible role picker above.
    aiRole.hidden = true;
    touch.append(aiRole, aiPartner); if (touchHint) touch.append(touchHint); partnerSetup.append(touch);
    aiPartner.addEventListener('click', () => { $('llAiPartnerRole').value = $('rsPartnerRole').value; }, true);

    const delivery = pane('delivery', 'Explore delivery', 'Try a different intention, relationship or physical choice with the same dialogue.');
    section(delivery, 'Director’s Challenge').append(directorTile);
    const deliveryActions = make('div', 'rs-workspace-actions'); delivery.append(deliveryActions);
    button('Edit acting notes', () => window.llOpenActingNotes?.(window.rsScriptTools.position()), deliveryActions);
    button('Change character or passage', () => nav.open('learnLines'), deliveryActions);
    button('Start rehearsal', () => $('startRehearsalTop').click(), delivery, 'primary ll-v12-start');
    for (const child of [...learning.children]) if (!child.classList.contains('ll-v12-panel-head')) parking.append(child);
    learning.querySelector('h2').textContent = 'Rehearse';
    learning.append(make('p', 'rs-workspace-intro', 'What would you like to do with your active script?'));
    const activities = make('div', 'rs-workspace-grid'); activities.id = 'rsWorkspaceActivities'; learning.append(activities);
    tile('Learn my lines', 'Read, recall and work on tricky passages', () => nav.open('learnLines'), activities);
    activities.append(partnerTile);
    tile('Listen to the script', 'Device voices or prepared AI audio', () => nav.open('listen'), activities);
    tile('Explore delivery', 'Director’s Challenge and playable choices', () => nav.open('delivery'), activities);

    // Prepare groups the original action buttons; a fresh library render supplies a fresh menu.
    function organisePrepare() {
      const menu = prepare.querySelector('.rs-studio-features'); if (!menu || menu.dataset.organised) return;
      menu.dataset.organised = 'true';
      const originals = [...menu.children]; menu.replaceChildren();
      const groups = { script: make('div', 'rs-workspace-grid'), notes: make('div', 'rs-workspace-grid'), character: make('div', 'rs-workspace-grid') };
      const descriptions = { script: 'Check and edit the dialogue before rehearsal.', notes: 'Add your own notes, or generate AI suggestions and edit them.', character: 'Develop the character and keep useful discoveries in their notebook.' };
      const bodies = {};
      const select = key => {
        prepareTab = key;
        Object.entries(bodies).forEach(([k, p]) => { p.hidden = k !== key; });
        tabRow.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.workspaceTab === key)));
      };
      const tabRow = tabs(menu, [['script', 'Script & cards'], ['notes', 'Acting notes'], ['character', 'Character']], select);
      const actions = make('details', 'rs-workspace-file-actions'); actions.append(make('summary', '', 'Script actions'));
      const files = make('div', 'rs-workspace-grid'); actions.append(files);
      for (const b of originals) {
        const label = b.querySelector('strong')?.textContent || b.textContent;
        (label === 'Edit script' ? groups.script : ['Add AI notes', 'Edit acting notes'].includes(label) ? groups.notes : ['Character notebook', 'Character Hot Seat'].includes(label) ? groups.character : files).append(b);
      }
      button('Four Ws', () => window.rsFourWsTool.open(current()), groups.character, 'rs-feature-tile');
      button('Explore techniques', () => nav.open('techniques'), groups.character, 'rs-feature-tile');
      button('Rename script', () => $('renameScript').click(), files, 'rs-feature-tile');
      for (const [key, group] of Object.entries(groups)) { const body = make('section', 'rs-workspace-prepare-group'); body.append(make('p', '', descriptions[key]), group); bodies[key] = body; menu.append(body); }
      bodies.script.append(actions); select(prepareTab);
      prepare.querySelector('h2').textContent = 'Prepare';
    }
    document.addEventListener('rs-open-script-studio', organisePrepare);
    const prepareNext = make('div', 'rs-workspace-actions');
    button('Rehearse this script', () => $('startRehearsalTop').click(), prepareNext, 'primary');
    button('Self-Tape', () => $('stOpen').click(), prepareNext);
    prepare.append(prepareNext);
    const savedList = $('llSavedScriptsList');
    savedList.addEventListener('click', event => {
      if (event.target.closest('.rs-select-script') || (event.target.closest('.ll-saved-script-row') && !event.target.closest('button'))) queueMicrotask(openPrepare);
    });

    const more = $('llMoreMenu'), controls = [...more.children];
    const menuGroups = {};
    for (const label of ['This card', 'Practice', 'Session', 'Other tools']) {
      const group = make('div', 'rs-workspace-menu-group'); group.append(make('strong', 'rs-workspace-menu-label', label));
      menuGroups[label] = group; more.append(group);
    }
    const stops = make('div', 'rs-workspace-session-stops'); menuGroups.Session.append(stops);
    for (const control of controls) {
      const id = control.id, text = control.textContent;
      const group = ['editActingNotesRehearsal', 'studioListen'].includes(id) ? 'This card'
        : ['rsPractiseFlagged', 'rsSectionMenu', 'rsStitchMenu'].includes(id) || text.includes('Director’s Challenge') ? 'Practice'
        : text.includes('Hot Seat') || text.includes('Vocal warm-up') ? 'Other tools' : 'Session';
      (['studioContinue', 'studioStop', 'stopPartnerStage', 'stopReadAll'].includes(id) ? stops : menuGroups[group]).append(control);
    }

    // Direct camera workspace, keeping camera permission/start explicit.
    for (const b of originalTiles) if (b.querySelector('strong')?.textContent === 'Self-Tape Studio') b.onclick = () => $('stOpen').click();

    function help(title, sections) { return { title, sections }; }
    nav.setHelp('home', help('Your active script — Help', [['Start with a script', 'Open Scripts to import and check a script or choose a saved one. Selecting it opens Prepare.'], ['Your workspace', 'Home shows the active script. Prepare edits its dialogue, notes and character work. Rehearse offers line learning, Scene Partner, listening and delivery exploration. Self-Tape opens the camera workspace. Start rehearsal uses your current card settings.'], ['General practice', 'Techniques & practice contains the technique catalogue, Vocal warm-up and Improv Studio. Standalone exercises do not require an imported script.']]));
    nav.setHelp('scriptStudio', help('Prepare — Help', [['Script & cards', 'Check and edit the script text here. During card rehearsal, use Edit cards to split, join or delete cards, with undo, save and cancel controls.'], ['Acting notes and Character', 'Edit line-by-line beat, emotion, subtext and action notes, with optional AI generation. Character contains your notebook and Hot Seat, plus links to the same technique worksheets.'], ['Script actions', 'Under Script & cards, rename, update a revised script, restore the available previous version, export to Word, set an audition date or delete the script.']]));
    nav.setHelp('learning', help('Rehearse — Help', [['Choose an activity', 'Learn my lines combines character and passage selection with memory aids. Scene Partner speaks the other characters. Listen to the script opens device and AI voice settings and playback. Explore delivery contains Director’s Challenge.'], ['Your selection', 'Use Needs practice consistently for marked cards. Choose a section within line learning or Scene Partner. Settings remain with their existing scripts and tools.']]));
    nav.setHelp('learnLines', help('Learn my lines — Help', [['Set up your cards', 'Choose Whole scene, My lines or Cue practice and your character. Choose a section or the existing Needs practice filter, then select Read, Prompt or First letters. Vanishing Lines, cue visibility, shuffle and acting notes remain available.'], ['Line Stitch', 'Choose the word where you go blank, practise the join, then recall it in the speech. Your saved trouble spots remain with this script.'], ['During rehearsal', 'Use the card arrows and press-and-hold reveal. Mark learnt or Needs practice, edit cards or notes, and open More for additional controls. Performance mode retains its double-tap exit.']]));
    nav.setHelp('listen', help('Voices & listening — Help', [['Device voices', 'Choose and preview available voices per character, then listen to the script. Device voice availability varies by browser.'], ['AI voices', 'Choose voice, accent, personality and delivery, preview, then prepare script audio. Saved audio can be reused or cleared. Generation needs the configured live service.'], ['Scene Partner', 'Return to Scene Partner after preparing voices. Both hands-free rehearsal and the existing touch-based AI partner are available there.']]));
    nav.setHelp('delivery', help('Explore delivery — Help', [['Director’s Challenge', 'Choose an approach, write your own challenge, or use surprise challenges. Saved prompts appear on your character’s cards without changing dialogue.'], ['Start', 'Check the active character and passage, then start rehearsal. Acting notes remain editable.']]));
    nav.setHelp('scripts', help('Scripts — Help', [['Import', 'Choose a document, printed pictures, handwriting or pasted text. Review cards, confirm characters and check excluded text before saving.'], ['Choose your active script', 'Select a script to make it active and open Prepare. Its active label shows the script used by rehearsal and preparation.'], ['Manage scripts', 'Rename, update and delete are retained. Prepare’s Script actions also contains export, audition dates and previous-version restoration where available.']]));

    function refresh() {
      const script = current(), available = !!script?.cards?.length, page = nav.current();
      if (page === 'scriptStudio') {
        const latest = document.querySelector('#llSavedScriptsList .ll-current-script')?.rsStudioMenu;
        if (latest && prepare.querySelector('.rs-studio-features') !== latest) {
          const actionsOpen = !!prepare.querySelector('.rs-workspace-file-actions')?.open;
          prepare.querySelector('.rs-studio-body').replaceChildren(latest);
          prepare.querySelector('.rs-studio-title').textContent = script?.title || '';
          organisePrepare(); prepare.querySelector('.rs-workspace-file-actions').open = actionsOpen;
        }
      }
      // Keep script context inside the relevant page, below its Back / Home header.
      const scriptPages = { scriptStudio: prepare, learning, learnLines: learnPage, listen: listenPage, delivery, scenePartner: $('rsScenePartner') };
      const activePanel = scriptPages[page];
      context.hidden = !activePanel || !available;
      if (activePanel) {
        const heading = activePanel.querySelector('.ll-v12-panel-head');
        if (heading?.nextElementSibling !== context) heading?.after(context);
      }
      contextTitle.textContent = script ? `${script.title} · ${selectedRole || 'Choose a character'}` : '';
      homeRole.textContent = available ? `Your character: ${selectedRole || 'Choose in Rehearse'}` : '';
      emptyHome.hidden = available;
      [prepareHome, rehearseHome, tapeHome].forEach(b => { b.disabled = !available; });
      for (const b of activities.querySelectorAll('button')) b.disabled = !available;
      clearSection.hidden = !rehearsalSection;
      selection.textContent = `${selectedRole || 'No character'} · ${rehearsalSection ? `Cards ${rehearsalSection.start + 1}–${rehearsalSection.end + 1}` : 'Whole script'} · ${order.length} selected cards${practiceOnly ? ' · Needs practice only' : ''}`;
      organisePrepare();
      const flagged = $('rsPractiseFlagged');
      if (flagged) flagged.textContent = practiceOnly ? 'Rehearse all cards' : `Needs practice only (${eligiblePracticeCards().length})`;
      stops.hidden = ['studioStop', 'stopPartnerStage', 'stopReadAll'].every(id => $(id)?.hidden);
      for (const n of document.querySelectorAll('#rsActorBack,#llNotesBack')) if (n.textContent.includes('Script Studio')) n.textContent = 'Back to Prepare';
    }
    const beforeRender = render; render = function () { beforeRender(); refresh(); };
    new MutationObserver(refresh).observe(savedList, { childList: true, subtree: true });
    for (const id of ['studioStop', 'stopPartnerStage', 'stopReadAll']) new MutationObserver(refresh).observe($(id), { attributes: true, attributeFilter: ['hidden'] });
    document.addEventListener('rs-page-shown', refresh);
    document.addEventListener('rs-page-shown', event => { if (event.detail === 'scriptStudio') organisePrepare(); });
    document.documentElement.classList.add('rs-workspace-ready');
    const oldOpenOptions = document.querySelector('#ll-v12-learning > .ll-v12-panel-head .ll-v12-back'); oldOpenOptions.onclick = () => nav.back();
    refresh();
  }
  if (document.readyState === 'complete') init();
  else window.addEventListener('load', () => setTimeout(init, 0), { once: true });
})();
