/* A rehearsal-local draft: Save commits once; Cancel leaves the script untouched. */
(()=>{
 function init(){
  const $=id=>document.getElementById(id),model=window.rsCardEdits,api=window.rsRehearsalEdits;
  const top=$('rehearsalScreen')?.querySelector('.rehearsal-top');if(!top||!model||!api)return;
  const edit=document.createElement('button');edit.type='button';edit.id='rsEditCards';edit.textContent='Edit cards';
  top.insertBefore(edit,$('llMoreWrap'));
  const dialog=document.createElement('dialog');dialog.id='rsCardEditor';dialog.setAttribute('aria-labelledby','rsCardEditTitle');
  dialog.innerHTML=`<div class="rs-card-editor-panel">
   <div class="rs-card-edit-heading"><h2 id="rsCardEditTitle" tabindex="-1">Edit rehearsal cards</h2><button type="button" id="rsCardEditCancel">Cancel</button></div>
   <p id="rsCardEditScript"></p>
   <p class="rs-card-edit-help">Changes apply to this script when you save. Split or joined cards will need practice; other cards keep their progress.</p>
   <div class="rs-card-edit-nav"><button type="button" id="rsCardEditPrev">Previous card</button><span id="rsCardEditCount"></span><button type="button" id="rsCardEditNext">Next card</button></div>
   <div id="rsCardEditContent" tabindex="-1"><strong id="rsCardEditCharacter"></strong><p id="rsCardEditWords"></p></div>
   <div class="rs-card-edit-tools"><button type="button" id="rsCardEditSplit">Split card</button><button type="button" id="rsCardEditJoin">Join next</button><button type="button" id="rsCardEditDelete">Delete card</button></div>
   <div id="rsCardEditNeighbour"><strong id="rsCardEditNextLabel"></strong><p id="rsCardEditNextWords"></p><p id="rsCardEditJoinHint"></p></div>
   <section id="rsCardSplit" hidden><p>Tap a gap between words to choose where the second card starts.</p><div id="rsCardSplitPicker" role="group" aria-label="Choose where to split the card"></div><div class="rs-card-split-actions"><button type="button" id="rsCardSplitCancel">Cancel split</button><button type="button" id="rsCardSplitApply" class="primary" disabled>Split here</button></div></section>
   <p id="rsCardEditStatus" role="status" aria-live="polite"></p>
   <div class="rs-card-edit-footer"><button type="button" id="rsCardEditUndo">Undo</button><button type="button" id="rsCardEditSave" class="primary">Save changes</button></div>
  </div>`;
  document.body.append(dialog);
  let draft=null,baseline='',splitOffset=null,returnFocus=null;
  function close(){dialog.close();draft=null;const prepare=$('rs-script-studio');(returnFocus?.isConnected?returnFocus:prepare&&!prepare.hidden?prepare.querySelector('h2'):edit).focus();}
  function cancel(){if(draft&&model.dirty(draft)&&!confirm('Discard the unsaved card edits?'))return;close();}
  function refresh(message=''){
   const entry=draft.entries[draft.index],next=draft.entries[draft.index+1],same=!!(entry&&next&&model.speaker(entry.card)===model.speaker(next.card));
   splitOffset=null;$('rsCardSplit').hidden=true;$('rsCardEditContent').hidden=false;$('rsCardEditNeighbour').hidden=!next;
   $('rsCardEditCount').textContent=entry?`${draft.index+1} of ${draft.entries.length}`:'0 cards';
   $('rsCardEditCharacter').textContent=entry?model.speaker(entry.card):'No cards left';
   $('rsCardEditWords').textContent=entry?entry.card.line:'Save to remove the remaining card, or Undo to bring it back.';
   $('rsCardEditPrev').disabled=!entry||draft.index===0;$('rsCardEditNext').disabled=!next;
   $('rsCardEditSplit').disabled=!entry||(entry.card.line.match(/\S+/g)||[]).length<2;
   $('rsCardEditJoin').disabled=!same;$('rsCardEditDelete').disabled=!entry;
   $('rsCardEditNextLabel').textContent=next?'Next in script · '+model.speaker(next.card):'';
   $('rsCardEditNextWords').textContent=next?.card.line||'';
   $('rsCardEditJoinHint').textContent=same?'Join next combines these two cards.':next?'Different characters: these cards cannot be joined.':'';
   $('rsCardEditUndo').disabled=!draft.history.length;$('rsCardEditSave').disabled=!model.dirty(draft);
   $('rsCardEditStatus').textContent=message;
  }
  function change(action,offset){try{model.apply(draft,action,offset);refresh({split:'Card split into two.',join:'Cards joined.',delete:'Card deleted. Use Undo to restore it.'}[action]+' Save changes to keep your edits.');$('rsCardEditContent').focus();}catch(e){$('rsCardEditStatus').textContent=e.message;}}
  edit.onclick=window.rsOpenCardEditor=()=>{
   const state=api.begin();if(!state)return;
   returnFocus=document.activeElement;
   baseline=JSON.stringify(state.script);draft=model.create(state.script,state.index,state.section);
   $('rsCardEditScript').textContent=state.script.title;refresh();dialog.showModal();$('rsCardEditTitle').focus();
  };
  $('rsCardEditCancel').onclick=cancel;
  dialog.addEventListener('cancel',e=>{e.preventDefault();cancel();});
  // Rehearsal keyboard shortcuts must not navigate the live cards behind the draft.
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  $('rsCardEditPrev').onclick=()=>{draft.index--;refresh();};$('rsCardEditNext').onclick=()=>{draft.index++;refresh();};
  $('rsCardEditJoin').onclick=()=>change('join');$('rsCardEditDelete').onclick=()=>change('delete');
  $('rsCardEditUndo').onclick=()=>{model.undo(draft);refresh('Last edit undone.');$('rsCardEditContent').focus();};
  $('rsCardEditSplit').onclick=()=>{
   const text=draft.entries[draft.index].card.line,picker=$('rsCardSplitPicker');picker.replaceChildren();splitOffset=null;
   $('rsCardEditContent').hidden=true;$('rsCardEditNeighbour').hidden=true;$('rsCardSplit').hidden=false;$('rsCardSplitApply').disabled=true;
   const words=[...text.matchAll(/\S+/g)];
   words.forEach((match,i)=>{
    if(i){const gap=document.createElement('button');gap.type='button';gap.className='rs-card-split-gap';gap.setAttribute('aria-label',`Split before word ${i+1}: ${match[0]}`);gap.setAttribute('aria-pressed','false');gap.textContent='¦';
     gap.onclick=()=>{splitOffset=match.index;picker.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===gap)));$('rsCardSplitApply').disabled=false;};picker.append(gap);}
    const word=document.createElement('span');word.textContent=match[0];picker.append(word);
   });
   picker.querySelector('button')?.focus();
  };
  $('rsCardSplitCancel').onclick=()=>refresh();
  $('rsCardSplitApply').onclick=()=>{if(splitOffset!==null)change('split',splitOffset);};
  $('rsCardEditSave').onclick=()=>{
   if(!model.dirty(draft)){close();return;}
   const result=api.save(model.result(draft),baseline);
   if(!result.ok){$('rsCardEditStatus').textContent=result.message;return;}
   close();
  };
  const beforeRender=render;
  render=function(){beforeRender();edit.disabled=!cards.length||pos>=order.length||order[pos]===undefined;};
  edit.disabled=!cards.length||pos>=order.length||order[pos]===undefined;
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
