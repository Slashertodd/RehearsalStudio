const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('index.html','utf8');
const start=source.indexOf('function extractDialogueOnly('),end=source.indexOf('function importLines()',start);
const ctx=vm.createContext({});vm.runInContext(source.slice(start,end)+';globalThis.api={extractDialogueOnly,prepareRehearsalDialogue};',ctx);
const {extractDialogueOnly:parse,prepareRehearsalDialogue:split}=ctx.api;
const fixtures=[
 'JOHN: Hello there.\nMARY: Good morning.',
 'JOHN\n\nHello there.\n\nMARY\nGood morning.',
 'INT. ROOM\nJOHN: Hello.\nHe looks away.\nWords without a speaker.\nMARY: Goodbye.',
 'Unlabelled dialogue that needs recovering.',
 'JOHN: Before.\n(pause)\nAfter.',
 '                         JOHN\n             Hello there.\nThe camera moves away.',
 'JOHN: '+Array.from({length:100},(_,i)=>'word'+i).join(' ')
];
for(const raw of fixtures){
 const audit=[],cards=parse(raw,audit);
 assert.equal(audit.length,raw.split('\n').filter(x=>x.trim()).length,'Every non-empty source line must be accounted for');
 assert.equal(new Set(audit.map(x=>x.sourceLine)).size,audit.length,'Each source line must be accounted for once');
 assert.equal(split(cards).map(x=>x.line).join(' '),cards.map(x=>x.line).join(' '),'Card splitting must preserve every dialogue word');
}
const audit=[],cards=parse('JOHN: Hello.\nHe looks away.\nMissing speech.\nMARY: Bye.',audit);
assert.equal(cards.length,2);assert.equal(audit.filter(x=>x.reason.includes('check')).length,2);assert.equal(cards[1].sourceLine,3);
const bracket=parse('JOHN: Before.\n(pause)\nAfter.');assert.equal(bracket.length,2);assert.equal(bracket[1].sourceLine,2);assert.equal(bracket[1].character,'JOHN');
const names={window:{}};vm.runInNewContext(fs.readFileSync('import-quality.js','utf8'),names);
assert.equal(names.window.rsImportQuality.normalName(" John (CONT’D) "),'john');
assert.equal(names.window.rsImportQuality.normalName('JOHN (V.O.)'),'john');
console.log('Import checks passed: source coverage, omissions, continuation, order, dialogue preservation and name variants.');
