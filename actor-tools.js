/* Script-specific actor tools. Stored with each script and included in library backups. */
(()=>{
function init(){
 const $=id=>document.getElementById(id), api=window.rsScriptTools;
 const screen=$('rehearsalScreen'),menu=$('llMoreMenu');
 let returnFocus=null,tool='',editingId='',performance=false,controlsVisible=true;
 const dialog=document.createElement('dialog');dialog.id='rsActorDialog';
 dialog.innerHTML='<form method="dialog" class="rs-actor-panel"><div class="rs-actor-heading"><h2 id="rsActorTitle"></h2><button type="button" id="rsActorBack">Back</button></div><p id="rsActorScript"></p><div id="rsActorBody"></div><p id="rsActorMessage" role="status" aria-live="polite"></p><div id="rsActorActions" class="rs-actor-actions"></div></form>';
 dialog.setAttribute('aria-labelledby','rsActorTitle');document.body.append(dialog);
 const body=$('rsActorBody'),actions=$('rsActorActions'),message=$('rsActorMessage');
 const data=()=>structuredClone(api.current()?.actorTools||{});
 function close(){dialog.close();returnFocus?.focus?.();}
 $('rsActorBack').onclick=close;
 dialog.addEventListener('keydown',e=>{e.stopPropagation()});
 dialog.addEventListener('close',()=>returnFocus?.focus?.());
 dialog.querySelector('form').addEventListener('submit',e=>e.preventDefault());
 function button(text,fn,parent=actions){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;parent.append(b);return b;}
 function field(label,type,id,parent=body){const l=document.createElement('label');l.textContent=label;const input=document.createElement(type==='textarea'?'textarea':type==='select'?'select':'input');if(input.tagName==='INPUT')input.type=type;input.id=id;l.append(input);parent.append(l);return input;}
 function option(select,value,text){const o=document.createElement('option');o.value=value;o.textContent=text;select.append(o);}
 function save(next){if(api.current()?.id!==editingId){message.textContent='The selected script changed. Close this page and try again.';return false;}if(!api.saveTools(next)){message.textContent='Changes could not be saved. Please try again.';return false;}message.textContent='Saved to this script on this device.';refreshCountdown();return true;}
 function daysText(date){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return '';
  const [y,m,d]=date.split('-').map(Number),now=new Date();
  const days=Math.round((Date.UTC(y,m-1,d)-Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()))/86400000);
  if(!Number.isFinite(days))return '';
  return days===0?'Audition today':days>0?`${days} ${days===1?'day':'days'} until your audition`:`Audition was ${-days} ${days===-1?'day':'days'} ago`;
 }
 function open(kind,options={}){
  if(!api.current()||!cards.length){alert('Select an imported script first.');return;}
  if(kind==='section'){stopPlayback();}
  returnFocus=document.activeElement;tool=kind;editingId=api.current().id;body.replaceChildren();actions.replaceChildren();message.textContent='';
  $('rsActorScript').textContent=api.current().title;
  $('rsActorBack').textContent=kind==='section'?'Back':'Back to Prepare';
  $('rsActorTitle').textContent={audition:'Audition countdown',notebook:'Character notebook',section:'Practise a section'}[kind];
  if(kind==='audition'){
   const date=field('Audition date','date','rsAuditionDate');date.value=data().auditionDate||'';
   const preview=document.createElement('p');preview.className='rs-countdown';body.append(preview);
   const update=()=>preview.textContent=daysText(date.value)||'Choose a date to see your countdown.';date.oninput=update;update();
   button('Save date',()=>{const next=data();next.auditionDate=date.value;save(next);}).className='primary';
   button('Remove date',()=>{const next=data();delete next.auditionDate;if(save(next)){date.value='';update();}});
  }else if(kind==='notebook'){
   const select=field('Character','select','rsNotebookCharacter');roles().forEach(r=>option(select,r,r));select.value=selectedRole;
   const fields={};for(const [key,label] of [['background','Background'],['relationships','Relationships'],['intentions','Intentions and objectives'],['notes','Other character notes']]){fields[key]=field(label,'textarea','rsNotebook'+key);fields[key].rows=3;fields[key].maxLength=30000;}
   let character=select.value,notes=data().characters||{};
   function stash(){notes[character]=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value]));}
   function fill(){for(const [k,v] of Object.entries(fields))v.value=(Object.hasOwn(notes,character)?notes[character]?.[k]:'')||'';}
   // Null-prototype map also handles character names such as "constructor" safely.
   notes=Object.assign(Object.create(null),notes);fill();
   select.onchange=()=>{stash();character=select.value;fill();message.textContent='Select Save notebook to keep your changes.';};
   button('Save notebook',()=>{stash();const next=data();next.characters=notes;save(next);}).className='primary';
   message.textContent='Notes are saved separately for each character. Select Save notebook when finished.';
  }else{
   const help=document.createElement('p');help.textContent='Choose the first and last cards. This rehearses the passage in script order, including all characters. You can repeat it or continue with the script afterwards.';body.append(help);
   const start=field('Starting card','select','rsSectionStart'),end=field('Ending card','select','rsSectionEnd');
   cards.forEach((c,i)=>{const label=`${i+1}. ${roleOf(c)}: ${c.line.slice(0,100)}`;option(start,i,label);option(end,i,label);});
   start.value=rehearsalSection?.start??order[pos]??0;end.value=rehearsalSection?.end??cards.length-1;
   button(options.onSelect?'Use section':'Start section',()=>{
    const a=Number(start.value),b=Number(end.value);if(a>b){message.textContent='The ending card must be at or after the starting card.';end.focus();return;}
    stopPlayback();rehearsalSection={start:a,end:b};viewMode='scene';practiceOnly=false;shuffled=false;$('shuffle').textContent='Shuffle: Off';
    orderCards();persist();close();if(options.onSelect)options.onSelect();else $('startRehearsalTop').click();render();
   }).className='primary';
   if(rehearsalSection)button('Return to whole script',()=>{continueScript(false);close();});
  }
  if(!dialog.open)dialog.showModal();
 }
 window.rsOpenTool=open;
 function stopPlayback(){stopReadAll();stopPartner();$('studioStop')?.click();document.dispatchEvent(new Event('rs-stop-playback'));}
 const sectionButton=button('Practise a section',()=>{menu.hidden=true;$('llMoreButton').setAttribute('aria-expanded','false');open('section');},menu);sectionButton.id='rsSectionMenu';
 const sectionBar=document.createElement('div');sectionBar.id='rsSectionBar';sectionBar.hidden=true;sectionBar.setAttribute('aria-label','Section practice');
 const sectionLabel=document.createElement('span');sectionLabel.setAttribute('role','status');sectionBar.append(sectionLabel);
 button('Change section',()=>open('section'),sectionBar);
 const leave=button('Whole script',()=>continueScript(false),sectionBar);
 screen.querySelector('.stage').before(sectionBar);
 const endActions=document.createElement('div');endActions.id='rsSectionEndActions';endActions.hidden=true;
 button('Repeat section',()=>{pos=0;revealed=false;render();},endActions);
 button('Continue script',()=>continueScript(true),endActions);
 screen.querySelector('.stage').append(endActions);
 function continueScript(after){
  stopPlayback();const target=after?(rehearsalSection?.end??-1)+1:(order[pos]??rehearsalSection?.start??0);
  rehearsalSection=null;orderCards();pos=order.findIndex(i=>i>=target);if(pos<0)pos=order.length;revealed=false;render();
 }
 const oldRender=render;render=function(){
  if(rehearsalSection&&rehearsalSection.end>=cards.length)rehearsalSection=null;
  oldRender();sectionBar.hidden=!rehearsalSection;endActions.hidden=!rehearsalSection||pos<order.length;
  if(rehearsalSection){sectionLabel.textContent=`Section · cards ${rehearsalSection.start+1}–${rehearsalSection.end+1}`;
   if(pos>=order.length){$('turnLabel').textContent='SECTION COMPLETE';$('beat').textContent='End of section';$('line').textContent='END OF SECTION';$('hint').textContent='Repeat this passage or continue with the script.';$('count').textContent='Section complete';$('llCompactCounter').textContent='Section complete';$('progressText').textContent=`${order.filter(i=>learnt.has(i)).length} of ${order.length} selected lines learnt · End of section`;}
  }
 };
 const perfButton=$('llFocusButton');perfButton.textContent='Performance mode';perfButton.title='Hide controls during your performance; double tap the top of the card to show them again';
 const perfBar=document.createElement('div');perfBar.id='rsPerformanceBar';perfBar.hidden=true;
 button('Hide controls',()=>setPerformance(true,false),perfBar);
 button('Exit performance mode',()=>setPerformance(false,true),perfBar);
 screen.prepend(perfBar);
 const performanceTop=document.createElement('div');performanceTop.id='rsPerformanceTop';performanceTop.textContent='Double tap here for controls';$('card').prepend(performanceTop);
 let lastTopTap=null;
 function setPerformance(active,visible){lastTopTap=null;performance=active;controlsVisible=visible;screen.classList.remove('ll-focus');screen.classList.toggle('rs-performance',active);screen.classList.toggle('rs-controls-hidden',active&&!visible);document.body.classList.toggle('rs-performance-hidden',active&&!visible);perfBar.hidden=!active||!visible;perfButton.textContent=active?'Exit performance mode':'Performance mode';scheduleDialogueFit();}
 perfButton.onclick=()=>{menu.hidden=true;$('llMoreButton').setAttribute('aria-expanded','false');setPerformance(!performance,false);};
 // Keep navigation and press-and-hold reveal untouched below the top strip.
 screen.addEventListener('pointerdown',e=>{if(performance&&!controlsVisible&&performanceTop.contains(e.target))e.stopImmediatePropagation();},true);
 screen.addEventListener('click',e=>{
  if(!performance||controlsVisible)return;
  if(!performanceTop.contains(e.target)){lastTopTap=null;return;}
  e.preventDefault();e.stopImmediatePropagation();
  const now=Date.now();
  if(lastTopTap&&now-lastTopTap.time<=400&&Math.hypot(e.clientX-lastTopTap.x,e.clientY-lastTopTap.y)<=48){setPerformance(true,true);}
  else lastTopTap={time:now,x:e.clientX,y:e.clientY};
 },true);
 screen.addEventListener('dblclick',e=>{if(performanceTop.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();}},true);
 document.addEventListener('keydown',e=>{if(performance&&!controlsVisible&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();setPerformance(true,true);}},true);
 $('backToOptions').addEventListener('click',()=>setPerformance(false,true));
 document.addEventListener('rs-script-changing',()=>{setPerformance(false,true);if(dialog.open)close();});
 function refreshCountdown(){
  const dashboard=$('ll-v12-dashboard');if(!dashboard)return;
  let countdown=$('rsHomeCountdown');if(!countdown){countdown=document.createElement('p');countdown.id='rsHomeCountdown';countdown.className='rs-countdown';countdown.setAttribute('role','status');dashboard.querySelector('.ll-v12-resume')?.after(countdown);}
  const scene=api.current(),text=daysText(scene?.actorTools?.auditionDate);countdown.hidden=!text;countdown.textContent=text?`${scene.title} · ${text}`:'';
 }
 const saved=$('llSavedScriptsList');if(saved)new MutationObserver(refreshCountdown).observe(saved,{childList:true,subtree:true});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshCountdown();});setInterval(refreshCountdown,60000);
 const learning=$('ll-v12-learning');const tile=document.createElement('button');tile.type='button';tile.className='ll-v12-tile ll-rehearsal-tile';tile.id='rsSectionOptions';tile.innerHTML='<strong>Practise a section</strong><small>Repeat a chosen passage</small>';tile.onclick=()=>open('section');(learning?.querySelector('.ll-rehearsal-tiles')||learning)?.append(tile);
 render();refreshCountdown();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
