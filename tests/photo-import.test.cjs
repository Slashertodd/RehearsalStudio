const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({window:{}});
vm.runInContext(fs.readFileSync('photo-import.js','utf8'),ctx);
const {isImage,readPages}=ctx.window.rsPhotoImport;
const source=fs.readFileSync('index.html','utf8');
const start=source.indexOf('function extractDialogueOnly('),end=source.indexOf('function importLines()',start);
vm.runInContext(source.slice(start,end)+';globalThis.parse=extractDialogueOnly;',ctx);
const pages=[{name:'page-1.jpg',type:'image/jpeg'},{name:'page-2.PNG',type:''},{name:'page-3.webp',type:'image/webp'}];
assert(pages.every(isImage));assert(!isImage({name:'script.pdf',type:'application/pdf'}));
(async()=>{
 let created=0,terminated=0;const order=[],progress=[];
 const text=await readPages([pages[1],pages[0],pages[2]],{
  createWorker:async()=>{created++;return {
   recognize:async file=>{order.push(file.name);return {data:{text:new Map([[pages[1],'JOHN: A speech that'],[pages[0],'continues onto the next page.'],[pages[2],'MARY: The final line.']]).get(file)}};},
   terminate:async()=>{terminated++;}
  };},onProgress:(page,total)=>progress.push([page,total])
 });
 assert.equal(created,1);assert.equal(terminated,1);
 assert.deepEqual(order,['page-2.PNG','page-1.jpg','page-3.webp']);
 assert.deepEqual(progress,[[1,3],[2,3],[3,3]]);
 const cards=ctx.parse(text);
 assert.equal(cards.length,2);assert.equal(cards[0].line,'A speech that continues onto the next page.');
 assert.equal(cards[1].character,'MARY');assert.equal(cards[1].line,'The final line.');
 for(const failure of ['empty','error']){
  let closed=false;
  await assert.rejects(readPages(pages,{
   createWorker:async()=>({recognize:async file=>{
    if(file===pages[1]){if(failure==='error')throw Error('Recognition unavailable');return {data:{text:'  '}};}
    return {data:{text:'JOHN: Hello.'}};
   },terminate:async()=>{closed=true;}})
  }),/Page 2 \(page-2.PNG\)/);
  assert(closed,'Workers must be released after an unreadable or failed page');
 }
 let current=true,closed=false,reads=0;
 assert.equal(await readPages(pages,{
  createWorker:async()=>({recognize:async()=>{reads++;current=false;return {data:{text:'JOHN: Cancelled.'}};},terminate:async()=>{closed=true;}}),
  isCurrent:()=>current
 }),null);
 assert.equal(reads,1);assert(closed,'Cancellation must release the worker without applying partial text');
 // Exercise the actual selection controls and extraction handler together.
 class Element{
  constructor(){this.children=[];this.dataset={};this.files=[];this.disabled=false;this.textContent='';this._value='';}
  set value(value){this._value=value;if(value==='')this.files=[];}
  get value(){return this._value;}
  append(...items){this.children.push(...items);}
  replaceChildren(...items){this.children=items;}
  setAttribute(key,value){this[key]=value;}
  addEventListener(){}
 }
 const elements=new Map(),get=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};
 get('importer').dataset.llImportPage='photo';get('importMode').value='labelled';
 let previewUrl=0;const revoked=[];
 Object.assign(ctx,{
  $:get,document:{createElement:()=>new Element(),dispatchEvent(){}},Event:class{},
  URL:{createObjectURL:()=>`blob:test-${++previewUrl}`,revokeObjectURL:url=>revoked.push(url)},
  loadScript:async()=>{},confirm:()=>true,pdfImportReport:null,handwritingReviewPending:false,handwritingReviewWarnings:[],clearHandwritingReviewImages(){},
  Tesseract:{createWorker:async()=>({recognize:async file=>({data:{text:`JOHN: Dialogue from ${file.name}.`}}),terminate:async()=>{}})}
 });
 const handlerStart=source.indexOf('let uploadRequest=0;'),handlerEnd=source.indexOf('function actingSuggestions(lines)',handlerStart);
 vm.runInContext(source.slice(handlerStart,handlerEnd),ctx);
 get('upload').files=[pages[1],pages[0]];await get('upload').onchange();
 assert.equal(get('upload').files.length,0,'Clear the picker so later selections append, including the same file');
 assert.equal(get('photoPages').children.length,2,'One selection must retain both pictures');
 get('upload').files=[pages[2]];await get('upload').onchange();
 assert.equal(get('photoPages').children.length,3,'Add pictures must keep previously selected pages');
 const rowName=row=>row.children[1].children[0].textContent;
 const rowActions=row=>row.children[1].children[1].children;
 rowActions(get('photoPages').children[1])[0].onclick();
 assert.equal(rowName(get('photoPages').children[0]),'Page 1: page-1.jpg','Reordering changes the first page');
 rowActions(get('photoPages').children[2])[2].onclick();
 assert.equal(get('photoPages').children.length,2);assert.equal(revoked.length,1,'Remove must release its thumbnail');
 await get('photoExtract').onclick();
 assert.equal(get('importText').value,'JOHN: Dialogue from page-1.jpg.\nJOHN: Dialogue from page-2.PNG.');
 assert.match(get('photoStatus').textContent,/All 2 pictures read/);
 assert.equal(get('basicImport').disabled,false);assert.equal(get('upload').disabled,false);
 vm.runInContext('clearPhotoPages()',ctx);
 assert.equal(get('photoPages').children.length,0);assert.equal(revoked.length,3,'Saving/resetting must release remaining thumbnails');
 console.log('Photo import passed: multiple pages, chosen order, continuous speeches, progress, unreadable pages and cancellation.');
})().catch(error=>{console.error(error);process.exitCode=1;});
