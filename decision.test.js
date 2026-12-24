const test=require('node:test'),assert=require('node:assert/strict');
const project=require('./model');
const {reviewTerms,outcomeText}=require('./decision');
const a={school:'A',tuition:22000,living:12000,grant:5000,scholarship:12000,years:4};
const b={school:'B',tuition:14000,living:11000,grant:3000,scholarship:2000,years:4};
test('three years ties the competing offer, four wins',()=>{
 const [r]=reviewTerms([a,b],0,project);
 assert.deepEqual(r.costs,[104000,92000,80000,68000]);
 assert.equal(r.threshold,3);assert.equal(r.decisive,true);
});
test('no comparison or award gives no renewal question',()=>{
 assert.deepEqual(reviewTerms([a],0,project),[]);
 assert.deepEqual(reviewTerms([a,b].map(o=>({...o,scholarship:0})),0,project),[]);
});
test('unreachable, always cheaper and ties are distinct',()=>{
 const rows=reviewTerms([a,{...b,tuition:50000}],0,project);
 assert.equal(rows[0].threshold,1);assert.equal(rows[1].threshold,0);
 const [r]=reviewTerms([a,b,{...b,school:'C'}],0,project);
 assert.deepEqual(r.alternatives,['B','C']);
});
test('ranking considers growth and extras, leaving inputs unchanged',()=>{
 const o=Object.freeze({...a,monthlyFee:300,feeMonths:10,firstGrant:8000});
 const row=reviewTerms([o,b],3,project).find(r=>!r.i);
 assert.equal(row.costs[3],project(o,3).total);
 assert.equal(row.other,project(b,3).total);
});
const data={school:'Oakridge',final:'Oakridge',stage:'Enrolled',role:'No effect',start:0,end:31*86400000,actual:0,estimate:17000};
test('voluntary report omits dates, school names and dollars, supports zero',()=>{
 const t=outcomeText(data);
 assert.match(t,/31 days/);assert.match(t,/lower/);assert.doesNotMatch(t,/Oakridge|17000/);
});
test('missing costs and a different school never imply savings',()=>{
 for(const d of [{actual:null},{final:'New college'}])assert.match(outcomeText({...data,...d}),/not compared/);
});
