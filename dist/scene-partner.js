(() => {
 'use strict';
 function init() {
  const core=window.rsScenePartnerCore,nav=window.rsScenePartnerNavigation;
  const tiles=document.querySelector('#ll-v12-learning .ll-rehearsal-tiles');
  if(!core||!nav||!tiles)return;
  const $=id=>document.getElementById(id);
  const page=document.createElement('section');page.id='rsScenePartner';page.className='ll-v12-panel';page.hidden=true;
  page.innerHTML=`
   <div class="ll-v12-panel-head"><button type="button" id="rsPartnerBack" class="ll-v12-back">Back</button><h2 tabindex="-1">Scene Partner</h2><button type="button" id="rsPartnerHome" class="ll-v12-home">Home</button></div>
   <p id="rsPartnerScript" class="rs-partner-script"></p>
   <div id="rsPartnerSetup">
    <p class="rs-partner-intro">Let the other characters speak, then deliver your lines hands-free.</p>
    <label class="rs-partner-field">Your character<select id="rsPartnerRole"></select></label>
    <p id="rsPartnerSection" class="rs-partner-small"></p>
    <details id="rsPartnerOptions" class="rs-partner-options"><summary>Options</summary><div class="rs-partner-fields">
     <label class="rs-partner-field">Start from<select id="rsPartnerStart"><option value="beginning">Beginning</option><option value="current">Current rehearsal card</option></select></label>
     <label class="rs-partner-field">Voices<select id="rsPartnerVoices"><option value="device">Device voices</option><option value="ai">Prepared AI voices</option></select></label>
     <label class="rs-partner-field">Speaking pace<select id="rsPartnerRate"><option value="0.8">Slower · 0.8×</option><option value="1">Natural · 1×</option><option value="1.15">Brisk · 1.15×</option><option value="1.3">Faster · 1.3×</option></select></label>
     <label class="rs-partner-field">Pause between turns<select id="rsPartnerPause"><option value="400">Short · 0.4 seconds</option><option value="800">Natural · 0.8 seconds</option><option value="1200">Room to breathe · 1.2 seconds</option><option value="2000">Long · 2 seconds</option></select></label>
     <label class="rs-partner-check"><input id="rsPartnerHide" type="checkbox" checked> Hide my lines</label>
     <p class="rs-partner-small">Character voices are set under Rehearsal Options, then Listen to script. Prepare AI audio there before choosing it here. Prompts use your device voice.</p>
    </div></details>
    <p id="rsPartnerSupport" class="rs-partner-small"></p>
    <p class="rs-partner-small">Your browser’s speech service may process microphone audio online. Rehearsal Studio does not save your microphone audio or recognised words.</p>
    <button type="button" id="rsPartnerLaunch" class="primary">Start Scene Partner</button>
   </div>
   <div id="rsPartnerSession" hidden>
    <div class="rs-partner-session-head"><strong id="rsPartnerPhase"></strong><span id="rsPartnerCount"></span></div>
    <div id="rsPartnerCard" class="rs-partner-card"><p id="rsPartnerSpeaker"></p><p id="rsPartnerLine"></p></div>
    <p id="rsPartnerStatus" role="status" aria-live="polite"></p>
    <p id="rsPartnerCue" class="rs-partner-cue"></p>
    <div class="rs-partner-controls">
     <button type="button" id="rsPartnerPausePlay" class="primary">Pause</button><button type="button" id="rsPartnerPrompt">Prompt</button>
     <button type="button" id="rsPartnerNext">Next line</button><button type="button" id="rsPartnerStop">Stop</button>
    </div>
    <div class="rs-partner-secondary"><button type="button" id="rsPartnerMic" aria-pressed="true">Hands-free: On</button><button type="button" id="rsPartnerRestart">Restart</button></div>
    <p class="rs-partner-small" id="rsPartnerCommand">Say “prompt” on its own when you need a few words.</p>
   </div>
   <div id="rsPartnerComplete" hidden><h3>Scene complete</h3><p>Take a breath. Ready for another run?</p><button type="button" id="rsPartnerAgain" class="primary">Rehearse again</button><button type="button" id="rsPartnerSettings">Back to options</button></div>
   <p id="rsPartnerSetupStatus" role="status" aria-live="polite"></p>`;
  nav.register(page);
  const launch=document.createElement('button');launch.type='button';launch.id='rsPartnerTile';launch.className='ll-v12-tile ll-rehearsal-tile';
  launch.innerHTML='<span class="ll-v12-icon" aria-hidden="true">🎙️</span><strong>Scene Partner</strong><small>Hands-free rehearsal and spoken prompts</small>';
  tiles.prepend(launch);
  let prefs={voices:'device',rate:1,pauseMs:800,hide:true};
  try{const p=JSON.parse(localStorage.getItem('rs-scene-partner-v1')||'null');if(p)prefs={...prefs,...p};}catch{}
  const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
  const supported=!!Speech&&window.isSecureContext!==false;
  let preparing=false,prepareId=0,source='device',hideLines=true,wakeLock=null,wakeRequest=0,shownPhase='';
  let prepared=new Map();
  function title(){return window.rsScriptTools?.current()?.title||'Current script';}
  function section(){return rehearsalSection?{start:rehearsalSection.start,end:Math.min(cards.length-1,rehearsalSection.end)}:{start:0,end:cards.length-1};}
  function currentStart(){const s=section(),current=order[pos];return Number.isInteger(current)&&current>=s.start&&current<=s.end?current:s.start;}
  function savePreferences(){
   prefs={voices:$('rsPartnerVoices').value,rate:Number($('rsPartnerRate').value)||1,pauseMs:Number($('rsPartnerPause').value)||800,hide:$('rsPartnerHide').checked};
   try{localStorage.setItem('rs-scene-partner-v1',JSON.stringify(prefs));}catch{}
  }
  $('rsPartnerVoices').value=prefs.voices==='ai'?'ai':'device';$('rsPartnerRate').value=String(prefs.rate);$('rsPartnerPause').value=String(prefs.pauseMs);$('rsPartnerHide').checked=!!prefs.hide;
  page.querySelectorAll('#rsPartnerOptions input,#rsPartnerOptions select').forEach(el=>el.addEventListener('change',savePreferences));
  function resetSetup(message=''){
   $('rsPartnerSetup').hidden=false;$('rsPartnerSession').hidden=true;$('rsPartnerComplete').hidden=true;
   $('rsPartnerSetupStatus').textContent=message;$('rsPartnerScript').textContent=title();
   const list=roles();$('rsPartnerRole').replaceChildren();
   for(const role of list){const option=document.createElement('option');option.value=role;option.textContent=role;$('rsPartnerRole').append(option);}
   $('rsPartnerRole').value=list.includes(selectedRole)?selectedRole:list[0]||'';
   const s=section();$('rsPartnerSection').textContent=rehearsalSection?`Selected section · cards ${s.start+1}–${s.end+1}`:`Whole script · ${cards.length} cards`;
   $('rsPartnerStart').options[0].textContent=rehearsalSection?'Beginning of section':'Beginning of script';
   $('rsPartnerStart').options[1].textContent=`Current rehearsal card · ${currentStart()+1}`;
   $('rsPartnerSupport').textContent=supported?'Allow the microphone when asked. Say “prompt” on its own for a little help.':'Hands-free is unavailable in this browser. Try opening the app in Chrome. You can still rehearse using Next line.';
   $('rsPartnerLaunch').disabled=!cards.length||!list.length;$('rsPartnerOptions').open=false;
  }
  function cancelPreparation(){prepareId++;preparing=false;$('rsPartnerLaunch').disabled=!cards.length;$('rsPartnerLaunch').textContent='Start Scene Partner';}
  function stopAll(){cancelPreparation();session.stop();stopReadAll();stopPartner();document.dispatchEvent(new Event('rs-stop-playback'));}
  function open(){stopAll();resetSetup();nav.open();page.querySelector('h2').focus({preventScroll:true});}
  launch.onclick=open;
  $('rsPartnerBack').onclick=()=>{stopAll();nav.back();};$('rsPartnerHome').onclick=()=>{stopAll();nav.home();};
  function releaseWake(){wakeRequest++;const lock=wakeLock;wakeLock=null;lock?.release().catch(()=>{});}
  async function keepAwake(){
   if(wakeLock||!navigator.wakeLock||document.visibilityState!=='visible')return;
   const request=++wakeRequest;try{const lock=await navigator.wakeLock.request('screen');if(request!==wakeRequest||!session.running||session.paused){await lock.release();return;}wakeLock=lock;lock.addEventListener('release',()=>{if(wakeLock===lock)wakeLock=null;});}catch{}
  }
  function say(text,role,rate,kind,done){
   let cancelled=false,settled=false,utterance=null,audio=null,url=null;
   const finish=error=>{if(cancelled||settled)return;settled=true;cleanup();done(error);};
   function cleanup(){if(audio){audio.onended=audio.onerror=null;audio.pause();audio.removeAttribute('src');audio=null;}if(url){URL.revokeObjectURL(url);url=null;}}
   if(kind==='partner'&&source==='ai'){
    const clip=prepared.get(session.index);
    if(!clip){queueMicrotask(()=>finish(new Error('Prepared audio is missing. Choose device voices or prepare this script’s AI audio')));}
    else{url=URL.createObjectURL(clip);audio=new Audio(url);audio.playbackRate=rate;audio.onended=()=>finish();audio.onerror=()=>finish(new Error('The prepared audio could not play'));audio.play().catch(error=>finish(error));}
   }else if(window.speechSynthesis&&window.SpeechSynthesisUtterance){
    utterance=makeUtterance(text,role);utterance.rate=Math.min(2,Math.max(.5,utterance.rate*rate));
    utterance.onend=()=>finish();utterance.onerror=e=>finish(new Error(e.error||'Device voice is unavailable'));
    window.speechSynthesis.cancel();window.speechSynthesis.speak(utterance);
   }else queueMicrotask(()=>finish(new Error('Device speech is unavailable in this browser')));
   return ()=>{cancelled=true;cleanup();if(utterance){utterance.onend=utterance.onerror=null;window.speechSynthesis?.cancel();}};
  }
  function update(state){
   if(page.hidden){releaseWake();return;}
   const live=state.running,complete=state.phase==='complete';
   $('rsPartnerSetup').hidden=live||complete;$('rsPartnerSession').hidden=!live;$('rsPartnerComplete').hidden=!complete;
   if(!live){releaseWake();if(!complete&&state.message)$('rsPartnerSetupStatus').textContent=state.message;return;}
   if(state.paused)releaseWake();else keepAwake();
   const mine=state.card&&session.speaker(state.card)===state.role;
   const phase=state.paused?'Paused':({speaking:'Partner speaking',listening:'Your turn',prompting:'Spoken prompt',waiting:'Next turn…'})[state.phase]||'Scene Partner';
   $('rsPartnerPhase').textContent=phase;$('rsPartnerCount').textContent=`${state.index-state.start+1} of ${state.end-state.start+1}`;
   $('rsPartnerSpeaker').textContent=session.speaker(state.card);
   $('rsPartnerLine').textContent=state.phase==='prompting'?state.prompt:(mine&&hideLines?'Your turn — say your line aloud':core.dialogue(state.card.line));
   $('rsPartnerCard').classList.toggle('rs-partner-your-turn',mine);
   // Status updates describe state, never echo or retain the recognised dialogue.
   if(shownPhase!==state.phase||$('rsPartnerStatus').textContent!==state.message){$('rsPartnerStatus').textContent=state.message;shownPhase=state.phase;}
   const previous=session.cards.slice(state.start,state.index).reverse().find(c=>session.speaker(c)!==state.role);
   $('rsPartnerCue').textContent=mine&&previous?'Last cue: '+core.dialogue(previous.line):'';$('rsPartnerCue').hidden=!mine||!previous;
   $('rsPartnerPausePlay').textContent=state.paused?'Resume':'Pause';$('rsPartnerPrompt').disabled=!mine||state.phase==='prompting';
   $('rsPartnerMic').textContent='Hands-free: '+(state.handsFree?'On':'Off');$('rsPartnerMic').setAttribute('aria-pressed',String(state.handsFree));$('rsPartnerMic').disabled=!supported;
   $('rsPartnerCommand').textContent=state.handsFree?'Say “prompt” on its own when you need a few words.':'Tap Prompt for help, or Next line when you have finished.';
  }
  const session=new core.Session({recognitionFactory:supported?()=>new Speech():null,say,onChange:update});
  async function start(){
   if(preparing)return;savePreferences();const role=$('rsPartnerRole').value,s=section();
   const start=$('rsPartnerStart').value==='current'?currentStart():s.start;
   if(!cards.slice(start,s.end+1).some(c=>roleOf(c)===role)){$('rsPartnerSetupStatus').textContent='This character has no lines in the selected passage. Choose another character or starting point.';return;}
   stopAll();const request=++prepareId,signature=JSON.stringify(cards);prepared=new Map();source=prefs.voices;hideLines=prefs.hide;
   if(source==='ai'){
    preparing=true;$('rsPartnerLaunch').disabled=true;$('rsPartnerLaunch').textContent='Checking prepared audio…';
    try{
     for(let i=start;i<=s.end;i++){
      if(roleOf(cards[i])===role)continue;
      const clip=await window.rsPreparedVoices?.getClip(cards[i]);
      if(request!==prepareId||page.hidden)return;
      if(!clip?.size||(!/^audio\//i.test(clip.type)&&clip.type!=='application/octet-stream'))throw new Error('Some AI audio is missing. Prepare this script’s audio under Listen to script, or choose Device voices.');
      prepared.set(i,clip);
     }
    }catch(error){if(request===prepareId){cancelPreparation();$('rsPartnerSetupStatus').textContent=error.message;}return;}
   }
   if(request!==prepareId||page.hidden)return;
   if(signature!==JSON.stringify(cards)){cancelPreparation();resetSetup('The script changed. Start again with the current script.');return;}
   preparing=false;$('rsPartnerLaunch').disabled=false;$('rsPartnerLaunch').textContent='Start Scene Partner';$('rsPartnerSetupStatus').textContent='';
   selectedRole=role;$('roleSelect').value=role;orderCards();persist();
   session.start({cards,role,start,end:s.end,rate:prefs.rate,pauseMs:prefs.pauseMs,handsFree:supported});
  }
  $('rsPartnerLaunch').onclick=start;$('rsPartnerAgain').onclick=()=>session.restart();
  $('rsPartnerSettings').onclick=()=>{session.stop();resetSetup();};
  $('rsPartnerPausePlay').onclick=()=>session.paused?session.resume():session.pause();
  $('rsPartnerPrompt').onclick=()=>session.promptLine();$('rsPartnerNext').onclick=()=>session.next();
  $('rsPartnerStop').onclick=()=>{session.stop();resetSetup('Rehearsal stopped.');};
  $('rsPartnerRestart').onclick=()=>session.restart();$('rsPartnerMic').onclick=()=>session.setHandsFree(!session.handsFree);
  document.addEventListener('rs-page-shown',event=>{
   if(event.detail!=='scenePartner'){cancelPreparation();if(session.running)session.stop();releaseWake();}
   else if(!session.running&&session.phase!=='complete')resetSetup();
   else update(session.snapshot());
  });
  // Contextual Help also hides the panel. Never leave a microphone running behind it.
  new MutationObserver(()=>{if(page.hidden){cancelPreparation();if(session.running)session.stop();releaseWake();}}).observe(page,{attributes:true,attributeFilter:['hidden']});
  document.addEventListener('rs-script-changing',()=>{session.stop();cancelPreparation();});
  document.addEventListener('rs-cards-edited',()=>{session.stop();cancelPreparation();});
  document.addEventListener('rs-stop-playback',()=>{if(session.running)session.stop();});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible'){cancelPreparation();if(session.running)session.pause('Paused while the app is in the background. Tap Resume when you return.');releaseWake();}});
  window.addEventListener('pagehide',()=>{session.stop();cancelPreparation();releaseWake();});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
