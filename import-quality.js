/* Import review: source coverage is a check, not a claim of transcription accuracy. */
(()=>{
 const el=(tag,text,parent)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(parent)parent.append(node);return node;};
 const button=(text,parent,handler)=>{const b=el('button',text,parent);b.type='button';b.onclick=handler;return b;};
 const normalName=name=>name.replace(/\s*\((?:CONT['’]?D|CONTINUED|O\.?S\.?|V\.?O\.?)\)\s*$/i,'').trim().replace(/\s+/g,' ').toLocaleLowerCase();
 window.rsImportQuality={normalName,mount({list,raw,oneSpeaker,pageReport,getChoices,remember,draw,extract,split}){
  list.parentElement.querySelector('.rs-import-quality')?.remove();
  const root=el('section');root.className='rs-import-quality';root.setAttribute('aria-label','Import checks');list.before(root);
  el('h3','Check your import',root);
  const summary=el('p','',root);summary.setAttribute('role','status');
  const notes=el('p','These checks help you find import problems. They cannot confirm every word was recognised correctly. Your saved script is unchanged until you save.',root);
  notes.className='rs-import-hint';
  const audit=[];if(!oneSpeaker)extract(raw,audit);
  const excluded=audit.filter(x=>x.reason!=='Dialogue'&&x.reason!=='Character cue');
  const pdf=pageReport?.text===raw?pageReport:null;
  const warnings=el('div',undefined,root);
  if(pdf){
   const scans=pdf.pages.filter(p=>p.ocr).length;
   el('p',`${pdf.pages.length} PDF pages processed${scans?`; text recognition used on ${scans}`:''}.`,warnings);
   const empty=pdf.pages.filter(p=>p.characters<30).map(p=>p.page);
   if(empty.length)el('p',`Check PDF ${empty.length===1?'page':'pages'} ${empty.join(', ')}: little or no text was recovered. Compare these pages with your original before saving.`,warnings).className='rs-import-warning';
  }
  const cast=el('details',undefined,root);el('summary','Confirm characters',cast);
  el('p','Check the names below. Rename a character or combine spelling variants across all their cards. Nothing is combined automatically.',cast);
  const castRows=el('div',undefined,cast);
  const confirmStatus=el('p','Characters not yet confirmed.',cast);
  let confirmedSignature='';
  const signature=()=>JSON.stringify(getChoices().filter(c=>c.keep).map(c=>c.card.character||'Speaker'));
  button('Confirm characters',cast,()=>{confirmedSignature=signature();refresh();});
  const excludedPanel=el('details',undefined,root);
  const excludedSummary=el('summary','',excludedPanel);
  el('p','This text did not become dialogue cards. Headings and directions are normally excluded. Recover any missing dialogue and choose its speaker; it will return to its original position.',excludedPanel);
  const filterLabel=el('label','Show ',excludedPanel),filter=el('select',undefined,filterLabel);
  for(const [value,label] of [['all','All excluded text'],['check','Passages needing a closer look']]){const o=el('option',label,filter);o.value=value;}
  filter.setAttribute('aria-label','Filter excluded text');
  const excludedRows=el('div',undefined,excludedPanel);
  const issueCount=()=>excluded.filter(x=>x.reason.includes('check')&&!getChoices().some(c=>c.keep&&c.card.importRecovery===x.sourceLine)).length;
  function renderCast(){
   castRows.replaceChildren();const choices=getChoices();const names=[...new Set(choices.filter(c=>c.keep).map(c=>c.card.character||'Speaker'))];
   names.forEach(name=>{
    const row=el('div',undefined,castRows);row.className='rs-cast-row';
    const count=choices.filter(c=>c.keep&&(c.card.character||'Speaker')===name).length;
    el('strong',`${name} · ${count} ${count===1?'card':'cards'}`,row);
    const variants=names.filter(n=>n!==name&&normalName(n)===normalName(name));
    if(variants.length)el('p',`Possible match: ${variants.join(', ')}. Check before combining.`,row).className='rs-import-warning';
    const label=el('label','Use character name',row),input=el('input',undefined,label);input.value=name;input.maxLength=100;input.setAttribute('aria-label',`Rename ${name}`);
    const result=el('p','',row);result.setAttribute('role','status');
    button('Apply to all cards',row,()=>{
     const value=input.value.trim();if(!value){result.textContent='Enter a character name.';return;}if(value===name){result.textContent='Name unchanged.';return;}
     if(names.includes(value)&&!confirm(`Combine all ${name} cards with ${value}? You can undo this change.`))return;
     remember();choices.forEach(c=>{if((c.card.character||'Speaker')===name)c.card.character=value;});confirmedSignature='';draw();
    });
   });
  }
  function renderExcluded(){
   excludedRows.replaceChildren();const choices=getChoices(),names=[...new Set(choices.filter(c=>c.keep).map(c=>c.card.character||'Speaker'))];
   const visible=excluded.filter(x=>filter.value!=='check'||x.reason.includes('check'));
   if(!visible.length)el('p',oneSpeaker?'One speaker mode keeps all non-empty source text for card review. Untick any directions you do not want.':'No excluded passages in this view.',excludedRows);
   visible.forEach(item=>{
    const row=el('div',undefined,excludedRows);row.className='rs-excluded-row';
    el('small',`Source line ${item.sourceLine+1} · ${item.reason}`,row);el('p',item.text,row);
    const recovered=choices.some(c=>c.keep&&c.card.importRecovery===item.sourceLine);
    if(recovered){el('p','Recovered into cards. Use Undo above to reverse the recovery.',row);return;}
    const label=el('label','Speaker',row),select=el('select',undefined,label);select.setAttribute('aria-label',`Speaker for source line ${item.sourceLine+1}`);
    const blank=el('option','Choose a character',select);blank.value='';
    names.forEach(n=>{const o=el('option',n,select);o.value=n;});const other=el('option','New character…',select);other.value='__new__';
    if(names.includes(item.character))select.value=item.character;
    const status=el('p','',row);status.setAttribute('role','status');
    button('Recover as dialogue',row,()=>{
     let name=select.value;if(name==='__new__')name=prompt('Character name')?.trim();
     if(!name){status.textContent='Choose or enter the character speaking this text.';return;}
     const cards=split([{character:name,line:item.text,sourceLine:item.sourceLine,importRecovery:item.sourceLine}]);
     remember();const position=choices.findIndex(c=>Number.isFinite(c.card.sourceLine)&&c.card.sourceLine>item.sourceLine);
     const recoveredCards=cards.map((card,i)=>({card:{...card,id:`recovered-${item.sourceLine}-${i}`},keep:true,mergeTarget:null}));
     choices.splice(position<0?choices.length:position,0,...recoveredCards);confirmedSignature='';draw();
    });
   });
  }
  filter.onchange=renderExcluded;
  function refresh(){
   const choices=getChoices().filter(c=>c.keep),roles=new Set(choices.map(c=>c.card.character||'Speaker'));
   const outstanding=issueCount();summary.textContent=`${choices.length} included cards · ${roles.size} ${roles.size===1?'character':'characters'} · ${outstanding} excluded ${outstanding===1?'passage needs':'passages need'} a closer look.`;
   confirmStatus.textContent=confirmedSignature===signature()&&choices.length?'Characters confirmed.':'Characters not yet confirmed.';
   excludedSummary.textContent=`Check excluded text (${excluded.length})`;
   renderCast();renderExcluded();
  }
  return {refresh};
 }};
})();
