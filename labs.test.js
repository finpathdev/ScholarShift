const {test}=require('node:test');
const assert=require('node:assert/strict');
const {forecast,monthlyBudget}=require('./labs');
test('credit-weighted GPA and exact threshold',()=>{
  assert.deepEqual(forecast(3.1,15,15,3.25,3.4),{score:3.25,needed:3.4,meets:true});
});
test('required score rounds up to the next hundredth',()=>{
  const g=forecast(3,10,15,3.25,3.41);
  assert.equal(g.needed,3.42);
  assert.equal(g.meets,false);
});
test('target above scale remains visible',()=>assert.ok(forecast(2,20,10,3.5,4).needed>4));
test('no previous credits',()=>assert.equal(forecast(2,0,12,3,3).needed,3));
test('monthly surplus',()=>assert.deepEqual(monthlyBudget(75000,22,[1600,450,350,600],322),{pay:4875,expenses:3000,left:1553}));
test('shortfall stays negative',()=>assert.equal(monthlyBudget(48000,25,[3000],100).left,-100));
