/* Card edits use original positions so repeated dialogue never shares progress. */
(()=>{
 const clone=value=>JSON.parse(JSON.stringify(value));
 const speaker=card=>String(card.character||card.speaker||'Sherlock').trim()||'Sherlock';
 const hasNotes=card=>card.notesNeedReview||['beat','emotion','sub','action','objective'].some(field=>!!card[field]);
 const maps=['practiceCounts','accuracy','challenges','subtextChoices','rescueLevels','actionSegments','actionActive'];
 function create(script,index=0,section=null,idFactory=()=>crypto.randomUUID()){
  return {source:clone(script),entries:script.cards.map((card,i)=>({card:clone(card),sources:[i],changed:false})),index:Math.max(0,Math.min(index,script.cards.length-1)),section:section?clone(section):null,history:[],idFactory};
 }
 function apply(draft,action,offset){
  const i=draft.index,current=draft.entries[i],next=draft.entries[i+1];
  if(!current)throw Error('Choose a card first.');
  let replacement=[];
  if(action==='split'){
   const text=current.card.line,positions=[...text.matchAll(/\S+/g)].map(m=>m.index);
   if(!positions.slice(1).includes(offset))throw Error('Choose a gap between two words.');
   replacement=[
    {...clone(current),card:{...clone(current.card),line:text.slice(0,offset).trim(),notesNeedReview:!!hasNotes(current.card)},changed:true},
    {...clone(current),card:{...clone(current.card),id:draft.idFactory(),line:text.slice(offset).trim(),notesNeedReview:!!hasNotes(current.card)},changed:true}
   ];
  }else if(action==='join'){
   if(!next||speaker(current.card)!==speaker(next.card))throw Error('Only neighbouring cards for the same character can be joined.');
   const card={...clone(current.card),line:current.card.line.trimEnd()+' '+next.card.line.trimStart(),notesNeedReview:!!(hasNotes(current.card)||hasNotes(next.card))};
   for(const field of ['beat','emotion','sub','action','objective'])card[field]=[...new Set([current.card[field],next.card[field]].filter(Boolean))].join(' / ');
   replacement=[{card,sources:[...new Set([...current.sources,...next.sources])],changed:true}];
  }else if(action!=='delete')throw Error('Unknown card edit.');
  draft.history.push({entries:clone(draft.entries),index:i});
  if(draft.history.length>50)draft.history.shift();
  draft.entries.splice(i,action==='join'?2:1,...replacement);
  draft.index=Math.min(i,Math.max(0,draft.entries.length-1));
 }
 function undo(draft){const saved=draft.history.pop();if(saved){draft.entries=saved.entries;draft.index=saved.index;}}
 function dirty(draft){return JSON.stringify(draft.entries)!==JSON.stringify(draft.source.cards.map((card,i)=>({card,sources:[i],changed:false})));}
 function result(draft){
  const script=clone(draft.source),learnt=new Set(script.learnt||[]),ids=new Set();
  script.cards=[];script.learnt=[];maps.forEach(field=>script[field]={});
  draft.entries.forEach((entry,i)=>{
   const oldIndex=entry.sources[0],card=clone(entry.card);
   if(!card.id||ids.has(card.id))card.id=draft.idFactory();ids.add(card.id);script.cards.push(card);
   if(!entry.changed){
    if(learnt.has(oldIndex))script.learnt.push(i);
    maps.forEach(field=>{if(Object.hasOwn(draft.source[field]||{},oldIndex))script[field][i]=clone(draft.source[field][oldIndex]);});
   }else{
    script.practiceCounts[i]=1;
    if(Object.hasOwn(draft.source.challenges||{},oldIndex))script.challenges[i]=clone(draft.source.challenges[oldIndex]);
   }
  });
  if(!script.cards.some(card=>speaker(card)===script.selectedRole))script.selectedRole=script.cards.length?speaker(script.cards[0]):'';
  const inSection=draft.section?draft.entries.flatMap((entry,i)=>entry.sources.some(n=>n>=draft.section.start&&n<=draft.section.end)?[i]:[]):[];
  return {script,index:draft.index,section:inSection.length?{start:inSection[0],end:inSection.at(-1)}:null};
 }
 window.rsCardEdits={create,apply,undo,dirty,result,speaker};
})();
