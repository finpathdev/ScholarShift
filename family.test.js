const {test}=require('node:test');
const assert=require('node:assert/strict');
const {familyCases,familyWords}=require('./family');
const calc=require('./model');
const list=[[29000,12000,4],[22000,2000,4],[26500,8000,1]].map(([tuition,scholarship,years],i)=>({school:String(i),tuition,scholarship,years,living:0,grant:0}));
const run=(choices=[],arr=list)=>familyCases(arr,0,choices,calc);
test('full independent combinations change the lowest downside school',()=>{
 const x=run();assert.equal(x.count,4);assert.deepEqual(x.rows.map(r=>r.gap),[24000,18000,30000]);assert.equal(x.winners[0].school,'1');assert.equal(x.ask.school,'0');
});
test('resolving awards narrows scenarios and changes the next question',()=>{
 assert.equal(run(['keep']).count,2);assert.equal(run(['keep']).ask.school,'1');
 assert.equal(run(['keep','lose']).min,0);assert.equal(run(['keep']).winners[0].school,'0');assert.equal(run(['lose','keep']).ask,undefined);
});
test('equal fixed offers tie and one school has no gap',()=>{
 assert.equal(run([], [list[2],list[2]]).winners.length,2);
 assert.equal(run([], [list[0]]).min,0);
});
test('four independent awards and no negative totals',()=>{
 assert.equal(run([],Array(4).fill(list[0])).count,16);
 assert.equal(run([],[{...list[0],grant:50000}]).count,1);
});
test('all family languages have every label',()=>{
 for(const words of Object.values(familyWords)){assert.equal(words.length,36);assert.ok(words.every(w=>w.trim()));}
});

test('home and dialog use the same ten supported languages',()=>{
 const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'index.html'),'utf8');
 const options=html.match(/<select id="familyLang"[^>]*>(.*?)<\/select>/)[1];
 const keys=Array.from(options.matchAll(/option value="([^"]+)"/g),m=>m[1]);
 assert.equal(keys.length,10);
 assert.deepEqual(keys.sort(),Object.keys(familyWords).sort());
});
