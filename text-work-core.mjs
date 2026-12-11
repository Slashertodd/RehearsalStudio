// Original rehearsal exercises inspired by themes in Ken Rea's public course outline.
export const methods = [
  { id: 'thoughts', name: 'Thought changes', idea: 'Find where one idea gives way to another.',
    steps: ['Read the passage to an imagined listener.', 'Mark a slash where your thinking changes; a sentence may contain several thoughts.', 'Try it again, letting each new idea reach the listener.'], prompt: 'Where does your thinking change?' },
  { id: 'words', name: 'Key words', idea: 'Discover which words carry the meaning for your listener.',
    steps: ['Choose one or two important words in each thought.', 'Speak to make those words matter, without simply making them louder.', 'Choose different words and notice how the meaning changes.'], prompt: 'Which words matter, and why?' },
  { id: 'objectives', name: 'Objectives', idea: 'Explore what you want the other person to do.',
    steps: ['Finish: I want you to… Choose something the listener could do.', 'Say the passage while trying to achieve that response.', 'Try a different want with the same words.'], prompt: 'What do you want from the listener?' },
  { id: 'concentration', name: 'Point of concentration', idea: 'Experiment with a specific focus beneath the spoken words.',
    steps: ['Choose one concrete detail to hold in mind about this moment.', 'Say the words while keeping that detail present and attending to the listener.', 'Change the detail and compare what happens.'], prompt: 'What specific detail holds your attention?' },
  { id: 'initiative', name: 'Initiative', idea: 'Explore who moves the exchange forward, and when that changes.',
    steps: ['Find a moment when you try to steer the listener.', 'Try the passage while you lead; then allow their response to change your next move.', 'For a monologue, imagine a reaction that makes you take a new approach.'], prompt: 'Where do you lead, yield or change approach?' },
  { id: 'mantras', name: 'Inner mantras', idea: 'Try a short private phrase as an acting choice.',
    steps: ['Choose a brief phrase such as Please stay, held silently beneath the dialogue.', 'Keep the scripted words unchanged and address the listener.', 'Try a contrasting phrase and keep whichever opens up the scene.'], prompt: 'What private phrase will you try?' }
];
export const method = id => methods.find(item => item.id === id);
export const speaker = card => String(card?.character || card?.speaker || 'Sherlock').trim() || 'Sherlock';
export const roles = script => [...new Set((script?.cards || []).filter(card => typeof card?.line === 'string' && card.line.trim()).map(speaker))];
export function signature(script) {
  const text = JSON.stringify([script?.id, (script?.cards || []).map(card => [speaker(card), card.line])]);
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(16) + ':' + text.length;
}
export function passage({ script, character, start = 0, count = 3, text = '' }) {
  if (!script) {
    if (typeof text !== 'string' || !text.trim()) throw Error('Enter a passage to practise.');
    if (text.length > 12000) throw Error('Keep your own passage within 12,000 characters.');
    const role = String(character || 'Speaker').trim() || 'Speaker';
    if (role.length > 150) throw Error('Keep the character name within 150 characters.');
    return { scriptId: null, title: 'My own passage', character: role, cards: [{ card: 1, character: role, line: text.trim() }] };
  }
  if (!roles(script).includes(character)) throw Error('Choose a character from the active script.');
  if (!Number.isInteger(start) || start < 0 || start >= script.cards.length || ![1, 3, 6].includes(count)) throw Error('Choose a starting card and passage length.');
  const cards = script.cards.slice(start, start + count).map((card, index) => ({ card: start + index + 1, character: speaker(card), line: card.line }));
  if (cards.some(card => typeof card.line !== 'string' || !card.line.trim()) || !cards.some(card => card.character === character)) throw Error('Choose a passage containing your character.');
  if (cards.reduce((sum, card) => sum + card.line.length, 0) > 18000) throw Error('Choose a shorter passage for this exercise.');
  return { scriptId: script.id, signature: signature(script), title: script.title || 'Untitled script', character, cards };
}
export function validateResult(result, cards, character) {
  const bounded = (text, max) => typeof text === 'string' && !!text.trim() && text.length <= max;
  if (!result || !bounded(result.summary, 900) || !bounded(result.comparison, 900) || !Array.isArray(result.units) || !result.units.length || result.units.length > 6) throw Error('The AI returned an incomplete exercise. Please try again.');
  const units = result.units.map(unit => {
    const source = Number.isInteger(unit?.card) && cards.find(card => card.card === unit.card && card.character === character);
    if (!source || !bounded(unit.quote, 300) || !source.line.includes(unit.quote) || !bounded(unit.choice, 700) || !bounded(unit.practice, 700) ||
      !Array.isArray(unit.keyWords) || unit.keyWords.length > 4 || unit.keyWords.some(word => !bounded(word, 60) || !unit.quote.includes(word))) throw Error('The AI could not match its suggestions to the passage. Please try again.');
    return { card: unit.card, quote: unit.quote, choice: unit.choice, practice: unit.practice, keyWords: [...new Set(unit.keyWords)] };
  });
  return { summary: result.summary.trim(), units, comparison: result.comparison.trim() };
}
export function noteEntry(source, focus, choice, reflection) {
  if (!method(focus)) throw Error('Choose a text work exercise.');
  if (!choice.trim() && !reflection.trim()) throw Error('Write a choice or discovery before saving.');
  if (choice.length > 2000 || reflection.length > 2000) throw Error('Keep each note within 2,000 characters.');
  return ['Text Work — ' + method(focus).name + ' (acting choice)',
    'Character: ' + source.character,
    source.scriptId ? 'Passage: cards ' + source.cards[0].card + '–' + source.cards.at(-1).card : 'Passage: ' + source.cards[0].line.slice(0, 180),
    choice.trim() && 'My choice: ' + choice.trim(), reflection.trim() && 'My discovery: ' + reflection.trim()].filter(Boolean).join('\n');
}
export function withNotebookEntry(tools, character, entry) {
  const next = structuredClone(tools || {});
  const characters = { ...next.characters };
  const previous = Object.hasOwn(characters, character) && characters[character] && typeof characters[character] === 'object' ? characters[character] : {};
  const notes = String(previous.notes || '');
  if (notes.length + entry.length + 2 > 30000) throw Error('This character notebook is full. Shorten its notes before saving.');
  Object.defineProperty(characters, character, { value: { ...previous, notes: [notes, entry].filter(Boolean).join('\n\n') }, enumerable: true, configurable: true, writable: true });
  next.characters = characters;
  return next;
}
