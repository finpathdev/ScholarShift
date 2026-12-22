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
