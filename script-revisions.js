/* Conservative matching: exact dialogue preserves work; changed wording always needs practice. */
(()=>{
 const clone=value=>JSON.parse(JSON.stringify(value));
 const speaker=c=>String(c.character||c.who||c.role||'Speaker').trim();
 const key=c=>speaker(c)+'\u0000'+String(c.line||'').trim().replace(/\s+/g,' ');
 function compare(oldCards,newCards){
  const queues=new Map();oldCards.forEach((c,i)=>{const k=key(c);if(!queues.has(k))queues.set(k,[]);queues.get(k).push(i);});
  const used=new Set();
  const rows=newCards.map((card,newIndex)=>{const q=queues.get(key(card));const oldIndex=q?.shift();if(oldIndex!==undefined)used.add(oldIndex);return {type:oldIndex===undefined?'added':'unchanged',oldIndex,newIndex,card:clone(card)};});
  // Pair changed speeches only within the neighbouring exact matches and for the same speaker.
  rows.forEach((row,index)=>{
   if(row.type!=='added')return;
   const before=rows.slice(0,index).reverse().find(r=>r.type==='unchanged')?.oldIndex??-1;
   const after=rows.slice(index+1).find(r=>r.type==='unchanged')?.oldIndex??oldCards.length;
   if(before>=after)return;
   const oldIndex=oldCards.findIndex((c,i)=>i>before&&i<after&&!used.has(i)&&speaker(c)===speaker(row.card));
   if(oldIndex>=0){row.type='changed';row.oldIndex=oldIndex;used.add(oldIndex);}
  });
  const removed=oldCards.map((card,oldIndex)=>({type:'removed',oldIndex,card:clone(card)})).filter(r=>!used.has(r.oldIndex));
  return {rows,removed};
 }
 function update(oldScript,newCards,idFactory){
  const plan=compare(oldScript.cards||[],newCards),previous=clone(oldScript);delete previous.previousVersion;
  const next={...clone(oldScript),cards:[],learnt:[],practiceCounts:{},accuracy:{},challenges:{},previousVersion:{savedAt:new Date().toISOString(),script:previous}};
  const learnt=new Set(oldScript.learnt||[]),ids=new Set();
  plan.rows.forEach(row=>{
   const old=oldScript.cards[row.oldIndex];let card;
   if(row.type==='unchanged'){
    card=clone(old);
    if(learnt.has(row.oldIndex))next.learnt.push(row.newIndex);
    for(const field of ['practiceCounts','accuracy','challenges'])if(Object.hasOwn(oldScript[field]||{},row.oldIndex))next[field][row.newIndex]=clone(oldScript[field][row.oldIndex]);
   }else{
    card={...clone(row.card),id:idFactory()};
    if(row.type==='changed'){
     for(const field of ['beat','emotion','sub','action','objective'])card[field]=old[field]||'';
     card.notesNeedReview=true;card.previousDialogue=old.line;
    }
    next.practiceCounts[row.newIndex]=1;
   }
   if(!card.id||ids.has(card.id))card.id=idFactory();ids.add(card.id);next.cards.push(card);
  });
  const roles=new Set(next.cards.map(speaker));if(!roles.has(next.selectedRole))next.selectedRole=speaker(next.cards[0]||{});
  return {script:next,plan};
 }
 window.rsRevisions={compare,update,speaker};
})();
