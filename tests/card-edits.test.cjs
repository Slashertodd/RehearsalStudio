const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const window={};vm.runInNewContext(fs.readFileSync('card-edits.js','utf8'),{window});
const {create,apply,undo,dirty,result}=window.rsCardEdits;
let serial=0;const id=()=>`new-${++serial}`;
const source={id:'scene',title:'Rehearsal',selectedRole:'MARK',viewMode:'mine',cards:[
 {id:'a',character:'MARK',line:'First,  second third.',sub:'Listen'},
 {id:'b',character:'MARK',line:'A reply.',sub:'Insist',action:'to persuade'},
 {id:'c',character:'LOUISA',line:'A reply.',sub:'Refuse'},
 {id:'d',character:'MARK',line:'A reply.',beat:'End'}
],learnt:[0,1,2,3],practiceCounts:{0:2,1:3,2:4,3:5},accuracy:{0:.9,2:.8,3:.7},challenges:{0:{challenge:'Quietly'},3:{objective:'Leave'}},subtextChoices:{3:{detail:'End this'}},rescueLevels:{3:2},actionSegments:{0:[{text:'First, second third.',action:'listen'}],3:[{text:'A reply.',action:'leave'}]},actionActive:{3:0},actorTools:{characters:{MARK:{notes:'Keep these'}}},previousVersion:{script:{title:'Old version'}}};
const before=JSON.stringify(source);
let draft=create(source,0,{start:0,end:1},id);apply(draft,'split',8);
let saved=result(draft);
assert.equal(JSON.stringify(source),before,'Drafting must leave the saved source untouched');
assert.deepEqual(Array.from(saved.script.cards,c=>c.line),['First,','second third.','A reply.','A reply.','A reply.']);
assert.equal(saved.script.cards[0].id,'a');assert.notEqual(saved.script.cards[1].id,'a');
assert.equal(saved.script.cards[0].sub,'Listen');assert.equal(saved.script.cards[1].sub,'Listen');
assert.deepEqual(Array.from(saved.script.learnt),[2,3,4]);assert.equal(saved.script.practiceCounts[0],1);assert.equal(saved.script.practiceCounts[1],1);
assert.equal(saved.script.practiceCounts[4],5);assert.equal(saved.script.accuracy[3],.8);assert.equal(saved.script.accuracy[4],.7);
assert.equal(saved.script.actionSegments[0],undefined);assert.equal(saved.script.actionSegments[4][0].action,'leave');
assert.equal(saved.script.challenges[1].challenge,'Quietly');assert.equal(saved.script.challenges[4].objective,'Leave');
assert.equal(saved.script.subtextChoices[4].detail,'End this');assert.equal(saved.script.rescueLevels[4],2);assert.equal(saved.script.actionActive[4],0);
assert.equal(saved.section.start,0);assert.equal(saved.section.end,2);assert.equal(saved.script.actorTools.characters.MARK.notes,'Keep these');
assert.equal(saved.script.previousVersion.script.title,'Old version');
undo(draft);assert.equal(dirty(draft),false);assert.equal(JSON.stringify(result(draft).script.cards),JSON.stringify(source.cards));
draft=create(source,0,null,id);apply(draft,'join');saved=result(draft);
assert.equal(saved.script.cards.length,3);assert.equal(saved.script.cards[0].line,'First,  second third. A reply.');
assert.equal(saved.script.cards[0].sub,'Listen / Insist');assert.equal(saved.script.cards[0].action,'to persuade');
assert.deepEqual(Array.from(saved.script.learnt),[1,2]);assert.equal(saved.script.accuracy[1],.8);
assert.throws(()=>apply(draft,'join'),/same character/);assert.equal(draft.history.length,1,'Invalid join must not create an undo step');
draft=create(source,1,null,id);apply(draft,'delete');saved=result(draft);
assert.equal(saved.index,1);assert.equal(saved.script.cards[1].id,'c');assert.deepEqual(Array.from(saved.script.learnt),[0,1,2]);
assert.equal(saved.script.practiceCounts[1],4,'Identical dialogue from another character keeps its own progress');
assert.equal(saved.script.practiceCounts[2],5,'Repeated dialogue from the same character keeps its own progress');
draft=create(source,3,null,id);apply(draft,'delete');assert.equal(draft.index,2);
assert.throws(()=>apply(draft,'split',0),/gap/);assert.throws(()=>apply(draft,'split',1),/gap/);
draft=create({...source,cards:[source.cards[2]],learnt:[0],selectedRole:'LOUISA'},0,{start:0,end:0},id);apply(draft,'delete');saved=result(draft);
assert.equal(saved.script.cards.length,0);assert.equal(saved.script.learnt.length,0);assert.equal(saved.script.selectedRole,'');assert.equal(saved.section,null);
undo(draft);assert.equal(dirty(draft),false);
draft=create({...source,cards:[{...source.cards[0],line:'One'}]},0,null,id);assert.throws(()=>apply(draft,'split',1),/gap/);
// Multiple edits and undo must retain the original index mapping throughout.
draft=create(source,0,null,id);apply(draft,'split',8);draft.index=2;apply(draft,'delete');draft.index=0;apply(draft,'join');
saved=result(draft);assert.equal(saved.script.cards[1].id,'c');assert.equal(saved.script.accuracy[1],.8);assert.equal(saved.script.cards[2].id,'d');
undo(draft);undo(draft);undo(draft);assert.equal(dirty(draft),false);

// The library write must succeed before the current rehearsal is changed.
const html=fs.readFileSync('index.html','utf8'),start=html.indexOf('window.rsRehearsalEdits={'),end=html.indexOf('\nfunction snapshot()',start);
for(const scenario of ['success','storage failure','stale','different script']){
 let loaded=false,rendered=false,writes=0;const latest=JSON.parse(before),env={window:{},currentId:'scene',db:{active:'scene',scenes:[latest]},withCurrentScript:()=>[latest],saveDB(){writes++;return scenario!=='storage failure';},loadScene(){loaded=true;},orderCards(){},order:[0,1,2],pos:0,revealed:true,saveLegacyState(){},render(){rendered=true;},document:{dispatchEvent(){}},Event:class{}};
 vm.createContext(env);vm.runInContext(html.slice(start,end),env);
 const proposed={script:{...latest,id:scenario==='different script'?'other':'scene'},index:1,section:null};
 const response=env.window.rsRehearsalEdits.save(proposed,scenario==='stale'?'changed':JSON.stringify(latest));
 assert.equal(response.ok,scenario==='success');assert.equal(loaded,scenario==='success');assert.equal(rendered,scenario==='success');
 assert.equal(writes,['success','storage failure'].includes(scenario)?1:0);
 if(scenario==='success')assert.equal(env.pos,1);
}
console.log('Card editing checks passed: split, join, deletion, undo, repeated dialogue, notes and progress, section bounds, empty scripts and atomic save guards.');
