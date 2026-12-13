// Rehearsal Studio's original practice prompts, informed by Uta Hagen's approach.
export { roles, speaker, signature, passage, withNotebookEntry } from './text-work-core.mjs';

export const fields = [
  { id: 'identity', label: 'Who am I?', help: 'Identity, present state and what matters to this person.' },
  { id: 'circumstances', label: 'What are the circumstances?', help: 'Time, place, surroundings, what just happened and what you expect next.' },
  { id: 'relationships', label: 'What are my relationships?', help: 'Your connection to the people, place and objects in this moment.' },
  { id: 'objective', label: 'What do I want?', help: 'A specific need. What do you want the other person to do?' },
  { id: 'obstacle', label: 'What stands in my way?', help: 'What makes getting what you want difficult, inside or outside you?' },
  { id: 'actions', label: 'What will I do to get it?', help: 'Playable actions to try: reassure, persuade, challenge, conceal or invite.' }
];

export const exercises = [
  { id: 'everyday', name: 'Two minutes of everyday life', idea: 'Notice what you actually do, then recreate it with a clear, simple need.',
    prompt: 'Which activity will you observe and recreate?',
    steps: ['Choose a familiar routine, such as packing your bag to leave. Use real objects and your own familiar space.', 'Do it once in everyday life. Notice where your attention goes, your sequence of actions and what interrupts you.', 'Recreate two minutes of that activity. Let each action serve the need. Afterwards, compare what felt specific and what felt added for an audience.'],
    stages: [{ name: 'Recreate your everyday activity', duration: 120, cue: 'Work towards your simple need with real objects. Attend to the task and let thoughts, hesitations and discoveries arise as they did in your observation.' }] },
  { id: 'before', name: 'The moment before', idea: 'Enter with a past event carrying you into something you need to do now.',
    prompt: 'What happened just before you enter, and what do you need now?',
    steps: ['Choose a simple entrance and task. Establish where you have come from, what just happened and what you need next.', 'Try the same entrance three times with different preceding events: an ordinary journey, welcome news, then a frustrating delay. You can replace these examples.', 'Keep the task and spoken words the same. Notice what changes in your attention, pace and use of objects; keep a choice that serves the scene.'],
    stages: [
      { name: 'Entrance: an ordinary journey', duration: 60, cue: 'Take a moment outside the playing space to establish an ordinary preceding event. Enter and pursue the task. Finish, reset and notice what you actually did.' },
      { name: 'Entrance: welcome news', duration: 60, cue: 'Change only the preceding event: you have just received welcome news. Prepare, enter and do the same task. Notice what changes without deciding how you should look.' },
      { name: 'Entrance: a frustrating delay', duration: 60, cue: 'Try a third preceding event: a delay has made your task more urgent. Prepare, enter and pursue the same need. Compare the attempts and choose what serves your scene.' }
    ] },
  { id: 'discovery', name: 'Discover it afresh', idea: 'Explore discovery in the present even when you know what happens next.',
    prompt: 'What are you looking for, and why do you need it now?',
    steps: ['Recall a real search for a misplaced object, or ask someone to hide a familiar item in a manageable area. Observe the first search.', 'Note where you looked, what drew your attention and what made you change direction. Return the object to its hiding place.', 'Repeat the search. Let each place become a possibility again, without racing towards the location you already know. Compare both attempts.'],
    stages: [
      { name: 'Observe a real search', duration: 120, cue: 'Search for the item. Notice your attention, false leads and the reason for each next action. If you have already observed a real search, use Next stage to begin the recreation.' },
      { name: 'Recreate the discovery', duration: 120, cue: 'Return the object to the same place and recreate the search. Attend to what you need and the possibilities in front of you. Let the discovery happen afresh.' }
    ] }
];
export const exercise = id => exercises.find(item => item.id === id);
const object = value => value && typeof value === 'object' && !Array.isArray(value);
export function workbook(value = {}) {
  if (!object(value)) value = {};
  const answers = Object.fromEntries(fields.map(({ id }) => [id, object(value.answers) && typeof value.answers[id] === 'string' ? value.answers[id].slice(0, 3000) : '']));
  const selected = exercise(value.exercise) ? value.exercise : 'everyday';
  const practices = Object.fromEntries(exercises.map(({ id }) => {
    const note = object(value.practices) && object(value.practices[id]) ? value.practices[id] : {};
    return [id, { choice: typeof note.choice === 'string' ? note.choice.slice(0, 2000) : '', reflection: typeof note.reflection === 'string' ? note.reflection.slice(0, 2000) : '' }];
  }));
  if (typeof value.choice === 'string') practices[selected].choice = value.choice.slice(0, 2000);
  if (typeof value.reflection === 'string') practices[selected].reflection = value.reflection.slice(0, 2000);
  return { answers, exercise: selected, practices, ...practices[selected] };
}
export function readWorkbook(tools, character) {
  const values = tools?.hagenWorkbooks;
  return workbook(object(values) && Object.hasOwn(values, character) ? values[character] : {});
}
export function withWorkbook(tools, character, value) {
  if (typeof character !== 'string' || !character.trim() || character.length > 150) throw Error('Choose a character for your workbook.');
  const next = structuredClone(tools || {}), values = { ...next.hagenWorkbooks };
  Object.defineProperty(values, character, { value: workbook(value), enumerable: true, configurable: true, writable: true });
  next.hagenWorkbooks = values; return next;
}
export function importFourWs(value, four) {
  const next = workbook(value), imported = [];
  if (!object(four)) return { value: next, imported };
  const text = key => typeof four[key] === 'string' ? four[key].trim() : '';
  const source = {
    identity: text('Who'),
    circumstances: [['Place', text('Where')], ['Time and moment before', text('When')], ['Events, wants and obstacles', text('What')], ['Starting point', text('Summary')]].filter(([, words]) => words).map(([label, words]) => label + ': ' + words).join('\n\n')
  };
  for (const [key, words] of Object.entries(source)) if (!next.answers[key].trim() && words) { next.answers[key] = ('From my Four Ws — review evidence and choices:\n' + words).slice(0, 3000); imported.push(key); }
  return { value: next, imported };
}
export function makePlan(id) {
  const item = exercise(id); if (!item) throw Error('Choose a practical exercise.');
  let start = 0;
  const stages = item.stages.map(stage => { const result = { name: stage.name, duration: stage.duration, start, cues: [{ at: 0, text: stage.cue }] }; start += stage.duration; return result; });
  return { id, name: item.name, duration: start, stages };
}
export function notebookEntry(source, value) {
  const data = workbook(value);
  if (!Object.values(data.answers).some(text => text.trim()) && !data.choice.trim() && !data.reflection.trim()) throw Error('Write a workbook answer, practice choice or discovery before keeping a note.');
  return ['Uta Hagen — rehearsal choices (my interpretation)', 'Character: ' + source.character,
    source.scriptId ? 'Passage: cards ' + source.cards[0].card + '–' + source.cards.at(-1).card : 'Standalone practice',
    ...fields.flatMap(({ id, label }) => data.answers[id].trim() ? [label + '\n' + data.answers[id].trim()] : []),
    'Exercise: ' + exercise(data.exercise).name,
    data.choice.trim() && 'My practice choice: ' + data.choice.trim(), data.reflection.trim() && 'My discovery: ' + data.reflection.trim()].filter(Boolean).join('\n\n');
}
export function validateInput(input) {
  const validText = (v, max) => typeof v === 'string' && !!v.trim() && v.length <= max;
  if (!object(input) || !validText(input.character, 150) || !Array.isArray(input.cards) || !input.cards.length || input.cards.length > 6 ||
    input.cards.some(card => !object(card) || !Number.isInteger(card.card) || card.card < 1 || !validText(card.character, 150) || !validText(card.line, 18000)) ||
    input.cards.reduce((sum, card) => sum + card.line.length, 0) > 18000 || new Set(input.cards.map(card => card.card)).size !== input.cards.length || !input.cards.some(card => card.character === input.character)) throw Error('Choose a short passage containing your character.');
  return { title: typeof input.title === 'string' ? input.title.slice(0, 180) : 'Practice passage', character: input.character, cards: input.cards.map(({ card, character, line }) => ({ card, character, line })), workbook: workbook(input.workbook) };
}
export const coachSchema = {
  type: 'object', additionalProperties: false, required: ['evidence', 'objective', 'obstacle', 'actions', 'momentBefore', 'activity', 'questions'],
  properties: {
    evidence: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['card', 'quote'], properties: { card: { type: 'integer' }, quote: { type: 'string' } } } },
    objective: { type: 'string' }, obstacle: { type: 'string' }, actions: { type: 'array', items: { type: 'string' } }, momentBefore: { type: 'string' }, activity: { type: 'string' }, questions: { type: 'array', items: { type: 'string' } }
  }
};
export function validateCoach(result, cards) {
  const text = (v, max) => typeof v === 'string' && !!v.trim() && v.length <= max;
  if (!object(result) || !['objective', 'obstacle', 'momentBefore', 'activity'].every(key => text(result[key], 900)) || !Array.isArray(result.actions) || !result.actions.length || result.actions.length > 3 || result.actions.some(v => !text(v, 400)) ||
    !Array.isArray(result.questions) || result.questions.length > 4 || result.questions.some(v => !text(v, 400)) || !Array.isArray(result.evidence) || !result.evidence.length || result.evidence.length > 4 ||
    result.evidence.some(item => !object(item) || !Number.isInteger(item.card) || !text(item.quote, 300) || !cards.some(card => card.card === item.card && card.line.includes(item.quote)))) throw Error('The AI could not match complete suggestions to your passage. Please try again.');
  return { evidence: result.evidence.map(({ card, quote }) => ({ card, quote })), objective: result.objective.trim(), obstacle: result.obstacle.trim(), actions: result.actions.map(v => v.trim()), momentBefore: result.momentBefore.trim(), activity: result.activity.trim(), questions: result.questions.map(v => v.trim()) };
}
