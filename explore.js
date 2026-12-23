'use strict';

function stressTest(list, loss, ceiling, calculate) {
  // Repeat the same draws so moving a slider only changes the assumption.
  let seed=427;
  const draw=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const stats=list.map(()=>({wins:0, costs:[]}));
  for(let run=0;run<1000;run++){
    const growth=ceiling*draw();
    const costs=list.map(o=>calculate(o,growth,draw()*100<loss && o.years>1).total);
    const min=Math.min(...costs);
    costs.forEach((v,i)=>{
      stats[i].costs.push(v);
      if(v===min) stats[i].wins++;
    });
  }
  return stats.map(({wins,costs})=>{
    costs.sort((a,b)=>a-b);
    return {wins,median:(costs[499]+costs[500])/2,high:costs[899]};
  });
}

function futureCash(loan,rate,years,extra,available,months){
  let debt=loan.principal, balance=0;
  const first=Math.min(debt+debt*rate/1200,loan.monthly+extra);
  for(let i=1;i<=months;i++){
    const due=debt+debt*rate/1200;
    const paid=i>=years*12 ? due : Math.min(due,loan.monthly+extra);
    debt=due-paid;
    if(debt<0.000001) debt=0;
    balance+=available-paid;
  }
  return {balance,debt,first};
}

function aidWarnings(raw){
  const t=raw.toLowerCase();
  const warnings=[];
  if(/\bloans?\b|parent plus|subsidized|unsubsidized/.test(t))
    warnings.push('Borrowed money • Check whether the total includes loans. Separate anything you must repay.');
  if(/work[\s-]?study|student employment/.test(t))
    warnings.push('Earned income • Work-study requires a job. Confirm hours and pay before counting it toward bills.');
  if(/\bscholarships?\b|\bmerit award/.test(t)){
    const scholarshipLines=t.split(/\r?\n/).filter(line=>!/\bgrants?\b/.test(line)).join(' ');
    if(/non[- ]?renewable|one[- ]time|first[- ]year only|not renewable/.test(scholarshipLines))
      warnings.push('Limited award • Check if funding ends after year one. Verify the years covered below.');
    else if(!/renew|for (?:[1-4]|one|two|three|four) years/.test(scholarshipLines))
      warnings.push('Duration unclear • Ask how many years the scholarship lasts and what GPA or credits are required.');
    else if(!/gpa|credits?|full[- ]time|academic standing/.test(t))
      warnings.push('Renewal conditions unclear • Ask whether grades or enrollment affect future awards.');
  }
  if(/total (?:financial )?aid|aid package|total awards?|total assistance/.test(t))
    warnings.push('Possible double counting • Compare the total with individual awards. Enter each grant or scholarship only once.');
  if(/\b(?:monthly|per month|each month|a month)\b|\/\s*(?:mo|month)\b/.test(t))
    warnings.push('Monthly charge • Confirm the number of billed months. Do not also count this amount in annual costs.');
  if(/\bsemester|per term|quarterly|per quarter/.test(t))
    warnings.push('Time periods • Confirm the annual amount for each line before comparing colleges.');
  if(/up to|maximum (?:grant|award|scholarship)|estimated aid/.test(t))
    warnings.push('Amount uncertain • Ask which dollars are guaranteed before entering a maximum or estimate.');
  return warnings;
}

function schoolKey(name){
  return name.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
}
// Older saved comparisons could contain duplicate names. Keep both offers.
function distinguishOffers(list){
  const taken=new Set();
  return list.map(o=>{
    let school=o.school, n=2;
    while(taken.has(schoolKey(school))){
      const suffix=' ('+(n++)+')';
      school=o.school.slice(0,40-suffix.length).trimEnd()+suffix;
    }
    taken.add(schoolKey(school));
    return school===o.school ? o : {...o,school};
  });
}
function validOffers(list){
  return Array.isArray(list)&&list.length>0&&list.length<=4&&list.every(o=>o&&
    typeof o.school==='string'&&o.school.trim()&&o.school.length<=40&&
    Object.keys(o).every(k=>['school','tuition','living','grant','scholarship','years','firstGrant','monthlyFee','feeMonths'].includes(k))&&
    ['firstGrant','monthlyFee'].every(k=>o[k]===undefined || (Number.isInteger(o[k])&&o[k]>=0&&o[k]<=999999))&&
    (o.monthlyFee ? Number.isInteger(o.feeMonths)&&o.feeMonths>=1&&o.feeMonths<=12 : o.feeMonths===undefined)&&
    Number.isInteger(o.years)&&o.years>=1&&o.years<=4&&
    ['tuition','living','grant','scholarship'].every(k=>Number.isInteger(o[k])&&o[k]>=0&&o[k]<=999999));
}

if(typeof module!=='undefined') module.exports={stressTest,futureCash,aidWarnings,validOffers,schoolKey,distinguishOffers};

function drawWarnings(){
  const warnings=aidWarnings($('paste').value);
  for(const id of ['letterWarnings','editWarnings']){
    const panel=$(id);
    panel.hidden=!warnings.length;
    panel.replaceChildren();
    if(warnings.length){
      const title=document.createElement('strong');
      title.textContent='Aid red flags to check · '+warnings.length;
      panel.append(title);
      for(const warning of warnings){
        const line=document.createElement('p');
        line.textContent=warning;
        panel.append(line);
      }
    }
  }
}
function comparisonRows(id,rows,max){
  $(id).replaceChildren(...rows.map(({value,headline,detail},i)=>{
    const row=document.createElement('div');
    row.className='outcome';
    const name=document.createElement('b'),figure=document.createElement('strong');
    const track=document.createElement('div'),fill=document.createElement('div');
    const caption=document.createElement('p');
    name.textContent=offers[i].school;
    figure.textContent=headline;
    caption.textContent=detail;
    fill.style.width=(100*Math.abs(value)/Math.max(max,1))+'%';
    fill.style.background=value<0?'#dc6244':colors[i];
    track.append(fill);
    row.append(name,figure,track,caption);
    return row;
  }));
}
function drawStress(){
  const loss=+$('lossRate').value, ceiling=+$('growthCap').value;
  $('lossLabel').textContent=loss+'%';
  $('capLabel').textContent=ceiling+'%';
  const stats=stressTest(offers,loss,ceiling,project);
  $('stressNote').textContent=offers.length<2?'Add another offer to compare rankings.':offers.some(o=>o.scholarship&&o.years>1)?'Lowest four-year cost in 1,000 runs, including ties.':'No multi-year scholarship to lose. Only tuition growth can change costs.';
  comparisonRows('stressRows',stats.map(s=>({value:s.wins,headline:offers.length===1?rounded(s.median)+' median':s.wins.toLocaleString('en-US')+' / 1,000 lowest',detail:'Median '+rounded(s.median)+' · 90th percentile '+rounded(s.high)})),1000);
}
function drawFuture(){
  const years=+$('futureYears').value;
  $('futureLabel').textContent=years+(years===1?' year':' years');
  const budget=budgetValues();
  if(!budget){$('futureRows').textContent='Check the financing and budget fields above.';return;}
  const apr=+$('apr').value, term=+$('term').value;
  const rows=scenario().map(r=>{
    const loan=repayment(r.annual,+$('cash').value,apr,term);
    const {balance,debt,first}=futureCash(loan,apr,term,$('accelerate').checked?+$('bonus').value:0,budget.pay-budget.expenses,years*12);
    const rent=budget.pay-budget.expenses+(+$('rent').value)-first;
    return {value:balance,headline:rounded(Math.abs(balance))+(balance<0?' shortfall':' potential savings'),
      detail:rounded(debt)+' debt left · '+(rent<0?'Short even without rent':'Break-even rent '+rounded(rent)+'/mo')};
  });
  comparisonRows('futureRows',rows,Math.max(...rows.map(r=>Math.abs(r.value))));
}

function setupSnapshot(){
  const key='scholarshift:comparison:v1';
  const fields=['growth','cash','apr','term','salary','bonus','cut','rent','food','travel','other','lossRate','growthCap','futureYears'];
  const note=$('saveNote');
  function status(){
    const exists=!!localStorage.getItem(key);
    $('resumeHome').hidden=!exists;
    $('restorePlan').disabled=$('forgetPlan').disabled=!exists;
    $('savePlan').textContent=exists?'Update saved copy':'Save on device';
  }
  function handle(action){
    return ()=>{
      try{action();status();}
      catch{note.textContent='Cannot access this copy. Check browser storage or save a new comparison.';}
    };
  }
  $('savePlan').onclick=handle(()=>{
    if(!validOffers(offers)||fields.some(id=>!$(id).checkValidity())){
      note.textContent='Check the offers, financing and budget values before saving.';return;
    }
    if(localStorage.getItem(key)&&!confirm('Replace the saved comparison on this browser?'))return;
    localStorage.setItem(key,JSON.stringify({timingVersion:1,offers,examples:offers.map(o=>examples.indexOf(o)),
      settings:fields.map(id=>$(id).value),risk:$('risk').value,extra:$('accelerate').checked,school:$('simSchool').value}));
    note.textContent='Saved in this browser. Save again after making changes.';
  });
  $('resumeHome').onclick=$('restorePlan').onclick=handle(()=>{
    const data=JSON.parse(localStorage.getItem(key));
    if(!data||!validOffers(data.offers)||!Array.isArray(data.examples)||!Array.isArray(data.settings)||
      data.settings.length!==fields.length||fields.some((id,i)=>{
        const el=$(id).cloneNode(true),v=data.settings[i];
        el.value=v;
        return el.value!==v||!el.checkValidity();
      }))throw Error('Invalid copy');
    const legacy=data.timingVersion!==1?' This older copy may count a monthly charge as annual or a one-time grant as recurring. Check each offer against the original letter.':'';
    if(!confirm('Load your saved copy? This replaces current offers, financing and budget edits.'+legacy))return;
    offers=distinguishOffers(data.offers).map((o,i)=>examples.find((e,j)=>j===data.examples[i]&&!o.firstGrant&&!o.monthlyFee&&Object.keys(e).every(k=>e[k]===o[k]))||o);
    fields.forEach((id,i)=>$(id).value=data.settings[i]);
    $('accelerate').checked=data.extra===true;
    refresh();
    for(const [id,v] of [['risk',data.risk],['simSchool',data.school]]){
      if([...$(id).options].some(opt=>opt.value===v))$(id).value=v;
    }
    render();
    location.hash='compare';
    note.textContent='Saved comparison loaded. Save again to keep edits.'+legacy;
    if(legacy) $('snapshot').open=true;
  });
  $('forgetPlan').onclick=handle(()=>{
    if(!confirm('Delete the saved copy from this browser? Current offers will stay open.'))return;
    localStorage.removeItem(key);
    note.textContent='Saved copy deleted.';
  });
  handle(status)();
}

function renewalSummary(){
  const index=+$('pointSchool').value;
  const data=renewalPoint(offers,index,+$('growth').value);
  if(!data)return null;
  const {first,rows,rivals,benchmark}=data;
  const o=offers[index];
  const title=!first?'Even '+o.years+' years of funding leaves a gap':first.years===1?'One year of funding is enough':first.years+' years needed to tie or beat the lowest alternative';
  const difference=n=>n===0?'Tie':money(Math.abs(n))+(n>0?' more':' less');
  const line=o.school+' '+(!first?'still costs '+difference(rows.at(-1).gap)+' with the full award':(first.gap===0?'ties':'beats')+' the lowest alternative with '+first.years+' funded year'+(first.years===1?'':'s'))+'.';
  const reference='Lowest alternative at '+money(benchmark)+' over four years — '+rivals.join(' and ')+'.';
  const question='Ask '+o.school+' — “Can you confirm the '+money(o.scholarship)+' annual award for '+(first?.years||o.years)+' year'+(first?.years===1?'':'s')+'? What GPA, credit load and deadlines apply?”';
  return {title,line,reference,question,rows,difference};
}
function setupRenewal(){
  const select=$('pointSchool');
  select.replaceChildren();
  offers.forEach((o,i)=>{
    if(o.scholarship && o.years>1)select.add(new Option(o.school,String(i)));
  });
  $('checkpoint').hidden=offers.length<2 || !select.options.length;
  select.onchange=drawRenewal;
}
function drawRenewal(){
  if($('checkpoint').hidden)return;
  const {title,line,reference,question,rows,difference}=renewalSummary();
  $('pointTitle').textContent=title;
  $('pointText').textContent=line+' '+reference;
  $('pointQuestion').textContent=question;
  const container=$('pointChoices');
  container.replaceChildren();
  function mark(row){
    [...container.children].forEach((item,i)=>item.setAttribute('aria-pressed',String(i===row.years-1)));
    $('pointResult').textContent=row.years+' funded year'+(row.years===1?'':'s')+' → '+money(row.total)+' over four years. '+(row.gap?difference(row.gap)+' than the lowest alternative.':'The offers tie.');
  }
  for(const row of rows){
    const btn=document.createElement('button');
    btn.type='button';
    btn.textContent=row.years+' year'+(row.years===1?'':'s');
    const delta=document.createElement('b');
    delta.textContent=difference(row.gap);
    btn.append(delta);
    btn.onclick=()=>mark(row);
    container.append(btn);
  }
  mark(rows.find(r=>r.gap<=0)||rows.at(-1));
}
