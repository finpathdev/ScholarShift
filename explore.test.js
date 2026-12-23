const test=require('node:test');
const assert=require('node:assert/strict');
const {stressTest,futureCash,aidWarnings,validOffers}=require('./explore');
const project=require('./model');
const {repayment,schedule}=require('./finance');
const a={school:'A',tuition:22000,living:12000,grant:5000,scholarship:12000,years:4};
const b={school:'B',tuition:20000,living:0,grant:0,scholarship:0,years:1};
test('risk switches the winner at the endpoints',()=>{
  assert.deepEqual(stressTest([a,b],0,0,project)[0],{wins:1000,median:68000,high:68000});
  assert.deepEqual(stressTest([a,b],100,0,project)[0],{wins:0,median:104000,high:104000});
});
test('ties count for both and draws repeat',()=>{
  assert.deepEqual(stressTest([b,b],50,10,project).map(s=>s.wins),[1000,1000]);
  assert.deepEqual(stressTest([a,b],40,3,project),stressTest([a,b],40,3,project));
});
test('final payment capped and no charge after payoff',()=>{
  assert.deepEqual(futureCash({principal:101,monthly:10},0,1,90,200,12),{balance:2299,debt:0,first:100});
});
test('unfunded expenses show as a shortfall',()=>{
  assert.equal(futureCash({principal:0,monthly:0},0,5,100,-50,60).balance,-3000);
});
test('debt agrees with payoff calculator',()=>{
  const loan=repayment([17000,17000,17000,17000],12000,6,10);
  assert.equal(futureCash(loan,6,10,100,800,36).debt,schedule(loan,6,10,100).balances[36]);
});
test('separate borrowed and earned aid from total and flag missing duration',()=>{
  assert.equal(aidWarnings('Loan $500\nWork-study $500\nScholarship $500\nTotal aid $1500').length,4);
  assert.deepEqual(aidWarnings('Scholarship renewable with GPA of 3.5'),[]);
  assert.equal(aidWarnings('Non-renewable scholarship up to $500 per semester').length,3);
});
test('reject malformed snapshots and fields outside offer schema',()=>{
  assert.ok(validOffers([a,b]));
  for(const list of [[],[a,a,a,a,a],[{...a,years:0}],[{...b,letter:'data'}],[{...a,grant:-1}]])assert.ok(!validOffers(list));
});

test('simulation sliders have accessible names',()=>{
  const html=require('node:fs').readFileSync('index.html','utf8');
  for(const id of ['lossRate','growthCap','futureYears']){
    const tag=html.split('<input ').find(part=>part.split('>')[0].includes('id="'+id+'"'));
    assert.match(tag.split('>')[0],/aria-label="[^"]+"/);
  }
});

test('saved monthly costs require valid months and support older offers',()=>{
  const updated={...a,firstGrant:3000,monthlyFee:120};
  assert.ok(validOffers([a,{...updated,feeMonths:9}]));
  assert.ok(validOffers([{...a,monthlyFee:0,firstGrant:0}]));
  for(const feeMonths of [undefined,0,13,1.5])assert.ok(!validOffers([{...updated,feeMonths}]));
  assert.ok(!validOffers([{...a,firstGrant:-1}]));
});
test('college names ignore case and whitespace, keeping distinct legacy offers',()=>{
  const {schoolKey,distinguishOffers}=require('./explore');
  assert.equal(schoolKey('Hill  College '),schoolKey(' hill college'));
  const restored=distinguishOffers([a,{...b,school:'a'},a]);
  assert.deepEqual(restored.map(o=>o.school),['A','a (2)','A (3)']);
  assert.equal(restored[1].tuition,b.tuition);
});
test('all sliders have explicit accessible names',()=>{
  const html=require('node:fs').readFileSync('index.html','utf8');
  const sliders=html.match(/<input [^>]*type="range"[^>]*>/g);
  assert.ok(sliders.length>=12);
  for(const slider of sliders)assert.match(slider,/aria-label="[^"]+"/);
});
