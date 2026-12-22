const test = require('node:test');
const assert = require('node:assert/strict');
const { repayment, readAward } = require('./finance');
test('aggregate annual items and skip financing', () => {
  assert.deepEqual(readAward('Tuition $20,000\nFees $200.00\nHousing $9000\nGrant $3000\nScholarship $10,000\nLoan $4,000\nWork-study $900'), {
    fields: {tuition:20200,living:9000,grant:3000,scholarship:10000},skipped:2
  });
});
test('ambiguous rows require review', () => {
  assert.equal(readAward('Fall grant $100\nTuition $123 $400\nTotal grants $500\nGrant $42.25\nGrant and scholarship $5\nGrant $1,20').skipped,6);
});
test('cash limited to the current year', () => {
  assert.deepEqual(repayment([2000,18000,18000,18000],10000,0,10), {principal:24000,interest:0,monthly:200});
});
test('standard fixed payment', () => {
  const result = repayment([10000],0,6,10);
  assert.equal(result.monthly.toFixed(2),'111.02');
  assert.equal(result.interest.toFixed(2),'3322.46');
});
test('fully covered cost', () => assert.equal(repayment([10000],10000,6,10).monthly,0));

const { payShare, matchingAid } = require('./finance');
test('payment as a share of gross monthly pay', () => assert.equal(payShare(500,60000),10));
test('zero salary has no meaningful ratio', () => assert.equal(payShare(200,0),null));
test('lost scholarship changes match amount', () => {
  assert.equal(matchingAid([17000,17000,17000,17000],80000),0);
  assert.equal(matchingAid([17000,29000,29000,29000],80000),6000);
});
test('discount cannot exceed a year’s costs', () => assert.equal(matchingAid([0,100,100,100],100),67));
test('fully covered target', () => assert.equal(matchingAid([0,1,20,35],0),35));

const {schedule} = require('./finance');
test('regular timeline agrees with fixed-rate estimate',()=>{
  for (const rate of [0, 0.01, 6, 12, 40]) {
    const loan = repayment([56000],0,rate,10);
    const plan = schedule(loan,rate,10);
    assert.equal(plan.months,120);
    assert.ok(Math.abs(plan.interest-loan.interest)<0.01);
    assert.equal(plan.balances.at(-1),0);
  }
});
test('extra payments cut duration and interest',()=>{
  const loan = repayment([20000],0,6,10);
  const plan = schedule(loan,6,10,100);
  assert.equal(plan.months,75);
  assert.ok(plan.interest<loan.interest);
  assert.ok(plan.balances.every((value,i,arr)=>!i || value<arr[i-1]));
});
test('zero rate and limited final payment',()=>{
  assert.equal(schedule(repayment([12000],0,0,10),0,10,100).months,60);
  assert.equal(schedule(repayment([20],0,0,10),0,10,100).payment,20);
});
test('no loan means no payments',()=>{
  assert.deepEqual(schedule(repayment([0],0,6,10),6,10,100),{balances:[0],months:0,payment:0,interest:0});
});

test('review separates ambiguous rows and financing from accepted costs',()=>{
  const flags=[];
  const result=readAward('Tuition $11,000 $11,000 $22,000\nHousing $12,000\nMerit scholarship $6,000 renewable with 3.0 GPA\nLoan $5,500',flags);
  assert.deepEqual(result.fields,{living:12000});
  assert.equal(flags.length,3);
  assert.match(flags[0].reason,/Multiple/);
  assert.match(flags[1].reason,/renewal/);
  assert.match(flags[2].reason,/financing/);
});
