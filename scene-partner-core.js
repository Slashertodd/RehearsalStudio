/* Turn-taking and matching are independent of the page and browser services. */
(() => {
 'use strict';
 const contractions = {"can't":"cannot","won't":"will not","don't":"do not","doesn't":"does not","didn't":"did not","isn't":"is not","aren't":"are not","wasn't":"was not","weren't":"were not","haven't":"have not","hasn't":"has not","hadn't":"had not","couldn't":"could not","wouldn't":"would not","shouldn't":"should not","mustn't":"must not","i'm":"i am","you're":"you are","we're":"we are","they're":"they are","it's":"it is","that's":"that is","there's":"there is","what's":"what is","he's":"he is","she's":"she is","i've":"i have","you've":"you have","we've":"we have","they've":"they have","i'll":"i will","you'll":"you will","he'll":"he will","she'll":"she will","we'll":"we will","they'll":"they will","let's":"let us"};
 function dialogue(text) { return String(text || '').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').trim(); }
 function words(text) {
  return dialogue(text).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[’‘]/g,"'")
   .replace(/[\p{L}\p{N}]+(?:'[\p{L}\p{N}]+)?/gu,w=>contractions[w]||w.replace(/'/g,''))
   .match(/[\p{L}\p{N}]+/gu) || [];
 }
 function analyse(expected, heard) {
  const a=words(expected), b=words(heard).slice(-Math.max(60,a.length*3));
  if(!a.length || !b.length) return {complete:false,coverage:0,next:0};
  // Ordered alignment accepts recognition slips without accepting an early fragment.
  let row=Array(b.length+1).fill(0);
  for(const word of a) { const next=[0]; for(let j=1;j<=b.length;j++) next[j]=word===b[j-1]?row[j-1]+1:Math.max(row[j],next[j-1]); row=next; }
  const coverage=row[b.length]/a.length;
  const tail=a.slice(-Math.min(3,a.length));
  let t=0; for(const word of b.slice(-Math.max(6,tail.length+2))) if(word===tail[t])t++;
  const complete=coverage>=(a.length<=5?1:.8) && t===tail.length && b.length>=Math.ceil(a.length*.8);
  // A conservative prefix is also useful when choosing a small spoken prompt.
  let cursor=0; for(const word of b) { if(word===a[cursor])cursor++; if(cursor===a.length)break; }
  return {complete,coverage,next:cursor};
 }
 function promptText(text,heard) {
  const raw=dialogue(text).match(/\S+/g)||[];
  const cursor=analyse(text,heard).next;
  let n=0,start=0;
  for(;start<raw.length;start++){const size=words(raw[start]).length;if(n+size>cursor)break;n+=size;}
  if(start>=raw.length)start=0;
  return raw.slice(start,start+5).join(' ');
 }
 const isCommand = text => /^(?:please )?prompt(?: please)?$/.test(words(text).join(' '));
 const errors={
  'not-allowed':'Microphone access was blocked. Allow the microphone in your browser, then Resume, or turn Hands-free off.',
  'service-not-allowed':'Voice recognition is unavailable here. Open the app in Chrome, or turn Hands-free off.',
  'audio-capture':'The microphone is unavailable. Check whether another app is using it, or turn Hands-free off.',
  network:'Voice recognition lost its connection. Check your internet connection, then Resume, or turn Hands-free off.',
  'language-not-supported':'English voice recognition is unavailable in this browser. Turn Hands-free off to continue by touch.'
 };
 class Session {
  constructor({recognitionFactory,say,onChange=()=>{},clock=globalThis}) {
   this.factory=recognitionFactory;this.say=say;this.onChange=onChange;this.clock=clock;
   this.running=false;this.paused=false;this.phase='ready';this.turn=0;this.listenId=0;
   this.recognizer=null;this.cancelSpeech=null;this.timers=new Map();this.heard='';this.index=0;
  }
  snapshot(){return {running:this.running,paused:this.paused,phase:this.phase,index:this.index,start:this.startIndex,end:this.endIndex,heard:this.heard,message:this.message||'',prompt:this.prompt||'',handsFree:this.handsFree,card:this.cards?.[this.index],role:this.role};}
  emit(message){if(message!==undefined)this.message=message;this.onChange(this.snapshot());}
  timer(name,fn,ms){this.clearTimer(name);const token=this.turn;this.timers.set(name,this.clock.setTimeout(()=>{this.timers.delete(name);if(token===this.turn&&this.running&&!this.paused)fn();},ms));}
  clearTimer(name){if(this.timers.has(name)){this.clock.clearTimeout(this.timers.get(name));this.timers.delete(name);}}
  stopListening(){this.listenId++;const r=this.recognizer;this.recognizer=null;if(r){r.onresult=r.onend=r.onerror=r.onstart=null;try{r.abort();}catch{}}this.clearTimer('restart');}
  interrupt(){this.turn++;for(const name of [...this.timers.keys()])this.clearTimer(name);this.stopListening();const cancel=this.cancelSpeech;this.cancelSpeech=null;cancel?.();}
  start({cards,role,start=0,end=cards.length-1,rate=1,pauseMs=800,handsFree=true}) {
   this.interrupt();this.cards=cards.map(c=>({...c}));this.role=role;
   this.startIndex=Math.max(0,Math.min(cards.length-1,start));this.endIndex=Math.max(this.startIndex,Math.min(cards.length-1,end));
   this.index=this.startIndex;this.rate=rate;this.pauseMs=pauseMs;this.handsFree=!!(handsFree&&this.factory);
   this.running=!!cards.length;this.paused=false;this.heard='';this.prompt='';
   if(this.running)this.step();else{this.phase='ready';this.emit('Select a script to begin.');}
  }
  step(){
   if(!this.running||this.paused)return;
   if(this.index>this.endIndex){this.interrupt();this.running=false;this.phase='complete';this.emit('Scene complete. Well done!');return;}
   const card=this.cards[this.index];this.prompt='';
   if(this.speaker(card)===this.role){this.phase='listening';this.emit(this.handsFree?'Your turn. Say your line, or say “prompt” on its own for help.':'Your turn. Say your line, then tap Next line.');if(this.handsFree)this.listen();}
   else{this.phase='speaking';this.emit(this.speaker(card)+' is speaking…');this.speak(dialogue(card.line),this.speaker(card),'partner',()=>{this.phase='waiting';this.emit('Next turn…');this.timer('next',()=>this.next(),this.pauseMs);});}
  }
  speaker(card){return (card?.character||card?.speaker||'Sherlock').trim()||'Sherlock';}
  speak(text,role,kind,done){
   const token=this.turn;
   if(!text){done();return;}
   try{this.cancelSpeech=this.say(text,role,this.rate,kind,error=>{
    if(token!==this.turn||!this.running||this.paused)return;
    this.cancelSpeech=null;
    if(error){this.pause('Speech stopped: '+(error.message||error)+'. Tap Resume to retry, or Next line to continue.');return;}
    done();
   });}catch(error){this.pause('Speech could not start: '+error.message);}
  }
  next(){if(!this.running)return;this.interrupt();this.index++;this.heard='';this.prompt='';this.paused=false;this.step();}
  pause(message='Paused. Resume when you are ready.'){if(!this.running)return;this.interrupt();this.paused=true;this.phase='paused';this.emit(message);}
  resume(){if(!this.running||!this.paused)return;this.interrupt();this.paused=false;this.step();}
  stop(message='Rehearsal stopped.'){this.interrupt();this.running=false;this.paused=false;this.phase='ready';this.emit(message);}
  restart(){if(!this.cards?.length)return;this.interrupt();this.index=this.startIndex;this.running=true;this.paused=false;this.heard='';this.step();}
  setHandsFree(value){this.handsFree=!!(value&&this.factory);if(this.running){this.interrupt();this.paused=false;this.step();}else this.emit();}
  promptLine(){
   if(!this.running||this.speaker(this.cards[this.index])!==this.role)return;
   this.interrupt();this.paused=false;this.prompt=promptText(this.cards[this.index].line,this.heard);this.phase='prompting';this.emit('Here are the next few words…');
   this.speak(this.prompt,this.role,'prompt',()=>{this.phase='waiting';this.emit('Your turn again…');this.timer('prompt',()=>{this.prompt='';this.step();},350);});
  }
  listen(){
   if(!this.handsFree||!this.running||this.paused)return;
   this.stopListening();const token=this.turn,id=this.listenId,base=this.heard;
   let r;try{r=this.factory();}catch{this.pause('Voice recognition could not start. Turn Hands-free off to continue by touch.');return;}
   this.recognizer=r;r.lang='en-GB';r.continuous=true;r.interimResults=true;r.maxAlternatives=3;
   const current=()=>token===this.turn&&id===this.listenId&&this.running&&!this.paused&&this.handsFree;
   r.onresult=event=>{
    if(!current())return;
    const chunks=[];let final=true;
    for(let i=0;i<event.results.length;i++){
     const result=event.results[i],text=result[0]?.transcript||'';
     if(result.isFinal&&isCommand(text)&&!isCommand(this.cards[this.index].line)){this.promptLine();return;}
     if(!result.isFinal&&isCommand(text)&&!isCommand(this.cards[this.index].line))continue;
     chunks.push(text);final=final&&result.isFinal;
    }
    this.heard=[base,...chunks].filter(Boolean).join(' ').split(/\s+/).slice(-Math.max(100,words(this.cards[this.index].line).length*3)).join(' ');
    this.emit();const match=analyse(this.cards[this.index].line,this.heard);
    this.clearTimer('match');
    if(match.complete)this.timer('match',()=>this.next(),Math.max(300,this.pauseMs)+(final?0:650));
   };
   r.onerror=event=>{
    if(!current())return;
    if(event.error==='no-speech'||event.error==='aborted')return;
    this.pause(errors[event.error]||'Voice recognition stopped. Tap Resume to retry, or turn Hands-free off.');
   };
   r.onend=()=>{if(!current())return;this.recognizer=null;this.timer('restart',()=>this.listen(),250);};
   try{r.start();}catch{this.pause('The microphone could not start. Tap Resume, or turn Hands-free off.');}
  }
 }
 window.rsScenePartnerCore={words,dialogue,analyse,promptText,Session};
})();
