/* A fixed ten-minute exercise framework with locally varied practice material. */
(() => {
  'use strict';
  const durations = [60, 120, 120, 120, 120, 60];
  const phrases = [
    'Barbara brought the blue bicycle.', 'Bright birds gathered by the garden gate.',
    'Please put the purple papers in the proper place.', 'Little lanterns lit the long lane.',
    'Seven silver spoons sat beside the saucepan.', 'Tim took two tickets to the theatre.',
    'Fresh flowers filled the front room.', 'Red ribbons rested on the railway bench.',
    'We watched the waves wash over the wall.', 'Good green grapes grew beside the greenhouse.',
    'Clever Clara carefully closed the cupboard.', 'Five friendly visitors found the village.'
  ];
  const sentences = [
    'I thought you might like to hear what happened.', 'There is something I have been meaning to tell you.',
    'We could go together, if you would like.', 'I kept it because I thought you would come back.',
    'It looks a little different from how I remember it.', 'You will never guess who I met this morning.',
    'I think we have enough time to try once more.', 'That was the last thing I expected you to say.',
    'Perhaps we should sit down and talk about it.', 'I found something that might belong to you.',
    'Just give me a moment to work this out.', 'I was hoping you would be here today.'
  ];
  const intentions = [
    'offer someone reassurance', 'share a small piece of good news', 'make a polite request',
    'explain something patiently', 'offer a friendly invitation', 'admit a small mistake',
    'persuade a hesitant friend', 'share a surprising discovery', 'gently ask for help',
    'welcome someone you are pleased to see', 'clear up a misunderstanding', 'thank someone sincerely'
  ];
  const speaker = card => String(card?.character || card?.speaker || 'Sherlock').trim() || 'Sherlock';
  function hash(text) {
    let value = 2166136261;
    for (const char of String(text)) value = Math.imul(value ^ char.codePointAt(0), 16777619);
    return value >>> 0;
  }
  function dateKey(date = new Date()) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }
  function characters(script) {
    return [...new Set((script?.cards || []).filter(card => typeof card?.line === 'string' && card.line.trim()).map(speaker))];
  }
  function excerpt(text, limit = 28) {
    const words = Array.from(String(text).matchAll(/\S+/gu));
    if (!words.length) return '';
    let end = Math.min(limit, words.length);
    // A complete short thought is preferable to stopping part way through a speech.
    for (let i = 4; i < end; i++) {
      if (/[.!?…]["'”’)]*$/u.test(words[i][0])) { end = i + 1; break; }
    }
    return String(text).slice(words[0].index, words[end - 1].index + words[end - 1][0].length);
  }
  function passage(script, character, seed) {
    const choices = (script?.cards || []).map((card, index) => ({ card, index }))
      .filter(({ card }) => speaker(card) === character && typeof card?.line === 'string' && card.line.trim());
    if (!choices.length) return null;
    const selected = choices[(seed >>> 0) % choices.length];
    const text = excerpt(selected.card.line);
    return { text, character, card: selected.index + 1, title: String(script.title || 'Current script'),
      isExcerpt: text.trim() !== selected.card.line.trim() };
  }
  function buildPlan({ mode = 'daily', day = dateKey(), edition = 0, script = null, character = '' } = {}) {
    const seed = mode === 'familiar' ? 0 : (hash(day) + Math.max(0, Math.floor(edition))) >>> 0;
    const phrase = phrases[seed % phrases.length], sentence = sentences[seed % sentences.length];
    const intention = intentions[(seed + 3) % intentions.length];
    const selected = passage(script, character, seed);
    const finalText = selected?.text || sentence;
    const cue = (at, text) => ({ at, text });
    const stages = [
      { title: 'Relax and release', practice: '', cues: [
        cue(0, 'Stand or sit comfortably with your feet supported. Let your shoulders settle. Soften your face and let your jaw rest easily.'),
        cue(25, 'Gently lift and release one shoulder, then the other. Keep the movement small and comfortable. Let your arms rest.'),
        cue(45, 'Let your lips and jaw soften. Notice your natural breathing. There is nothing to force.')
      ] },
      { title: 'Find an easy breath', practice: '', cues: [
        cue(0, 'Let an easy breath arrive, then breathe out comfortably. Keep your shoulders relaxed. Take a few ordinary breaths at your own pace.'),
        cue(30, 'On an easy out breath, make a soft S sound. Stop while it still feels comfortable. Take a normal breath before repeating.'),
        cue(60, 'Now try a soft F sound on the out breath. Use short, easy repetitions, with normal breathing between them.'),
        cue(90, 'Choose the S or F sound that feels easiest. Repeat gently, taking a break whenever you need one. This is not a breath-holding challenge.')
      ] },
      { title: 'Hum into your voice', practice: '', cues: [
        cue(0, 'With your lips gently together, make a short, soft hum at a comfortable speaking pitch. Pause for an ordinary breath, then repeat.'),
        cue(30, 'Continue with a few easy hums. Notice any gentle vibration around your lips. Keep the sound light and unforced.'),
        cue(60, 'Begin with a gentle hum, then let your mouth open into mah. Pause, breathe normally, and try again.'),
        cue(90, 'Now speak mee, may, mah, moh, moo, slowly and gently. Stay near your normal speaking pitch. Rest between repetitions.')
      ] },
      { title: 'Wake up your diction', practice: phrase, cues: [
        cue(0, 'Gently speak pah, bah, mah. Let your lips move freely. Then try tah, dah, nah. Take your time and pause between repetitions.'),
        cue(30, `Try this practice sentence slowly and clearly. ${phrase} Repeat at your own pace.`),
        cue(60, `Again: ${phrase} Give the consonants and word endings a little attention, without tightening your jaw.`),
        cue(90, 'Try the sentence a little more fluidly. Keep the words clear. Slow down again whenever they begin to blur.')
      ] },
      { title: 'Give the words intention', practice: sentence, cues: [
        cue(0, `Speak this sentence in your own easy voice. ${sentence} Repeat it a few times, leaving room to breathe.`),
        cue(30, 'Now say the same words as though you are talking to a close friend. Let the thought guide your rhythm.'),
        cue(60, `Keep the same words, but try to ${intention}. Let the meaning change the sound rather than pushing the volume.`),
        cue(90, 'Return to a natural conversational delivery. Keep the words clear and let each thought land. Pause whenever you need to.')
      ] },
      { title: selected ? 'Bring in your script' : 'Bring it all together', practice: finalText, cues: [
        cue(0, selected ? `Finish with a short passage for ${selected.character}. Read the words on screen in your own comfortable voice. There is no need to perform at full volume.` : `Finish with this sentence. ${finalText} Let your breath and the words work together at an easy pace.`),
        cue(25, 'Try those words again. Let punctuation and changes of thought give you room to breathe. Keep your jaw and shoulders easy.'),
        cue(45, 'One final time, clearly and conversationally. Then let your voice rest for a moment. Your warm-up is nearly finished.')
      ] }
    ];
    let start = 0;
    stages.forEach((stage, index) => {
      stage.start = start; stage.duration = durations[index]; start += stage.duration;
    });
    return { stages, duration: start, mode, day, source: selected, scriptId: selected ? script.id : null };
  }
  function formatTime(seconds) {
    const value = Math.max(0, Math.ceil(Number(seconds) || 0));
    return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`;
  }
  class Clock {
    constructor(plan, now = () => performance.now()) {
      this.plan = plan; this.now = now; this.status = 'ready'; this.elapsed = 0; this.anchor = 0; this.skipped = 0;
    }
    snapshot() {
      let elapsed = this.elapsed + (this.status === 'running' ? Math.max(0, this.now() - this.anchor) / 1000 : 0);
      elapsed = Math.min(this.plan.duration, elapsed);
      if (elapsed >= this.plan.duration) { this.status = 'complete'; this.elapsed = this.plan.duration; }
      const index = Math.max(0, this.plan.stages.findLastIndex(stage => elapsed >= stage.start));
      const stage = this.plan.stages[index], stageElapsed = Math.min(stage.duration, elapsed - stage.start);
      const cueIndex = Math.max(0, stage.cues.findLastIndex(item => stageElapsed >= item.at));
      return { status: this.status, elapsed, remaining: this.plan.duration - elapsed, index, stage,
        stageRemaining: stage.duration - stageElapsed, cueIndex, cue: stage.cues[cueIndex], skipped: this.skipped };
    }
    start() {
      if (this.status === 'ready' || this.status === 'paused') { this.anchor = this.now(); this.status = 'running'; }
      return this.snapshot();
    }
    pause() {
      const state = this.snapshot();
      if (this.status === 'running') { this.elapsed = state.elapsed; this.status = 'paused'; }
      return this.snapshot();
    }
    skip() {
      const state = this.snapshot();
      if (!['running', 'paused'].includes(state.status)) return state;
      this.skipped++; this.elapsed = state.stage.start + state.stage.duration; this.anchor = this.now();
      return this.snapshot();
    }
  }
  window.rsVocalWarmupCore = { buildPlan, Clock, characters, excerpt, passage, dateKey, formatTime };
})();
