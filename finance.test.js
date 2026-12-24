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

test('only count verified annual totals once',()=>{
  const checked=[];
  assert.deepEqual(readAward('Item | Fall | Spring | Annual Total\nTuition | $9,000 | $11,000 | $20,000\nGrant $800 $200 $1,000\nLoan $200 $200 $400',[],checked),{fields:{tuition:20000,grant:1000},skipped:1});
  assert.equal(checked.length,2);
});
test('unmatched sums, missing columns and repeated labels need review',()=>{
  assert.deepEqual(readAward('Fall Spring Total\nTuition $100 $200 $500\nBooks $100\nGrant $10 $5 $15\nGrant $10 $5 $15'),{fields:{grant:15},skipped:3});
});
test('unknown column order is not guessed',()=>{
  assert.deepEqual(readAward('Annual Fall Spring\nTuition $200 $100 $100').fields,{});
});
test('demo flips the cost leader without changing original data',()=>{
  const simulate=require('./tour');
  const sample=[{tuition:22000,living:12000,grant:5000,scholarship:12000,years:4},{tuition:14000,living:11000,grant:3000,scholarship:2000,years:4}];
  const full=simulate(sample,4,12000,1600), lost=simulate(sample,1,12000,1600);
  assert.equal(full[0][0],68000);
  assert.equal(lost[0][0],104000);
  assert.equal(lost[1][0],80000);
  assert.ok(full[0][2]>full[1][2] && lost[0][2]<lost[1][2]);
  assert.equal(sample[0].years,4);
});

test('billing periods and one-time grants stay separate from annual entries',()=>{
  const text='Tuition $18,000\nLiving costs $8,000\nPell Grant $4,000 first year only\nScholarship $2,000\nAdditional fees $120 per month';
  const {fields,skipped}=readAward(text);
  assert.equal(skipped,0);
  assert.deepEqual(fields,{tuition:18000,living:8000,firstGrant:4000,scholarship:2000,monthlyFee:120});
  const project=require('./model');
  assert.deepEqual(project({...fields,grant:0,years:1,feeMonths:12}).annual,[21440,27440,27440,27440]);
  assert.equal(project({...fields,grant:0,years:1,feeMonths:9}).total,102320);
});
test('recognize alternative monthly and one-time labels',()=>{
  for(const line of ['Fees $120/mo','Monthly fee $120','Housing $120 (per month)','Fees $120 each month']){
    assert.deepEqual(readAward(line).fields,{monthlyFee:120});
  }
  for(const line of ['Grant $4000 (first year only)','One-time grant $4000','Nonrenewable grant $4000','Grant $4000 year 1 only']){
    assert.deepEqual(readAward(line).fields,{firstGrant:4000});
  }
});
test('skip ambiguous periods and monthly aid rather than guessing',()=>{
  for(const line of ['Fees $120/month for 9 months','Grant $400 per month','Fees $12 weekly','Fees $12 per day','Fees $200 per semester']){
    assert.equal(readAward(line).skipped,1);
  }
});
test('recurring and one-time grants stack only in year one',()=>{
  const fields=readAward('State grant $4000\nOne-time grant $2000').fields;
  assert.deepEqual(require('./model')({...fields,tuition:10000,living:0,scholarship:0,years:1}).annual,[4000,6000,6000,6000]);
});

test('multi-year totals and ambiguous award durations stay out of annual costs',()=>{
  for(const line of ['Tuition $84000 over four years','Scholarship $24,000 for four years','Grant $4,000 per term','Housing $50 per night','Scholarship $1,000 - $2,000','Grant $4000–6000','Fees $120 bimonthly']){
    assert.deepEqual(readAward(line).fields,{},line);
  }
  assert.equal(readAward('Scholarship $6000 per year').fields.scholarship,6000);
});
test('colon or dash variations of the same label never double-count a charge',()=>{
  assert.deepEqual(readAward('Tuition: $20,000\nTuition — $20,000'),{fields:{tuition:20000},skipped:1});
});
