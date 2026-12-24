const test=require('node:test');
const assert=require('node:assert/strict');
const project=require('./model');
const {planYears,decisionRows,scorecardRecords}=require('./planner');
const a={tuition:22000,living:12000,grant:5000,scholarship:12000,years:4};
const b={tuition:14000,living:11000,grant:3000,scholarship:2000,years:4};
const timeline=(years,extra)=>planYears(a,0,years,12000,extra,project);
test('timeline applies loss only after the last funded year',()=>{
  assert.deepEqual(timeline(2,0).map(x=>x.cost),[17000,17000,29000,29000]);
});
test('recovery never exceeds actual lost aid',()=>{
  assert.deepEqual(timeline(1,90000).map(x=>x.recovered),[0,12000,12000,12000]);
  assert.deepEqual(timeline(1,8000).map(x=>x.gap),[5000,9000,9000,9000]);
});
test('growth, fees and one-time aid stay consistent with Compare',()=>{
  const o={...a,firstGrant:50000,monthlyFee:100,feeMonths:9,years:2};
  assert.deepEqual(planYears(o,4,4,0,0,project).map(x=>x.cost),project(o,4).annual);
});
test('risk stance changes best fit',()=>{
  const best=w=>decisionRows([a,b],0,12000,[75000,75000],w,project)[0].i;
  assert.equal(best(0),0);assert.equal(best(1),1);
});
test('higher estimated pay can change relative burden',()=>{
  assert.equal(decisionRows([a,b],0,12000,[40000,100000],0,project)[0].i,1);
});
test('fully funded offers stay tied',()=>{
  assert.deepEqual(decisionRows([a,b],0,50000,[10000,50000],1,project).map(r=>r.months),[0,0]);
});
test('Scorecard preserves zero, distinguishes missing tuition, skips invalid rows',()=>{
  const data={results:[{}, {id:12,'school.name':'Example','latest.cost.tuition.in_state':0,'latest.cost.tuition.out_of_state':null}]};
  assert.deepEqual(scorecardRecords(data).map(r=>r.fees),[[0,null]]);
});
