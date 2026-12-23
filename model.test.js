const test = require('node:test');
const assert = require('node:assert/strict');
const project = require('./model');
const offer = { tuition: 22000, living: 12000, grant: 5000, scholarship: 12000, years: 4 };

test('full renewal', () => assert.equal(project(offer).total, 68000));
test('nonrenewal', () => assert.deepEqual(project(offer, 0, true).annual, [17000,29000,29000,29000]));
test('two years of aid', () => assert.equal(project({...offer, years: 2}).total, 92000));
test('only tuition compounds', () => assert.deepEqual(project(offer,10).annual,[17000,19200,21620,24282]));
test('surplus aid never creates negative costs', () => assert.equal(project({...offer, grant:40000}).total,0));
test('loans and work-study never reduce cost', () => assert.equal(project({...offer, loans:8000, workStudy:2000}).total,68000));

const point=require('./model').renewalPoint;
const awardA={school:'A',tuition:22000,living:12000,grant:5000,scholarship:12000,years:4};
const fixedB={school:'B',tuition:20000,living:0,grant:0,scholarship:0,years:1};
test('third year ties and fourth year wins without changing the offer',()=>{
  const result=point([Object.freeze(awardA),fixedB],0);
  assert.deepEqual(result.rows.map(r=>r.gap),[24000,12000,0,-12000]);
  assert.equal(result.first.years,3);
});
test('limited duration cannot assume extra renewals',()=>{
  const r=point([{...awardA,years:2},fixedB],0);
  assert.equal(r.rows.length,2);
  assert.equal(r.first,undefined);
});
test('ignore missing comparisons and single-year awards',()=>{
  assert.equal(point([awardA],0),null);
  assert.equal(point([awardA,fixedB],1),null);
});
test('handles tied alternatives and tuition growth',()=>{
  const r=point([fixedB,awardA,{...fixedB,school:'C'}],1,5);
  assert.deepEqual(r.rivals,['B','C']);
  assert.equal(r.first.years,4);
});
test('discount cannot produce negative tuition or an artificial win',()=>{
  const r=point([{...awardA,scholarship:100000},{...fixedB,tuition:0}],0);
  assert.equal(r.first.years,4);
  assert.equal(r.first.gap,0);
});
