const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const env={window:{}};vm.runInNewContext(fs.readFileSync('scene-partner-core.js','utf8'),env);
const {analyse,promptText,Session}=env.window.rsScenePartnerCore;
assert.equal(analyse('I can’t believe it’s already Friday.','I cannot believe it is already Friday').complete,true);
assert.equal(analyse('Écoute, I am here!','Ecoute I am here').complete,true);
assert.equal(analyse('I thought you would come back to the theatre tonight.','I thought you would come back').complete,false,'An early fragment must not advance');
assert.equal(analyse('I will leave when you tell me it is time to leave.','I will leave').complete,false);
assert.equal(analyse('No.','I do not know').complete,false);
assert.equal(analyse('No.','No').complete,true);
assert.equal(analyse('Yes, I will.','Yes I will').complete,true);
assert.equal(analyse('I went to the old theatre to see you again.','I went to the theatre to see you again').complete,true,'Minor recognition omissions are accepted');
assert.equal(analyse('(whispering) I can see you.','I can see you').complete,true);
assert.equal(promptText('I will meet you after the final rehearsal tonight.','I will meet you'),'after the final rehearsal tonight.');
assert.equal(promptText('I’m sure you know the answer to that.','I am sure'),'you know the answer to');
class Clock {
 constructor(){this.time=0;this.serial=0;this.pending=new Map();}
 setTimeout(fn,ms){const id=++this.serial;this.pending.set(id,{fn,at:this.time+ms});return id;}
 clearTimeout(id){this.pending.delete(id);}
 tick(ms){const end=this.time+ms;let guard=0;while(true){const next=[...this.pending].filter(([,v])=>v.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;if(++guard>200)throw Error('Timer loop');this.time=next[1].at;this.pending.delete(next[0]);next[1].fn();}this.time=end;}
}
function setup(cards,options={}){
 const clock=new Clock(),recognitions=[],utterances=[],states=[];
 const factory=()=>{const r={started:false,aborted:false,start(){this.started=true;},abort(){this.aborted=true;},result(chunks){const results=chunks.map(([transcript,isFinal=true])=>Object.assign([{transcript}],{isFinal}));this.onresult?.({results,resultIndex:0});}};recognitions.push(r);return r;};
 const session=new Session({clock,recognitionFactory:options.unsupported?null:factory,say(text,role,rate,kind,done){const u={text,role,rate,kind,done,cancelled:false};utterances.push(u);return()=>{u.cancelled=true;};},onChange:s=>states.push(s)});
 session.start({cards,role:'MARK',pauseMs:400,...options});
 return {session,clock,recognitions,utterances,states};
}
const scene=[{character:'LOUISA',line:'Are you ready?'},{character:'MARK',line:'I am ready to leave for the theatre.'},{character:'LOUISA',line:'Then let us go.'},{character:'MARK',line:'Yes.'}];
let h=setup(scene);
assert.equal(h.utterances.length,1);assert.equal(h.recognitions.length,0,'Never listen to the partner voice');
h.utterances[0].done();h.clock.tick(400);assert.equal(h.session.index,1);assert.equal(h.recognitions.length,1);
let r=h.recognitions.at(-1);r.result([['I am ready',false]]);h.clock.tick(2000);assert.equal(h.session.index,1);
r.result([['I am ready to leave for the theatre.',true]]);h.clock.tick(399);assert.equal(h.session.index,1);h.clock.tick(1);
assert.equal(r.aborted,true);assert.equal(h.session.index,2);assert.equal(h.utterances.length,2);assert.equal(h.recognitions.length,1);
// A stale result or speech completion must not skip the next card.
h.utterances[0].done();h.clock.tick(800);assert.equal(h.session.index,2);
h.utterances[1].done();h.clock.tick(400);r=h.recognitions.at(-1);r.result([['Yes',true]]);h.clock.tick(400);
assert.equal(h.session.phase,'complete');assert.equal(h.session.running,false);assert.equal(r.aborted,true);

// Natural pauses restart recognition and retain the words already delivered.
h=setup(scene,{start:1});r=h.recognitions.at(-1);r.result([['I am ready to leave',true]]);r.onend();h.clock.tick(250);
assert.equal(h.recognitions.length,2);r=h.recognitions.at(-1);r.result([['for the theatre',true]]);h.clock.tick(400);assert.equal(h.session.index,2);

// Prompt speaks only a few following words and resumes the same card.
h=setup(scene,{start:1});r=h.recognitions.at(-1);r.result([['I am ready',true]]);const stale=r.onresult;
r.result([['I am ready',true],['prompt',true]]);assert.equal(h.session.phase,'prompting');assert.equal(r.aborted,true);
assert.equal(h.utterances[0].kind,'prompt');assert.equal(h.utterances[0].text,'to leave for the theatre.');
stale({results:[Object.assign([{transcript:scene[1].line}],{isFinal:true})]});h.clock.tick(1000);assert.equal(h.session.index,1);
h.utterances[0].done();h.clock.tick(350);assert.equal(h.session.phase,'listening');assert.equal(h.session.index,1);
h.recognitions.at(-1).result([['to leave for the theatre',true]]);h.clock.tick(400);assert.equal(h.session.index,2);

// Saying a scripted one-word “Prompt” still counts as dialogue.
h=setup([{character:'MARK',line:'Prompt.'}]);h.recognitions[0].result([['prompt',true]]);h.clock.tick(400);assert.equal(h.session.phase,'complete');assert.equal(h.utterances.length,0);

// Pause cancels pending advancement; resume and manual Next invalidate old events.
h=setup(scene,{start:1});r=h.recognitions[0];r.result([[scene[1].line,true]]);h.session.pause();h.clock.tick(3000);
assert.equal(h.session.index,1);assert.equal(r.aborted,true);assert.equal(h.session.paused,true);
h.session.resume();assert.equal(h.recognitions.length,2);h.session.next();assert.equal(h.session.index,2);
h.session.pause();assert.equal(h.utterances.at(-1).cancelled,true);h.utterances.at(-1).done();h.clock.tick(3000);assert.equal(h.session.index,2);
h.session.stop();assert.equal(h.session.running,false);assert.equal(h.clock.pending.size,0);

// Permission and connection failures pause safely, with a usable manual path.
for(const error of ['not-allowed','network','audio-capture','service-not-allowed']){
 h=setup(scene,{start:1});r=h.recognitions[0];r.onerror({error});assert.equal(h.session.paused,true);assert.ok(h.session.message.length>30);assert.equal(r.aborted,true);
 h.session.setHandsFree(false);assert.equal(h.session.paused,false);assert.equal(h.session.handsFree,false);h.session.next();assert.equal(h.session.index,2);
}
h=setup(scene,{start:1});h.recognitions[0].onerror({error:'no-speech'});h.recognitions[0].onend();h.clock.tick(250);assert.equal(h.session.paused,false);assert.equal(h.recognitions.length,2);

// Sections and monologues end at the requested final card; unsupported browsers work by touch.
h=setup(scene,{start:1,end:1});h.session.next();assert.equal(h.session.phase,'complete');
h=setup([{character:'MARK',line:'One.'},{character:'MARK',line:'Two.'}]);h.recognitions[0].result([['One',true]]);h.clock.tick(400);assert.equal(h.session.index,1);
h.recognitions.at(-1).result([['Two',true]]);h.clock.tick(400);assert.equal(h.session.phase,'complete');
h=setup(scene,{start:1,unsupported:true});assert.equal(h.session.handsFree,false);assert.equal(h.recognitions.length,0);h.session.next();assert.equal(h.session.index,2);

// Interim matches allow time for corrections; a corrected mismatch cancels advancement.
h=setup(scene,{start:1});r=h.recognitions[0];r.result([[scene[1].line,false]]);h.clock.tick(400);assert.equal(h.session.index,1);
r.result([['I am ready',false]]);h.clock.tick(2000);assert.equal(h.session.index,1);
h.session.restart();assert.equal(h.session.index,1);assert.equal(h.session.heard,'');
console.log('Scene Partner checks passed: matching, contractions, partial lines, turn-taking, prompts, natural pauses, stale callbacks, stop/resume, microphone failures, sections, monologues and manual fallback.');
