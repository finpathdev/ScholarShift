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
  else $('comparison').scrollIntoView();
};
$('try').onclick = () => {
  if (!offers.every(o=>examples.includes(o))) {
    $('risk').focus();
    $('risk').scrollIntoView({block:'center'});
    return;
  }
  offers = examples.slice();
  $('growth').value=0;
  refresh();
  $('risk').value='0';
  $('choice').value='0';
  render();
  $('comparison').scrollIntoView();
};
function render() {
  const growth = Number($('growth').value);
  $('rate').textContent = growth + '%';
  const risk = Number($('risk').value || -1);
  const results = offers.map((o,i) => project(o,growth,i === risk));
  const lowest = Math.min(...results.map(r => r.total));
  drawPayments(results);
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
      bar.setAttribute('role','img');
      group.append(bar);
    });
    chart.append(group);
  }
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
function refresh(){
  $('try').textContent = offers.every(o=>examples.includes(o)) ? 'Try scholarship loss' : 'Test assumptions';
  $('start').textContent = offers.every(o=>examples.includes(o)) ? 'Compare my offers →' : offers.length<4 ? 'Add another college →' : 'View comparison →';
  const choice = $('choice');
  choice.replaceChildren(...offers.map((o,i)=>new Option(o.school, String(i))));
  choice.selectedIndex = offers.length > 1 ? 1 : 0;
  const select = $('risk');
  select.replaceChildren(new Option('Keep awards as entered','-1'));
  offers.forEach((o,i)=>{
    if(o.years>1 && o.scholarship) select.add(new Option(o.school,String(i)));
  });
  select.disabled = select.options.length===1;
  $('status').textContent = offers.every(o=>examples.includes(o)) ? 'FICTIONAL EXAMPLES' :
    offers.some(o=>examples.includes(o)) ? 'INCLUDES EXAMPLE OFFERS' : 'YOUR COMPARISON';
  render();
}
function edit(i, imported){
  starting = false;
  $('review').hidden = !imported;
  editing = i;
  const offer = imported || offers[i] || {school:'',tuition:'',living:'',grant:0,scholarship:0,years:4};
  $('title').textContent = offers[i] ? 'Edit offer' : 'Add offer';
  $('remove').hidden = !offers[i] || offers.length===1;
  for(const key in offer) form.elements[key].value = offer[key];
  dialog.showModal();
}
form.onsubmit = event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  for(const key in data) data[key] = key==='school' ? data[key].trim() : Number(data[key]);
  if (starting) offers = [data];
  else offers[editing] = data;
  dialog.close();
  refresh();
};
$('remove').onclick = () => { offers.splice(editing,1); dialog.close(); refresh(); };
$('cancel').onclick = () => dialog.close();
$('add').onclick = () => edit(offers.length);
$('print').onclick = showReport;
$('reset').onclick = () => {
  if(!confirm('Replace all current offers with the three examples?')) return;
  $('financing').reset();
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
  $('letter').showModal();
};
$('sample').onclick = () => {
  $('paste').value = [
    'Tuition and fees $21,000','Housing and meals $10,000',
    'Books $900','State grant $4,000','Merit scholarship $8,000',
    'Direct loan $5,500','Work-study $2,000'
  ].join('\n');
};
$('back').onclick = () => $('letter').close();
$('letter').onclose = () => { $('paste').value = ''; };
$('parse').onclick = () => {
  const {fields, skipped} = readAward($('paste').value);
  if (!Object.keys(fields).length) {
    $('warning').textContent = 'No annual amounts recognized. Try the example or enter an offer manually.';
    return;
  }
  $('letter').close();
  $('review').textContent = 'Skipped '+skipped+' lines. Loans and work-study are excluded. Check every amount, enter zero where appropriate and verify renewal years. Scholarships default to one year.';
  edit(offers.length,{school:'', tuition:'',living:'',grant:'',scholarship:'',years:1,...fields});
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

function showReport() {
  if (!$('financing').reportValidity()) return false;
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
    if (r.total>min) add('p','Additional aid to match the lowest total, assuming other aid stays flat — '+money(matchingAid(r.annual,min))+' per year.');
  });
  add('p','Estimates only. Annual grants and living costs stay flat. Loans and work-study are excluded from discounts. Each annual shortfall is assumed borrowed without fees or pre-repayment interest. Verify eligibility and award conditions with each college.');
  if (!$('report').open) $('report').showModal();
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
$('download').onclick = () => { if(showReport()) $('save').click(); };
$('pdf').onclick = () => { if(showReport()) window.print(); };
