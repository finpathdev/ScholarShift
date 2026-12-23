const {test}=require('node:test');
const assert=require('node:assert/strict');
const {scoreTrial,trialTasks}=require('./trial');
const {repayment,matchingAid}=require('./finance');
const project=require('./model');

test('score distinguishes errors from skipped tasks',()=>{
  assert.deepEqual(scoreTrial([1,1,-1]),['correct','incorrect','skipped']);
  assert.deepEqual(scoreTrial([]),['skipped','skipped','skipped']);
});
test('task answers agree with the financial model',()=>{
  const oak=project({tuition:22000,living:12000,grant:5000,scholarship:12000,years:4},0,true);
  const cedar=project({tuition:14000,living:11000,grant:3000,scholarship:2000,years:4});
  assert.ok(cedar.total<oak.total && cedar.total<98000);
  const key=trialTasks.map(t=>t.options[t.correct]);
  assert.deepEqual(key,['Cedar State','$'+matchingAid(oak.annual,cedar.total).toLocaleString('en-US'),'$'+Math.round(repayment(oak.annual,12000,6,10).monthly)]);
});
