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

const {validTrial}=require('./trial');
const progress={first:[1],tries:[1,0,0],saved:1000,answers:[1],elapsed:[12],ms:2500,hints:[true,false,false],open:true,rating:null};
test('interrupted task resumes within one day only',()=>{
  assert.ok(validTrial(progress,2000));
  assert.ok(!validTrial(progress,1000+86400000));
  assert.ok(!validTrial({...progress,answers:[9]},2000));
  assert.ok(!validTrial({...progress,rating:'Easy'},2000));
});
test('rating and skipped answers can be restored',()=>{
  assert.ok(validTrial({...progress,answers:[1,-1,0],elapsed:[12,3,40],rating:'Easy'},2000));
});
test('each guided step includes a calculator action and optional hint',()=>{
  for(const task of trialTasks){assert.ok(task.button);assert.ok(task.hint);}
});

const {recordTry}=require('./trial');
const {aidExample,meanings,guides}=require('./learn');
test('retries keep first score and count attempts separately',()=>{
  const s={first:[],tries:[0,0,0]};
  assert.equal(recordTry(s,0,0),false);
  assert.equal(recordTry(s,0,1),true);
  assert.equal(recordTry(s,1,-1),true);
  assert.deepEqual(s.first,[0,-1]);
  assert.deepEqual(s.tries,[2,0,0]);
});
test('all guide and task term buttons have definitions',()=>{
  for(const list of [...Object.values(guides).map(row=>row.slice(1)),...trialTasks.map(t=>t.terms)])
    for(const term of list) assert.ok(meanings[term],term);
});
test('a loan changes cash due now and does not reduce net cost',()=>{
  for(const award of [0,6000]){
    const e=aidExample(award);
    assert.equal(e.net,16000-award);
    assert.equal(e.cash+e.loan,e.net);
  }
});

const {recapRows,resultLines}=require('./trial');
test('carry forward totals without applying unawarded aid',()=>{
  const list=[104000,80000,98000].map(total=>({total}));
  const rows=i=>recapRows(i,list,o=>o).map(r=>r[1]);
  assert.deepEqual(rows(0),[]);
  assert.deepEqual(rows(1),[104000,80000,98000,24000]);
  assert.deepEqual(rows(2),[...rows(1),6000,0,48000,56000]);
});
test('compact results distinguish first tries, retries and skips',()=>{
  assert.deepEqual(resultLines({first:[0,2,-1],answers:[1,2,-1],tries:[2,1,0],elapsed:[15,12,5],hints:[true,false,false]}),
    [['Costs','incorrect → correct','15s · 2 tries · hint'],['Aid','correct','12s'],['Loan','skipped','5s']]);
});

const {arithmetic}=require('./trial');
test('scratch calculator accepts formatted aid and chained loan amounts',()=>{
  assert.equal(arithmetic('$104,000','-','80,000'),24000);
  assert.equal(arithmetic(24000,'/',4),6000);
  assert.equal(arithmetic('56','*','11.10'),621.6);
  assert.equal(arithmetic('12000','+','5000'),17000);
});
test('calculator rejects missing inputs, invalid groupings and division by zero',()=>{
  for(const v of ['', '2,00', '10e5', 'Infinity', '2+3']) assert.equal(arithmetic(v,'+',2),null);
  assert.equal(arithmetic(100,'/',0),null);
});
test('questions and hints do not supply the numerical answers',()=>{
  for(const t of trialTasks.slice(1))for(const part of [t.text,t.hint,t.feedback])assert.ok(!part.includes(t.options[t.correct]));
});
