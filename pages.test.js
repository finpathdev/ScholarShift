const {test}=require('node:test');
const assert=require('node:assert/strict');
const {investment,renewalClues}=require('./pages');
test('four years of forgone earnings',()=>assert.deepEqual(investment(40000,80000,40000,10),{net:200000,percent:100,years:5}));
test('no premium',()=>assert.equal(investment(20000,60000,60000,10).years,null));
test('no upfront investment',()=>assert.equal(investment(0,40000,0,10).percent,null));
test('renewal excerpts',()=>assert.deepEqual(renewalClues('Award $900\nMaintain 3.5 GPA\nEnroll full-time\nNonrenewable'),['Maintain 3.5 GPA','Enroll full-time','Nonrenewable']));
test('no implied conditions',()=>assert.deepEqual(renewalClues('Tuition $500'),[]));
