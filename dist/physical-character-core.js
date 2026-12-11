/* Original guided exercises based on Rudolf Laban's Eight Effort Actions. */
(() => {
  'use strict';
  const shared = window.rsVocalWarmupCore;
  const efforts = [
    { id: 'glide', name: 'Gliding', weight: 'Light', space: 'Direct', time: 'Sustained', cue: 'Let one hand travel smoothly towards a clear point, as if easing a letter across a table. Keep the movement light and unhurried.' },
    { id: 'press', name: 'Pressing', weight: 'Strong', space: 'Direct', time: 'Sustained', cue: 'Move towards a clear point with steady, firm intention, as if slowly pushing open an imaginary heavy door. Explore resistance without straining.' },
    { id: 'float', name: 'Floating', weight: 'Light', space: 'Indirect', time: 'Sustained', cue: 'Let a light movement drift between several points, as if your hand were carried by a gentle current. Allow the route to change without hurrying.' },
    { id: 'wring', name: 'Wringing', weight: 'Strong', space: 'Indirect', time: 'Sustained', cue: 'Explore a slow, firm twisting movement through your hands, as if turning a soft cloth in different directions. Keep your joints easy and let your focus travel.' },
    { id: 'dab', name: 'Dabbing', weight: 'Light', space: 'Direct', time: 'Quick', cue: 'Make a few small, light, precise touches towards separate points, as if checking spots on a map. Let each action be brief and clearly directed.' },
    { id: 'punch', name: 'Punching / thrusting', weight: 'Strong', space: 'Direct', time: 'Quick', cue: 'Try a small, brief hand gesture towards one clear point, with firm intention and a definite finish. The name describes its quality; explore it through a simple everyday gesture.' },
    { id: 'flick', name: 'Flicking', weight: 'Light', space: 'Indirect', time: 'Quick', cue: 'Try small, light movements that dart away in changing directions, as if brushing away a tiny speck. Let your attention move with them.' },
    { id: 'slash', name: 'Slashing', weight: 'Strong', space: 'Indirect', time: 'Quick', cue: 'Explore brief, firm sweeping gestures in changing directions. Keep them small, allowing a clear burst of intention and then a release.' }
  ];
  const effort = id => efforts.find(item => item.id === id);
  const quality = item => `${item.weight.toLowerCase()}, ${item.space.toLowerCase()} and ${item.time.toLowerCase()}`;
  const speaker = card => String(card?.character || card?.speaker || 'Sherlock').trim() || 'Sherlock';
  function passages(script, character) {
    return (script?.cards || []).flatMap((card, index) => typeof card?.line === 'string' && card.line.trim() && speaker(card) === character ? [{ index, text: card.line }] : []);
  }
  function buildPlan({ first = 'glide', second = 'press', script = null, character = '', card = 0, role = '', line = '' } = {}) {
    const a = effort(first), b = effort(second);
    if (!a || !b || a.id === b.id) throw new Error('Choose two different Laban efforts to compare.');
    const selected = script ? passages(script, character).find(item => item.index === Number(card)) : null;
    if (script && !selected) throw new Error('Choose a passage for your character before starting.');
    const text = selected ? shared.excerpt(selected.text, 50) : String(line).trim() || 'I thought you might come back.';
    const source = selected ? { scriptId: script.id, title: script.title || 'Untitled script', character, card: selected.index + 1, excerpt: text !== selected.text.trim() } : null;
    const stages = [
      { title: 'Find your starting point', duration: 45, cues: [
        { at: 0, text: 'Choose an imagined person and something you want from them. Sit or stand comfortably. Make a simple entrance or greeting, then say your practice words in your usual way.' },
        { at: 24, text: 'Notice your habitual pace, focus and gestures. Keep the same person, intention and words throughout the next experiments.' }
      ] },
      ...[a, b].map(item => ({ title: `Explore ${item.name.toLowerCase()}`, duration: 60, effortId: item.id, cues: [
        { at: 0, text: `Laban's ${item.name.toLowerCase()} effort is ${quality(item)}. ${item.cue}` },
        { at: 28, text: `Now say your practice words while keeping this ${item.name.toLowerCase()} quality. Let it influence your timing and delivery without forcing your voice.` }
      ] })),
      { title: 'Compare the two', duration: 60, cues: [
        { at: 0, text: `Return to ${a.name.toLowerCase()}: ${quality(a)}. Repeat the same simple action and practice words. Notice what happens to your relationship with the imagined person.` },
        { at: 30, text: `Now switch to ${b.name.toLowerCase()}: ${quality(b)}. Keep your words and intention the same. What changes in how you approach the person?` }
      ] },
      { title: 'Make it subtle', duration: 75, cues: [
        { at: 0, text: 'Choose whichever quality gave you something useful. Reduce the visible movement, keeping a trace of its weight, direction and timing. Let it live in an ordinary gesture.' },
        { at: 30, text: 'Say the words again, with your attention on the other person. See how little movement you need to keep the discovery alive.' },
        { at: 55, text: 'Try one final natural run. Keep only what serves this character and moment. Afterwards, write down one thing you would like to explore again.' }
      ] }
    ];
    let start = 0;
    stages.forEach(stage => { stage.start = start; start += stage.duration; });
    return { stages, duration: start, first: a.id, second: b.id, text, source, role: source?.character || String(role).trim() || 'Standalone character' };
  }
  function notebookEntry(plan, text, chosen = '') {
    const note = String(text).trim();
    if (!note) throw new Error('Write a discovery before saving.');
    if (note.length > 2000) throw new Error('Keep your discovery within 2,000 characters.');
    return `Physical Character Lab — based on Rudolf Laban’s Eight Effort Actions\nExplored: ${effort(plan.first).name} and ${effort(plan.second).name}\nKeep exploring: ${effort(chosen)?.name || 'A combination / undecided'}\nMy discovery: ${note}`;
  }
  function appendNotebook(tools, character, entry) {
    const next = structuredClone(tools || {});
    next.characters = Object.assign(Object.create(null), next.characters || {});
    const previous = Object.hasOwn(next.characters, character) ? next.characters[character] : {};
    const book = { ...(previous || {}) };
    const notes = [typeof book.notes === 'string' ? book.notes : '', entry].filter(Boolean).join('\n\n');
    if (notes.length > 30000) throw new Error('This character’s notebook is full. Shorten Other character notes before saving another discovery.');
    book.notes = notes; next.characters[character] = book;
    return next;
  }
  window.rsPhysicalCharacterCore = { efforts, effort, quality, passages, buildPlan, notebookEntry, appendNotebook,
    characters: shared.characters, Clock: shared.Clock, formatTime: shared.formatTime };
})();
