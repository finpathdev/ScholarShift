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
function render() {
  const growth = Number($('growth').value);
  $('rate').textContent = growth + '%';
  const risk = Number($('risk').value || -1);
  const results = offers.map((o,i) => project(o,growth,i === risk));
  const lowest = Math.min(...results.map(r => r.total));
  drawPayments(results);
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
  offers[editing] = data;
  dialog.close();
  refresh();
};
$('remove').onclick = () => { offers.splice(editing,1); dialog.close(); refresh(); };
$('cancel').onclick = () => dialog.close();
$('add').onclick = () => edit(offers.length);
$('print').onclick = () => window.print();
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
  if (!$('financing').checkValidity()) {
    output.textContent = 'Enter whole dollars from 0 to 999,999 and an annual rate from 0 to 40% with up to two decimals.';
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
