/* Decorative icons never change control text, listeners or stored script data. */
(() => {
  'use strict';
  const tileSelector = '.ll-v12-tile, .rs-feature-tile, .rs-workspace-tile, .rs-technique-tile, .ll-import-method';
  const icons = new Map([
    ['Scripts', 'scripts'], ['Prepare', 'edit'], ['Rehearse', 'masks'],
    ['Self-Tape', 'camera'], ['Self-Tape Studio', 'camera'], ['Settings', 'settings'],
    ['Techniques', 'spark'], ['Techniques & practice', 'spark'], ['Explore techniques', 'spark'],
    ['Learn my lines', 'book'], ['Scene Partner', 'partner'], ['Listen to the script', 'headphones'],
    ['Rehearsal mode', 'masks'], ['Learning tools', 'book'], ['Paste script', 'text'],
    ['Listen to script', 'headphones'], ['Explore delivery', 'masks'],
    ['Vocal warm-up', 'wave'], ['Improv Studio', 'improv'], ['Physical Character Lab', 'movement'],
    ['Four Ws', 'compass'], ['Meisner Practice', 'partner'], ['Ken Rea’s Text Work', 'text'],
    ['Uta Hagen', 'person'], ['Practical exercises', 'movement'], ['Character workbook', 'notebook'],
    ['AI scene coach', 'spark'], ['Two minutes of everyday life', 'person'],
    ['The moment before', 'compass'], ['Discover it afresh', 'eye'],
    ['Character notebook', 'notebook'], ['Character Hot Seat', 'chat'], ['Line Stitch', 'stitch'],
    ['Director’s Challenge', 'masks'], ['Edit script', 'edit'], ['Edit cards', 'cards'],
    ['Add AI notes', 'spark'], ['Edit acting notes', 'notebook'], ['Script & cards', 'scripts'],
    ['Acting notes', 'notebook'], ['Character', 'person'], ['Device voices', 'volume'],
    ['AI voices', 'spark'], ['Character voices', 'volume'], ['AI character voices', 'spark'],
    ['Accessibility & appearance', 'access'], ['Send feedback', 'chat'],
    ['Back up & restore scripts', 'backup'], ['Import Script', 'upload'],
    ['Document', 'document'], ['Word or PDF', 'document'], ['Script pictures', 'photo'],
    ['Handwritten script', 'edit'], ['Paste text', 'text'], ['Home', 'home'],
    ['Script actions', 'folder'], ['Options', 'settings'], ['Partner repetition', 'partner'],
    ['Solo listening', 'headphones'], ['Surprise me', 'improv'], ['Set my own scene', 'edit'],
    ['Needs practice', 'flag'], ['Learnt', 'check'], ['More', 'more'], ['Review', 'film'],
    ['Read', 'book'], ['First letters', 'text'], ['Whole scene', 'scripts'],
    ['My lines', 'person'], ['Cue practice', 'chat'], ['Duplicate', 'copy'],
    ['Thought changes', 'text'], ['Key words', 'text'], ['Objectives', 'compass'],
    ['Point of concentration', 'eye'], ['Initiative', 'play'], ['Inner mantras', 'chat'],
    ['Over to you', 'person'], ['Give me a nudge', 'spark'],
    ['Set the details myself', 'edit'], ['Scene reminder', 'document'],
    ['Relationship and physical activity', 'partner'], ['How this works', 'book'],
    ['Rehearsal & Learning', 'book'], ['Scene partner & listening', 'headphones'],
    ['Read handwritten pages', 'edit'], ['Read script pictures', 'photo'],
    ['Your interview', 'chat'], ['Earlier words', 'text'], ['Later words', 'text'],
    ['Practise again', 'repeat'], ['Saved trouble spots', 'flag'], ['One action for whole line', 'text']
  ]);

  function iconFor(label) {
    if (icons.has(label)) return icons.get(label);
    if (/^acting notes\b/i.test(label)) return 'notebook';
    if (/^shuffle\b/i.test(label)) return 'shuffle';
    if (/^cue(?::|\s)/i.test(label)) return 'chat';
    if (/full screen|performance mode/i.test(label)) return 'expand';
    if (/^(next|skip)\b/i.test(label)) return 'skip';
    if (/^(cancel|close|dismiss|hide)\b/i.test(label)) return 'close';
    if (/^(back(?! up)|return)\b/i.test(label)) return 'document';
    if (/^previous\b/i.test(label)) return 'cards';
    if (/stitch/i.test(label)) return 'stitch';
    if (/→/.test(label)) return 'partner';
    if (/^\d+\./.test(label)) return 'text';
    if (/^about\b|^help\b/i.test(label)) return 'book';
    if (/^pause\b/i.test(label)) return 'pause';
    if (/stop|reset/i.test(label)) return 'stop';
    if (/^(start|resume|continue|rehearse|play)\b/i.test(label)) return 'play';
    if (/^(save|keep|use (this|section))\b/i.test(label)) return 'check';
    if (/^(answer|send|submit)\b/i.test(label)) return 'chat';
    if (/^(clear|discard)\b/i.test(label)) return 'trash';
    if (/^(delete|remove)\b/i.test(label)) return 'trash';
    if (/^(import|upload|add (a |new )?script)/i.test(label)) return 'upload';
    if (/download|export/i.test(label)) return 'download';
    if (/back up|restore|backup/i.test(label)) return 'backup';
    if (/rename|^edit\b/i.test(label)) return 'edit';
    if (/^(add|split|join|merge|stitch)\b/i.test(label)) return 'edit';
    if (/^(undo|redo)\b/i.test(label)) return 'repeat';
    if (/^(show|view|preview)\b/i.test(label)) return 'eye';
    if (/^(choose|change) (a )?script|script library|scripts.*imports/i.test(label)) return 'scripts';
    if (/^(choose|change|practise) (a )?section|whole script/i.test(label)) return 'section';
    if (/^change script|update script/i.test(label)) return 'scripts';
    if (/needs practice|flagged|tricky lines/i.test(label)) return 'flag';
    if (/audition/i.test(label)) return 'calendar';
    if (/^(change|choose|select)\b|^prepare.*audio/i.test(label)) return 'settings';
    if (/^(record|speak|dictate)\b|hands-free/i.test(label)) return 'mic';
    if (/^(hear|listen|repeat (spoken|instructions))\b|spoken guide|voice/i.test(label)) return 'volume';
    if (/prompt|show words|reveal/i.test(label)) return 'eye';
    if (/^repeat|^another|^try another|^new (scene|interview)|restart/i.test(label)) return 'repeat';
    if (/^finish|complete/i.test(label)) return 'check';
    if (/\bAI\b|generate|develop my scene/i.test(label)) return 'spark';
    if (/text work/i.test(label)) return 'text';
    if (/^swap/i.test(label)) return 'partner';
    if (/notebook|notes|discoveries/i.test(label)) return 'notebook';
    if (/dialogue|passage|cards|scene beat/i.test(label)) return 'text';
    if (/relationship|character/i.test(label)) return 'person';
    return 'more';
  }

  function decorate(control) {
    if (control.matches('.ll-v12-help-btn, .studio-help, .ll-rename-icon, .ll-tester-hidden, .st-tapzones button') ||
        (control.querySelector('svg') && !control.querySelector('.ll-v12-icon, .ll-import-icon'))) return;
    const label = (control.querySelector('strong')?.textContent || control.textContent).replace(/\s+/g, ' ').trim();
    if (!/[\p{L}\p{N}]/u.test(label)) return;
    // Retain the stage's existing status symbols without adding a second icon.
    if (!control.matches(tileSelector) && /^[^\p{L}\p{N}]/u.test(label)) {
      delete control.dataset.rsIcon;
      return;
    }
    const icon = control.matches('.ll-home-tip > summary') ? 'spark'
      : control.matches('.rs-select-script') ? 'scripts'
      : control.matches('.ll-ai-character-name') ? 'person' : iconFor(label);
    if (icon) {
      if (control.dataset.rsIcon !== icon) control.dataset.rsIcon = icon;
      if (control.matches(tileSelector) || control.closest('.rs-workspace-home-actions')) control.dataset.rsIconTile = 'true';
    } else {
      delete control.dataset.rsIcon;
      delete control.dataset.rsIconTile;
    }
  }

  function decorateTree(root) {
    if (!(root instanceof Element)) return;
    if (root.matches('button, summary')) decorate(root);
    root.querySelectorAll('button, summary').forEach(decorate);
  }

  function init() {
    if (!document.documentElement.classList.contains('rs-workspace-ready')) return;
    const hero = document.querySelector('#ll-v12-dashboard .ll-v12-hero');
    if (hero && !hero.querySelector('.rs-home-welcome')) {
      const welcome = document.createElement('p');
      welcome.className = 'rs-home-welcome';
      welcome.textContent = 'Make the scene your own.';
      hero.append(welcome);
    }
    decorateTree(document.body);
    document.documentElement.classList.add('rs-icons-ready');
    // Update only changed subtrees, including rebuilt script menus and pause labels.
    const pending = new Set();
    let frame = 0;
    const flush = () => {
      frame = 0;
      for (const root of pending) if (root.isConnected) decorateTree(root);
      pending.clear();
    };
    new MutationObserver(records => {
      for (const record of records) {
        const parent = record.target.nodeType === Node.ELEMENT_NODE ? record.target : record.target.parentElement;
        const control = parent?.closest('button, summary');
        if (control) pending.add(control);
        for (const node of record.addedNodes || []) if (node.nodeType === Node.ELEMENT_NODE) pending.add(node);
      }
      if (pending.size && !frame) frame = requestAnimationFrame(flush);
    }).observe(document.body, { childList: true, characterData: true, subtree: true });
  }
  if (document.readyState === 'complete') init();
  else window.addEventListener('load', () => setTimeout(init, 0), { once: true });
})();
