'use strict';
const $ = id => document.getElementById(id);
const money = n => '$' + n.toLocaleString('en-US');
const colors = ['#604adc','#159581','#eb8254','#407cbd'];
const examples = [
  {school:'Oakridge University', tuition:22000, living:12000, grant:5000, scholarship:12000, years:4},
  {school:'Cedar State', tuition:14000, living:11000, grant:3000, scholarship:2000, years:4},
  {school:'Bayview College', tuition:19000, living:13500, grant:6000, scholarship:8000, years:1}
];
const dialog = $('editorDialog');
const form = $('editor');
let offers = examples.slice();

let activeYear = 0;
let playback = null;
let plans;
const rounded = value => money(Math.round(value));
function selectYear(index) {
  activeYear = index;
  $('yearLabel').textContent = 'Year '+(index+1);
  [...$('years').children].forEach((btn,i)=>{
    btn.setAttribute('aria-label','Year '+(i+1));
    btn.setAttribute('aria-pressed', String(i===index));
    btn.onclick = () => selectYear(i);
  });
  document.querySelectorAll('.group').forEach((group,i)=>group.classList.toggle('selected',i===index));
  $('breakdown').replaceChildren();
  scenario().forEach((result,i)=>{
    const row = document.createElement('div');
    row.className = 'row';
    row.style.setProperty('--color',colors[i]);
    const name = document.createElement('span');
    name.textContent = offers[i].school;
    const total = document.createElement('b');
    total.textContent = money(result.annual[index]);
    row.append(name,total);
    $('breakdown').append(row);
  });
}

function period(months) {
  if (months===0) return '0 mo';
  return [months>=12 ? Math.floor(months/12)+' yr' : '',months%12 ? months%12+' mo' : ''].filter(Boolean).join(' ');
}

function stopPlayback(){
  clearInterval(playback);
  playback = null;
  $('play').textContent = '▶ Play';
}
function drawPlan(results) {
  stopPlayback();
  const valid = $('financing').checkValidity();
  $('invalidPlan').hidden = valid;
  $('simBody').hidden = !valid;
  if(!valid) { plans = null; drawBudget(); return; }
  const rate = +$('apr').value;
  const years = +$('term').value;
  const loan = repayment(results[+$('simSchool').value].annual,+$('cash').value,rate,years);
  const extra = +$('bonus').value;
  const normal = schedule(loan,rate,years);
  const fast = schedule(loan,rate,years,extra);
  const length = years*12;
  const x = m => 10+520*m/length;
  const y = value => 180-168*value/Math.max(1,loan.principal);
  const path = plan => Array.from({length:length+1},(_,i)=>(i?'L':'M')+x(i)+' '+y(plan.balances[i]||0)).join(' ');
  plans = {normal,fast,x,y,length};
  $('basePath').setAttribute('d',path(normal));
  $('fastPath').setAttribute('d',path(fast));
  $('area').setAttribute('d',path(fast)+' L10 180Z');
  $('extraLabel').textContent = money(extra);
  $('monthlyPlan').textContent = 'Monthly payment rises from '+rounded(normal.payment)+' to '+rounded(fast.payment)+'.';
  if (!extra || normal.payment===fast.payment) $('monthlyPlan').textContent = 'Monthly payment '+rounded(normal.payment)+'.';
  $('duration').textContent = loan.principal ? period(fast.months) : 'No debt';
  $('savings').textContent = loan.principal ? period(normal.months-fast.months)+' and '+rounded(normal.interest-fast.interest)+' interest saved' : 'Annual funds cover this offer.';
  $('termEnd').textContent = years+' years';
  $('month').max = length;
  $('play').disabled = $('month').disabled = !loan.principal;
  document.querySelectorAll('.presets button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.textContent===money(extra))));
  updateMonth();
  drawBudget();
}

function updateMonth(){
  if (!plans) return;
  const m = +$('month').value;
  const {normal,fast,x,y} = plans;
  $('when').textContent = m ? period(m)+' into repayment' : 'Repayment begins';
  $('cursor').setAttribute('d','M'+x(m)+' 8V180');
  for (const [plan,point,label] of [[normal,'basePoint','normalBalance'],[fast,'fastPoint','fastBalance']]){
    const amount = plan.balances[m] || 0;
    $(point).setAttribute('cx',x(m));
    $(point).setAttribute('cy',y(amount));
    $(label).textContent = rounded(amount);
  }
}
$('play').onclick = () => {
  if (playback) return stopPlayback();
  if (+$('month').value===plans.length) $('month').value=0;
  $('play').textContent='Ⅱ Pause';
  playback=setInterval(()=>{
    $('month').value=+$('month').value+1;
    updateMonth();
    if (+$('month').value>=plans.length) stopPlayback();
  },Math.max(35,8000/plans.length));
};
$('month').oninput=()=>{stopPlayback();updateMonth();};
$('simSchool').onchange=$('bonus').oninput=()=>drawPlan(scenario());
document.querySelectorAll('.presets button').forEach(btn=>btn.onclick=()=>{
  $('bonus').value=btn.textContent.slice(1);
  drawPlan(scenario());
});
let editing;
let starting = false;
$('start').onclick = () => {
  if (offers.every(o=>examples.includes(o))) {
    edit(offers.length);
    starting = true;
    $('title').textContent = 'Add your first offer';
    $('review').hidden = false;
    $('review').textContent = 'Saving removes the fictional examples. You can add more colleges next.';
  } else if (offers.length<4) edit(offers.length);
  else location.hash='compare';
};
$('try').onclick = () => {
  if (!offers.every(o=>examples.includes(o))) {
    location.hash='compare';
    return;
  }
  offers = examples.slice();
  $('growth').value=0;
  refresh();
  activeYear = 1;
  $('risk').value='0';
  $('choice').value='0';
  render();
  location.hash='compare';
};
function render() {
  drawRenewal();
  const growth = Number($('growth').value);
  $('rate').textContent = growth + '%';
  const risk = Number($('risk').value || -1);
  const results = offers.map((o,i) => project(o,growth,i === risk));
  const lowest = Math.min(...results.map(r => r.total));
  drawPayments(results);
  drawPlan(results);
  showGap(results);
  $('import').disabled = offers.length >= 4;
  $('add').disabled = offers.length >= 4;
  $('add').textContent = offers.length >= 4 ? '4 offer limit' : '＋ Add offer';
  $('offers').replaceChildren();
  offers.forEach((o,i) => {
    const card = document.createElement('article');
    card.style.setProperty('--color', colors[i]);
    card.innerHTML = '<div class="row"><strong></strong><button>Edit</button></div><b></b><span>4-year net cost</span><p></p>';
    card.querySelector('strong').textContent = o.school;
    const button = card.querySelector('button');
    button.setAttribute('aria-label','Edit '+o.school);
    button.onclick = () => edit(i);
    card.querySelector('b').textContent = money(results[i].total);
    const gap = results[i].total - lowest;
    card.querySelector('p').textContent = gap ? money(gap)+' above lowest' : '✓ Lowest total';
    card.classList.toggle('best',gap === 0);
    $('offers').append(card);
  });
  const peak = Math.max(1,...results.flatMap(r=>r.annual));
  const step = Math.max(1,10 ** Math.floor(Math.log10(peak/4)));
  const ceiling = Math.ceil(peak/(4*step))*4*step;
  const chart = $('chart');
  chart.replaceChildren();
  for(let i=0;i<=4;i++){
    const tick = document.createElement('div');
    tick.className = 'tick';
    tick.style.bottom = i*25+'%';
    tick.textContent = money(i*ceiling/4);
    chart.append(tick);
  }
  for(let year=0;year<4;year++){
    const group = document.createElement('div');
    group.className = 'group';
    group.dataset.year = 'Year '+(year+1);
    results.forEach((r,i)=>{
      const bar = document.createElement('div');
      bar.style.height = r.annual[year]/ceiling*100+'%';
      bar.style.background = colors[i];
      bar.title = offers[i].school+' • '+group.dataset.year+' • '+money(r.annual[year]);
      bar.setAttribute('aria-label',bar.title);
      bar.setAttribute('role','button');
      bar.tabIndex = 0;
      bar.onclick = () => selectYear(year);
      bar.onkeydown = e => {
        if (e.key==='Enter' || e.key===' ') { e.preventDefault(); selectYear(year); }
      };
      group.append(bar);
    });
    chart.append(group);
  }
  selectYear(activeYear);
  $('table').replaceChildren(...results.map((r,i)=>{
    const line = document.createElement('p');
    line.textContent = offers[i].school+' — '+r.annual.map((n,j)=>'Y'+(j+1)+' '+money(n)).join(' · ');
    return line;
  }));
  const winners = offers.filter((_,i)=>results[i].total===lowest).map(o=>o.school);
  const extra = risk<0 ? 0 : results[risk].total-project(offers[risk],growth).total;
  $('insight').textContent = (risk<0 ? '' : 'Losing this award adds '+money(extra)+' over four years. ')+
    winners.join(' and ')+(winners.length>1?' tie at ':' has the lowest total at ')+money(lowest)+'.';
}
function captureSelections(){
  return Object.fromEntries(['simSchool','choice','pointSchool','risk'].map(id=>[id,offers[+$(id).value]]));
}
function refresh(previous={}){
  setupRenewal();
  drawStress();
  $('try').textContent = offers.every(o=>examples.includes(o)) ? 'Try scholarship loss' : 'Test assumptions';
  $('start').textContent = offers.every(o=>examples.includes(o)) ? 'Compare my offers →' : offers.length<4 ? 'Add another college →' : 'View comparison →';
  $('simSchool').replaceChildren(...offers.map((o,i)=>new Option(o.school,String(i))));
  const choice = $('choice');
  choice.replaceChildren(...offers.map((o,i)=>new Option(o.school, String(i))));
  choice.selectedIndex = offers.length > 1 ? 1 : 0;
  const select = $('risk');
  select.replaceChildren(new Option('Keep awards as entered','-1'));
  offers.forEach((o,i)=>{
    if(o.years>1 && o.scholarship) select.add(new Option(o.school,String(i)));
  });
  select.disabled = select.options.length===1;
  for(const [id,offer] of Object.entries(previous)){
    const index=offers.indexOf(offer);
    if(index>=0 && [...$(id).options].some(option=>option.value===String(index))) $(id).value=String(index);
  }
  $('status').textContent = offers.every(o=>examples.includes(o)) ? 'FICTIONAL EXAMPLES' :
    offers.some(o=>examples.includes(o)) ? 'INCLUDES EXAMPLE OFFERS' : 'YOUR COMPARISON';
  render();
}
function updateFees(){
  const fee=+form.elements.monthlyFee.value;
  const months=form.elements.feeMonths;
  months.disabled=$('monthsField').hidden=$('monthlyNote').hidden=!(fee>0);
  $('monthlyNote').textContent=months.checkValidity() && fee>0
    ? money(fee*Number(months.value))+' extra per year, held flat for four years.'
    : 'Check how many months you pay this charge each year.';
}
form.elements.monthlyFee.oninput=form.elements.feeMonths.oninput=updateFees;
function edit(i, imported){
  starting = false;
  $('flags').hidden = !imported || !$('flagList').childElementCount;
  $('flags').open = !$('flags').hidden;
  $('review').hidden = !imported;
  $('editWarnings').hidden=!imported || !$('editWarnings').childElementCount;
  editing = i;
  const offer = imported || offers[i] || {school:'',tuition:'',living:'',grant:0,scholarship:0,years:4};
  dialog.scrollTop=0;
  $('title').textContent = offers[i] ? 'Edit offer' : 'Add offer';
  $('remove').hidden = !offers[i] || offers.length===1;
  form.elements.school.setCustomValidity('');
  for(const [key,value] of Object.entries({firstGrant:0,monthlyFee:0,feeMonths:'',...offer})) form.elements[key].value=value;
  updateFees();
  dialog.showModal();
}
form.elements.school.oninput=()=>form.elements.school.setCustomValidity('');
form.onsubmit = event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  for(const key in data) data[key] = key==='school' ? data[key].trim() : Number(data[key]);
  if(!starting && offers.some((o,i)=>i!==editing && schoolKey(o.school)===schoolKey(data.school))){
    form.elements.school.setCustomValidity('This name is already in use. Add a campus or offer year to distinguish it.');
    form.elements.school.reportValidity();
    return;
  }
  const previous=starting ? {} : captureSelections();
  if (starting) offers = [data];
  else {
    for(const key in previous) if(previous[key] && previous[key]===offers[editing]) previous[key]=data;
    offers[editing] = data;
  }
  dialog.close();
  if(location.hash==='#scanner') $('back').click();
  refresh(previous);
  location.hash='compare';
};
$('remove').onclick = () => {
  if(offers.length<=1 || !offers[editing] || !confirm('Remove '+offers[editing].school+' from your comparison?'))return;
  const previous=captureSelections();
  offers.splice(editing,1);
  dialog.close();
  refresh(previous);
};
$('cancel').onclick = () => dialog.close();
$('add').onclick = () => edit(offers.length);
$('print').onclick = showReport;
$('reset').onclick = () => {
  if(!confirm('Replace current offers with the three examples and reset all calculator settings? Your saved copy stays unchanged.')) return;
  $('financing').reset();
  $('expenses').reset();
  $('grades').reset();
  activeYear = 0;
  for(const id of ['lossRate','growthCap','futureYears','graduate','alternative','horizon','bonus','month']){
    $(id).value=$(id).defaultValue;
  }
  occupation=0;
  offers = examples.slice();
  $('growth').value = 0;
  refresh();
};
$('growth').oninput = $('risk').onchange = render;
refresh();

function drawPayments(results) {
  const output = $('payments');
  output.replaceChildren();
  const valid = $('financing').checkValidity();
  const salary = +$('salary').value;
  $('gross').textContent = valid ? money(Math.round(salary/12))+' gross monthly pay before taxes and deductions. Salary is an example you can change.' : '';
  if (!valid) {
    output.textContent = 'Check the highlighted fields. Salary must be positive, annual cash cannot be negative and interest must be 0–40%.';
    return;
  }
  results.forEach((result,i)=>{
    const loan = repayment(result.annual, +$('cash').value, +$('apr').value, +$('term').value);
    const line = document.createElement('div');
    line.style.setProperty('--color',colors[i]);
    const name = document.createElement('strong');
    name.textContent = offers[i].school;
    line.append(name);
    for (const [label, amount] of [['Borrowed',loan.principal],['Total interest',loan.interest],['Monthly',loan.monthly]]) {
      const item = document.createElement('span');
      const number = document.createElement('b');
      number.textContent = money(Math.round(amount));
      item.append(label,number);
      line.append(item);
    }
    const share = document.createElement('span');
    const percent = payShare(loan.monthly,salary);
    share.textContent = percent.toFixed(1)+'% of gross pay';
    share.className = 'share';
    share.style.setProperty('--width', Math.min(100,percent)+'%');
    line.append(share);
    output.append(line);
  });
}
$('financing').oninput = render;
$('financing').onsubmit = event => event.preventDefault();
$('import').onclick = () => {
  $('warning').textContent = '';
  location.hash='scanner';
};
$('sample').onclick = () => {
  if($('paste').value.trim() && !confirm('Replace the current text with a fictional letter?'))return;
  $('paste').value = [
    'Tuition and fees $21,000','Housing and meals $10,000',
    'Books $900','State grant $4,000','Merit scholarship $8,000',
    'Direct loan $5,500','Work-study $2,000'
  ].join('\n');
  updateClues();
};
$('back').onclick = () => {
  $('letter').dispatchEvent(new Event('close'));
  $('paste').value = '';
  $('flagList').replaceChildren();
  $('warning').textContent = '';
  updateClues();
};
$('parse').onclick = () => {
  const flags=[];
  const verified=[];
  const {fields, skipped} = readAward($('paste').value,flags,verified);
  $('flagList').replaceChildren(...flags.map(({line,reason})=>{
    const item=document.createElement('li');
    const label=document.createElement('strong');
    label.textContent=reason;
    item.append(label,document.createElement('br'),line);
    return item;
  }));
  if (!Object.keys(fields).length && !flags.length) {
    $('warning').textContent = 'No annual amounts recognized. Try the example or enter an offer manually.';
    return;
  }
  if(offers.length>=4) return;
  $('review').textContent = 'Skipped '+skipped+(skipped===1?' line.':' lines.')+' Loans and work-study are excluded. Check every amount, enter zero where appropriate and verify renewal years. Scholarships default to one year.';
  edit(offers.length,{school:'', tuition:'',living:'',grant:'',scholarship:'',years:1,...fields});
  if(fields.firstGrant && fields.grant===undefined) form.elements.grant.value=0;
  if(fields.firstGrant) $('review').textContent+=' '+money(fields.firstGrant)+' applies only in year one.';
  if(fields.monthlyFee) $('review').textContent+=' Confirm months billed for '+money(fields.monthlyFee)+' per month.';
  if(verified.length) $('review').textContent+=' Verified annual totals — '+verified.map(row=>row.label+' '+money(row.annual)).join(', ')+'.';
  starting=offers.every(o=>examples.includes(o));
  if(starting) $('review').textContent+=' Saving replaces fictional examples.';
};

function scenario() {
  return offers.map((o,i)=>project(o,+$('growth').value,String(i)===$('risk').value));
}

function showGap(results) {
  const index = +$('choice').value;
  const min = Math.min(...results.map(r=>r.total));
  const gap = results[index].total - min;
  const aid = matchingAid(results[index].annual,min);
  $('target').textContent = gap ? money(aid)+' per year' : 'Lowest estimated cost';
  $('reason').textContent = gap
    ? 'Extra aid needed each year to close a '+money(gap)+' four-year gap with '+offers[results.findIndex(r=>r.total===min)].school+', assuming other aid stays the same.'
    : (offers.length===1 ? 'Add a second offer to compare costs.' : 'This offer already matches the lowest total. Ask which awards renew.');
  return aid;
}
$('choice').onchange = () => showGap(scenario());
$('draft').onclick = () => {
  const results = scenario();
  const i = +$('choice').value;
  const aid = showGap(results);
  const risk = +$('risk').value;
  const assumption = risk>=0 ? ' This scenario assumes the scholarship at '+offers[risk].school+' ends after the first year.' : '';
  $('message').value = [
    'Subject: Financial aid review for [student name]',
    'Dear '+offers[i].school+' Financial Aid Office,',
    'I’m comparing my college options. I estimate my four-year net cost at '+offers[i].school+' would be '+money(results[i].total)+' with '+$('growth').value+'% annual tuition growth.'+assumption,
    aid ? 'I estimate that an additional '+money(aid)+' per year would close the gap with my lowest-cost option. Could you tell me whether I can request a review or apply for additional grants or scholarships?' : 'Could you confirm which grants and scholarships renew each year and what conditions I need to meet?',
    'Please let me know about any deadlines and what documentation you need.',
    'Thank you,\n[Student name]'
  ].join('\n\n');
  $('copy').textContent = 'Copy draft';
  $('mail').showModal();
};
$('closeMail').onclick = () => $('mail').close();
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('message').value);
    $('copy').textContent = 'Copied';
  } catch {
    $('message').select();
    $('copy').textContent = 'Select Copy from your menu';
  }
};

function showReport(open=true) {
  if (!reportReady()) return false;
  const paper = $('paper');
  paper.replaceChildren();
  function add(tag,text) {
    const node = document.createElement(tag);
    node.textContent = text;
    paper.append(node);
    return node;
  }
  add('h2','ScholarShift • College comparison').id = 'reportTitle';
  add('p',$('status').textContent+' • '+new Date().toLocaleDateString('en-US'));
  add('p',$('insight').textContent);
  if(!$('checkpoint').hidden){
    const check=renewalSummary();
    add('h3','Scholarship break-even');
    add('p',check.line+' '+check.reference);
    add('p','Using original award lengths and '+$('growth').value+'% growth, varying only the selected award. '+check.rows.map(r=>r.years+' yr → '+money(r.total)).join(' · '));
    add('p',check.question);
    add('h3','Current comparison');
  }
  const risk = +$('risk').value;
  const salary = +$('salary').value;
  add('p','Annual tuition growth '+$('growth').value+'%. '+(risk>=0 ? 'Scholarship ends after year one at '+offers[risk].school+'.' : 'Awards follow the entered durations.')+' Annual funds '+money(+$('cash').value)+'. Fixed rate '+$('apr').value+'% over '+$('term').value+' years. Gross salary '+money(salary)+' per year.');
  const results = scenario();
  const min = Math.min(...results.map(r=>r.total));
  results.forEach((r,i)=>{
    const loan = repayment(r.annual,+$('cash').value,+$('apr').value,+$('term').value);
    const o = offers[i];
    add('h3',o.school+' • '+money(r.total));
    add('p','Tuition and fees '+money(o.tuition)+', living costs '+money(o.living)+', annual grants '+money(o.grant)+', scholarship '+money(o.scholarship)+' for '+(risk===i?1:o.years)+' year(s).');
    add('p',r.annual.map((n,y)=>'Year '+(y+1)+' '+money(n)).join('  /  '));
    add('p','Estimated borrowing '+money(loan.principal)+' • Interest '+money(Math.round(loan.interest))+' • Monthly '+money(Math.round(loan.monthly))+' ('+payShare(loan.monthly,salary).toFixed(1)+'% of gross pay).');
    if(o.firstGrant) add('p','Additional grants in year one only — '+money(o.firstGrant)+'.');
    if(o.monthlyFee) add('p','Extra charges — '+money(o.monthlyFee)+' × '+o.feeMonths+' months = '+money(o.monthlyFee*o.feeMonths)+' each year.');
    if (r.total>min) add('p','Additional aid to match the lowest total, assuming other aid stays flat — '+money(matchingAid(r.annual,min))+' per year.');
  });
  if (plans) {
    const {normal,fast} = plans;
    add('h3','Payoff scenario • '+offers[+$('simSchool').value].school);
    add('p',normal.months ? 'With up to '+money(+$('bonus').value)+' extra applied to principal monthly, estimated payoff takes '+period(fast.months)+'. Savings of '+period(normal.months-fast.months)+' and '+rounded(normal.interest-fast.interest)+' in interest compared with standard payments.' : 'No borrowing needed for this offer.');
  }
  const monthly = budgetValues();
  if(monthly){
    add('h3','Monthly budget • '+offers[+$('simSchool').value].school);
    add('p','With '+$('cut').value+'% assumed deductions, take-home pay is '+rounded(monthly.pay)+'. Living costs are '+rounded(monthly.expenses)+' and the first loan payment is '+rounded(monthly.payment)+'. Estimated '+(monthly.left<0?'shortfall ':'remainder ')+rounded(Math.abs(monthly.left))+'.');
  }
  add('p','Estimates only. Recurring grants and living costs stay flat. Loans and work-study are excluded from discounts. Each annual shortfall is assumed borrowed without fees or pre-repayment interest. Verify eligibility and award conditions with each college.');
  if (open && !$('report').open) $('report').showModal();
  return true;
}
$('closeReport').onclick = () => $('report').close();
$('save').onclick = () => {
  const html = '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ScholarShift comparison</title><style>body{max-width:780px;margin:3% auto;padding:20px;color:#22233e;font:16px/1.5 system-ui;overflow-wrap:anywhere}h3{color:#5141be;border-top:1px solid #ddd;padding-top:14px}p{margin:6px 0}</style><body>'+$('paper').outerHTML+'</body></html>';
  const url = URL.createObjectURL(new Blob([html],{type:'text/html'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'ScholarShift-report.html';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
};
$('printReport').onclick = () => window.print();
$('download').onclick = () => { if(showReport(false)) $('save').click(); };
$('pdf').onclick = () => { if(showReport()){ window.print(); $('report').close(); } };

$('futureYears').oninput=drawFuture;
$('lossRate').oninput=$('growthCap').oninput=drawStress;
setupSnapshot();
setupLabs();
setupPages();
