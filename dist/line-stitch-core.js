/* Exact script passages and short recall drills; no speech scoring or script edits. */
(() => {
  'use strict';
  const speaker = card => String(card.character || card.speaker || 'Sherlock').trim() || 'Sherlock';
  function fingerprint(text) {
    let a = 2166136261, b = 5381;
    for (let i = 0; i < text.length; i++) {
      a = Math.imul(a ^ text.charCodeAt(i), 16777619);
      b = Math.imul(b, 33) ^ text.charCodeAt(i);
    }
    return `${(a >>> 0).toString(16)}-${(b >>> 0).toString(16)}-${text.length}`;
  }
  function speeches(cards = []) {
    const result = [];
    cards.forEach((card, index) => {
      if (typeof card?.line !== 'string' || !card.line.trim()) return;
      const character = speaker(card), previous = result.at(-1);
      if (previous && previous.character === character && previous.end === index - 1) {
        previous.end = index; previous.cards.push(card);
      } else result.push({ character, start: index, end: index, cards: [card] });
    });
    return result.map(speech => {
      const text = speech.cards.map(card => card.line).join(' ');
      const tokens = Array.from(text.matchAll(/\S+/gu), match => ({ text: match[0], start: match.index, end: match.index + match[0].length }));
      const identity = JSON.stringify([speech.character, speech.cards.map((card, i) => [card.id || `card-${speech.start + i}`, card.line])]);
      return { ...speech, text, tokens, key: fingerprint(identity) };
    });
  }
  function passage(speech, from, to) {
    const tokens = speech.tokens;
    return from < to && tokens[from] && tokens[to - 1] ? speech.text.slice(tokens[from].start, tokens[to - 1].end) : '';
  }
  function stitch(speech, point) {
    if (!Number.isInteger(point) || point < 1 || point >= speech.tokens.length) throw new Error('Choose a word after the opening word of this speech.');
    // Stop at a thought boundary where possible, with a small maximum to keep the join manageable.
    let end = Math.min(point + 12, speech.tokens.length);
    for (let i = point + 2; i < end; i++) {
      if (/[.!?;:…]["'”’)]*$/u.test(speech.tokens[i].text)) { end = i + 1; break; }
    }
    return { point, end, anchor: passage(speech, Math.max(0, point - 5), point), next: passage(speech, point, end),
      opening: passage(speech, 0, Math.min(5, point)),
      initials: passage(speech, point, end).replace(/[\p{L}\p{N}][\p{L}\p{N}\p{M}'’\-]*/gu, word => Array.from(word)[0] + '…') };
  }
  function locate(spot, list) {
    const speech = list.find(item => item.key === spot?.speechKey && item.character === spot.character);
    if (!speech) return null;
    try {
      const link = stitch(speech, spot.point);
      return link.anchor === spot.anchor && link.next === spot.next ? { speech, link } : null;
    } catch { return null; }
  }
  function savedSpots(tools) {
    const saved = tools?.lineStitch;
    if (saved?.version !== 1 || !Array.isArray(saved.spots)) return [];
    return saved.spots.filter(spot => spot && typeof spot.id === 'string' && typeof spot.character === 'string' &&
      typeof spot.speechKey === 'string' && Number.isInteger(spot.point) && spot.point > 0 &&
      typeof spot.anchor === 'string' && typeof spot.next === 'string').slice(0, 80);
  }
  window.rsLineStitchCore = { speaker, fingerprint, speeches, passage, stitch, locate, savedSpots };
})();
