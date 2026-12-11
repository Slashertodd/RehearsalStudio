import { speaker } from './text-work-core.mjs';
// Rehearsal Studio's original solo prompts; these are not formal Meisner exercises.
export const practiceCues = [
  { context: 'A friend returns something you left behind.', text: 'You left this behind.', character: 'Your friend' },
  { context: 'You and a colleague are preparing to leave.', text: 'I thought we agreed to wait.', character: 'Your colleague' },
  { context: 'Someone joins you before a meal.', text: 'There’s still room at the table.', character: 'Your host' },
  { context: 'An acquaintance brings you an envelope.', text: 'They asked me to give you this.', character: 'Your acquaintance' },
  { context: 'A friend has received a small parcel.', text: 'I haven’t opened it yet.', character: 'Your friend' },
  { context: 'You arrive to help a neighbour.', text: 'You came earlier than I expected.', character: 'Your neighbour' },
  { context: 'You are about to begin a shared activity.', text: 'We can start whenever you’re ready.', character: 'Your partner' },
  { context: 'You meet someone at a familiar place.', text: 'I didn’t know you were coming.', character: 'The other person' }
];
export function scriptCues(script, role) {
  const cards = script?.cards || [], cues = [];
  for (let index = 1; index < cards.length; index++) {
    const cue = cards[index - 1], reply = cards[index];
    if (speaker(reply) !== role || speaker(cue) === role || typeof cue.line !== 'string' || !cue.line.trim() || typeof reply.line !== 'string' || !reply.line.trim()) continue;
    if (cue.line.length > 3000 || reply.line.length > 6000) continue;
    cues.push({ text: cue.line, reply: reply.line, character: speaker(cue), card: index, replyCard: index + 1, context: 'Card ' + index + ' · ' + (script.title || 'Untitled script') });
  }
  return cues;
}
export function makePlan({ mode = 'partner', seconds = 120, observation = '', cues = [], saveSource = null } = {}) {
  if (!['partner', 'solo'].includes(mode) || ![120, 180, 300].includes(seconds)) throw Error('Choose a practice and a duration.');
  if (typeof observation !== 'string' || observation.length > 180) throw Error('Keep the observation within 180 characters.');
  if (mode === 'solo' && (!cues.length || cues.some(cue => typeof cue?.text !== 'string' || !cue.text.trim() || cue.text.length > 3000))) throw Error('Choose a short cue from another character, or use an original practice situation.');
  const title = mode === 'partner' ? 'Partner repetition' : 'Solo listening · Meisner-inspired adaptation';
  return { mode, duration: seconds, observation: observation.trim(), cues: structuredClone(cues), saveSource: saveSource ? structuredClone(saveSource) : null,
    stages: [{ title, start: 0, duration: seconds, cues: [{ at: 0, text: mode === 'partner' ? 'Keep your attention on your partner. Repeat what you actually hear and let your responses emerge.' : 'Hear the whole cue, let it land, then respond aloud when you are ready.' }] }] };
}
export function nextCueIndex(length, current = -1) { return length > 0 ? (current + 1) % length : -1; }
export function discoveryEntry(plan, text, elapsed) {
  const note = String(text).trim();
  if (!note || note.length > 2000) throw Error('Write a discovery of up to 2,000 characters before saving.');
  return ['Meisner Practice — ' + (plan.mode === 'partner' ? 'partner repetition' : 'Meisner-inspired solo listening'),
    'Practice time: ' + Math.round(Math.min(plan.duration, Math.max(0, elapsed))) + ' seconds',
    plan.observation && 'Starting observation: ' + plan.observation, 'My discovery: ' + note].filter(Boolean).join('\n');
}
