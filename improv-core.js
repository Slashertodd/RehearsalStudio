/* Scene setup and timing are local; improvised dialogue is never stored here. */
(() => {
  'use strict';
  const fields = {
    title: 120, location: 240, relationship: 300, actorRole: 160, partnerRole: 160,
    objective: 400, partnerObjective: 400, activity: 400, situation: 1600
  };
  const presets = [
    ['comic', 'The audition', 'An amateur theatre dressing room', 'Old friends auditioning for the same part', 'An actor determined to audition', 'Your friend, who is thinking of leaving', 'Persuade your friend to stay', 'Find out whether your friend really wants you here', 'Repairing a costume while getting ready', 'You are both waiting to be called. Neither of you has mentioned that you are up for the same part.'],
    ['comic', 'The village show', 'A village hall before the annual show', 'Two committee members who take different things seriously', 'The organiser', 'The judge', 'Delay the judging without explaining why', 'Get the judging started on time', 'Arranging the display table', 'The trophy has gone missing. Visitors will arrive shortly.'],
    ['comic', 'A very good offer', 'A small antiques shop at closing time', 'A regular customer and a shop owner who know each other well', 'A customer returning an unusual purchase', 'The proud shop owner', 'Get the shop owner to take it back', 'Discover what really happened to the purchase', 'Carefully rewrapping the object', 'The item has proved rather less practical at home than expected. Decide together what it is.'],
    ['comic', 'The guest room', 'A spare room being made ready', 'Siblings who disagree about hospitality', 'The sibling expecting a visitor', 'The sibling who lives here', 'Make your visitor feel welcome', 'Find out how long this visit will last', 'Making a bed with an uncooperative fitted sheet', 'One of you has invited someone to stay. The other has only just found out.'],
    ['comic', 'The team photograph', 'A club room before the annual photograph', 'Two club members with a friendly rivalry', 'The person arranging the photograph', 'The longest-serving member', 'Get everyone organised without causing offence', 'Make sure your contribution is recognised', 'Straightening chairs and adjusting a jacket', 'The photographer is waiting. A surprisingly important decision remains about who stands where.'],
    ['naturalistic', 'One more cup', 'A kitchen early in the morning', 'A parent and their adult child', 'The parent', 'Your adult child', 'Get them to stay for one more cup of tea', 'Leave without making your parent feel rejected', 'Preparing breakfast and packing a bag', 'Your child is setting off for a new job in another town. The bag is packed.'],
    ['naturalistic', 'After closing', 'A café after the last customer has left', 'Colleagues who have worked together for years', 'A member of staff considering leaving', 'Your colleague', 'Find the courage to say what you need', 'Understand why your colleague has been distant', 'Cleaning tables and stacking cups', 'You have asked for a quiet word before you both go home.'],
    ['naturalistic', 'The allotment', 'A shared allotment on a Sunday morning', 'Neighbours who have become friends', 'A neighbour who needs a favour', 'Your neighbour, who values this quiet time', 'Ask for help without making a fuss', 'Find out what your neighbour is really worried about', 'Repotting seedlings', 'You have been working side by side for a while. Today you have something to ask.'],
    ['naturalistic', 'The spare key', 'Outside a front door', 'Friends who used to see each other often', 'A friend dropping off a spare key', 'The friend who lives here', 'Reconnect without making it awkward', 'Find out why your friend has come in person', 'Looking for the right key on a crowded keyring', 'A short errand has brought you face to face after a long gap.'],
    ['naturalistic', 'Last rehearsal', 'An empty rehearsal room', 'An experienced performer and a newer member of the company', 'The newer performer', 'An experienced company member', 'Ask for honest help', 'Encourage them without taking over', 'Packing away rehearsal props', 'Tomorrow is the first performance. You have stayed behind after everyone else.'],
    ['dramatic', 'The unopened letter', 'A kitchen table late in the evening', 'Partners who normally tell each other everything', 'The person who has received a letter', 'Your partner', 'Explain your decision before the letter is opened', 'Understand why this was kept from you', 'Clearing supper from the table', 'An unopened letter lies between you. Something important has been left unsaid.'],
    ['dramatic', 'Before the doors open', 'A small gallery before an exhibition', 'An artist and the friend who helped them get started', 'The artist', 'Your oldest friend', 'Repair the friendship before the guests arrive', 'Find out whether there is still a place for you in this friendship', 'Hanging the final picture', 'You have not spoken properly for months. Tonight matters to both of you for different reasons.'],
    ['dramatic', 'The last train', 'A quiet station platform', 'Siblings with an unresolved disagreement', 'The sibling about to leave', 'The sibling who has come to the station', 'Say something you have been avoiding', 'Get your sibling to listen before leaving', 'Trying to close an overfilled bag', 'The train is due soon. Neither of you expected the other to be here.'],
    ['dramatic', 'The handover', 'A workshop at the end of the day', 'A mentor and their former apprentice', 'The former apprentice', 'Your mentor', 'Be trusted to take responsibility', 'Find a way to let go', 'Sorting tools for the next day', 'Tomorrow will be the first day one of you runs the workshop alone.'],
    ['dramatic', 'The return', 'A community hall being prepared for an event', 'Former close friends meeting after a falling-out', 'The friend who has returned', 'The friend who stayed', 'Earn the chance to explain', 'Decide whether to trust your friend again', 'Unfolding tables and arranging places', 'You have both volunteered for the same job. There is work to finish before anyone else arrives.']
  ];
  function normalise(scene) {
    return Object.fromEntries(Object.entries(fields).map(([key, limit]) => [key,
      typeof scene?.[key] === 'string' ? scene[key].trim().slice(0, limit) : ''
    ]));
  }
  function surprise(tone = 'naturalistic', previous = '', random = Math.random) {
    const pool = presets.filter(row => row[0] === tone && row[1] !== previous);
    const row = pool[Math.min(pool.length - 1, Math.max(0, Math.floor(random() * pool.length)))];
    return normalise(Object.fromEntries(Object.keys(fields).map((key, index) => [key, row[index + 1]])));
  }
  function validate(scene) {
    const labels = { location: 'where the scene takes place', actorRole: 'your role', partnerRole: 'your partner’s role', objective: 'what you want', situation: 'the starting situation' };
    return Object.entries(labels).filter(([key]) => !scene?.[key]?.trim()).map(([, label]) => label);
  }
  function swap(scene) {
    return normalise({ ...scene, actorRole: scene.partnerRole, partnerRole: scene.actorRole,
      objective: scene.partnerObjective, partnerObjective: scene.objective });
  }
  function formatTime(seconds) {
    const value = Math.max(0, Math.ceil(seconds));
    return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`;
  }
  class Clock {
    constructor(seconds, now = () => performance.now()) { this.seconds = seconds; this.now = now; this.elapsed = 0; this.since = null; }
    resume() { if (this.since === null) this.since = this.now(); }
    pause() { if (this.since !== null) { this.elapsed += Math.max(0, this.now() - this.since); this.since = null; } }
    remaining() { return Math.max(0, this.seconds - (this.elapsed + (this.since === null ? 0 : Math.max(0, this.now() - this.since))) / 1000); }
  }
  window.rsImprovCore = Object.freeze({ fields, normalise, surprise, validate, swap, formatTime, Clock });
})();
