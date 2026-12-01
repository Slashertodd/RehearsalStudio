const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
class Node {constructor(tag){this.tag=tag;this.children=[];this.attributes={};this.disabled=false;this.isConnected=true;}setAttribute(k,v){this.attributes[k]=v;}append(...nodes){this.children.push(...nodes);}addEventListener(k,fn){this[k]=fn;}showModal(){this.open=true;}close(){this.open=false;}remove(){this.isConnected=false;}focus(){}}
const body=new Node('body'),focus=new Node('button');let timers=0;
const ctx=vm.createContext({document:{body,activeElement:focus,createElement:t=>new Node(t)},AbortController,Date,setInterval(){timers++;return 1;},clearInterval(){timers--;}});
const start=html.indexOf('function startAiProgress('),end=html.indexOf('async function analyseViaNetlify(',start);
vm.runInContext(html.slice(start,end),ctx);
const progress=ctx.startAiProgress('Test generation');const dialog=body.children.at(-1);
assert.equal(dialog.open,true);assert.equal(timers,1);progress.update('Completed 20 of 40',20,40);
const bar=dialog.children.find(x=>x.tag==='progress');assert.equal(bar.max,40);assert.equal(bar.value,20);assert.equal(bar.hidden,false);
dialog.children.find(x=>x.tag==='button').onclick();assert.equal(progress.signal.aborted,true);progress.close();assert.equal(dialog.isConnected,false);assert.equal(timers,0);
for(const outcome of ['failure','cancel','success']){
 const nodes={};const node=id=>nodes[id]??=(new Node('div'));let activeProgress;
 const cards=[{id:'one',character:'MARK',line:'Hello.'}];let persisted=false;
 const env={cards,confirm:()=>true,roleOf:c=>c.character,$:node,startAiProgress(){return activeProgress={signal:{aborted:outcome==='cancel'},update(){},close(){this.closed=true;}};},fetch:async()=>{if(outcome!=='success')throw Error('Test failure');return {ok:true,json:async()=>({cards:[{id:'one',beat:'Listen',emotion:'Calm',sub:'Think',action:'Wait'}]})};},stopPartner(){},persist(){persisted=true;},render(){}};
 node('importer').classList={remove(){}};
 const context=vm.createContext(env);const fEnd=html.indexOf("$('serverAnalyse').onclick",end);
 vm.runInContext(html.slice(end,fEnd),context);
 (async()=>{const button=node('run'),status=node('status');await context.analyseViaNetlify(cards,status,button,true);assert.equal(button.disabled,false);assert.equal(activeProgress.closed,true);assert.equal(persisted,outcome==='success');if(outcome==='cancel')assert.match(status.textContent,/cancelled/);else if(outcome==='failure')assert.match(status.textContent,/failed/);else assert.match(status.textContent,/Added AI/);})().catch(e=>{console.error(e);process.exitCode=1;});
}
console.log('AI progress checks: modal lifecycle, batch progress, cancellation and generation outcomes.');
(async()=>{
 const nodes={};const get=id=>nodes[id]??=new Node('div');let busy,stored=false;
 const controls=[get('fourGenerate'),get('fourCharacter'),get('fourWho')];get('fourCharacter').value='MARK';
 const script={title:'Test',cards:[{character:'MARK',line:'Hello.'}]};
 const fields=['Who','What','Where','Why','Summary'];
 const env={document:{getElementById:get},fourScript:script,fourFields:fields,fourWsPage:{querySelectorAll:()=>controls},roleOf:c=>c.character,confirm:()=>true,startAiProgress(){return busy={signal:{aborted:false},update(){},close(){this.closed=true;}};},fetch:async()=>{assert.equal(controls.every(n=>n.disabled),true);return {ok:true,json:async()=>({analysis:Object.fromEntries(fields.map(f=>[f,'Draft '+f]))})};}};
 const context=vm.createContext(env),a=html.indexOf("document.getElementById('fourGenerate').onclick=async()=>{"),b=html.indexOf('\nfunction exportScriptToWord',a);
 vm.runInContext(html.slice(a,b),context);await get('fourGenerate').onclick();assert.equal(busy.closed,true);assert.equal(controls.every(n=>!n.disabled),true);assert.equal(get('fourWho').value,'Draft Who');assert.match(get('fourStatus').textContent,/draft ready/);
 console.log('Four Ws generation restores controls and fills the intended character draft.');
})().catch(e=>{console.error(e);process.exitCode=1;});
