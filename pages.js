'use strict';

const jobs = [
  [
    "Computer hardware engineer",
    161740,
    "https://www.bls.gov/ooh/architecture-and-engineering/computer-hardware-engineers.htm"
  ],
  [
    "Mechanical engineer",
    104110,
    "https://www.bls.gov/ooh/architecture-and-engineering/mechanical-engineers.htm"
  ],
  [
    "Software developer",
    135980,
    "https://www.bls.gov/ooh/computer-and-information-technology/software-developers.htm"
  ],
  [
    "Financial analyst",
    102740,
    "https://www.bls.gov/ooh/business-and-financial/financial-analysts.htm"
  ],
  [
    "Data scientist",
    120230,
    "https://www.bls.gov/ooh/math/data-scientists.htm"
  ],
  [
    "Aerospace engineer",
    134960,
    "https://www.bls.gov/ooh/architecture-and-engineering/aerospace-engineers.htm"
  ]
];
let occupation = 0;
function investment(total, graduate, alternative, years){
  const cost = total + 4 * alternative;
  const premium = graduate - alternative;
  const net = premium * years - cost;
  return {net, percent: cost ? 100*net/cost : null, years: cost===0 ? 0 : premium>0 ? cost/premium : null};
}
function renewalClues(text){
  return text.split(/\r?\n/).filter(line=>/\b(gpa|credits?|full[- ]time|renew\w*|academic standing|non[- ]?renewable|one[- ]time|satisfactory academic progress)\b/i.test(line)).slice(0,6);
}
if(typeof module!=='undefined') module.exports={investment,renewalClues};

function showCareer(){
  const [title,median,url]=jobs[occupation];
  $('occupation').textContent=title;
  $('benchmark').textContent=money(median)+' is the May 2025 U.S. median across experience levels. Enter a separate starting salary below.';
  $('source').href=url;
  $('jobs').replaceChildren(...jobs.map(([name,wage],i)=>{
    const btn=document.createElement('button');
    btn.setAttribute('aria-pressed',String(occupation===i));
    btn.textContent=name;
    const value=document.createElement('b');
    value.textContent=money(wage);
    btn.append(value);
    btn.onclick=()=>{occupation=i;showCareer();$('jobs').children[i].focus({preventScroll:true});};
    return btn;
  }));
  showReturns();
}
function showReturns(){
  const years=+$('horizon').value;
  $('horizonLabel').textContent=years;
  const valid=$('graduate').checkValidity() && $('alternative').checkValidity();
  $('applySalary').disabled=!$('graduate').checkValidity();
  $('roi').replaceChildren();
  if(!valid){$('roi').textContent='Enter whole dollar amounts. Graduate pay must be positive.';return;}
  scenario().forEach((r,i)=>{
    const result=investment(r.total,+$('graduate').value,+$('alternative').value,years);
    const item=document.createElement('div');
    const title=document.createElement('b');
    title.textContent=offers[i].school;
    const number=document.createElement('strong');
    number.textContent=result.percent===null?'No upfront cost':result.percent.toFixed(1)+'%';
    const detail=document.createElement('p');
    detail.textContent=(result.net<0?'−':'')+money(Math.abs(result.net))+' net over '+years+' yr · '+(result.years===null?'No break-even at this pay':'Break-even in '+result.years.toFixed(1)+' yr');
    item.append(title,number,detail);
    $('roi').append(item);
  });
}
function showRisks(){
  const growth=+$('growth').value;
  $('risks').replaceChildren(...offers.map((o,i)=>{
    const card=document.createElement('article');
    const name=document.createElement('strong');
    name.textContent=o.school;
    const amount=document.createElement('b');
    const difference=project(o,growth,true).total-project(o,growth).total;
    amount.textContent='+'+money(difference);
    const note=document.createElement('p');
    note.textContent=o.scholarship ? money(o.scholarship)+' per year for '+o.years+' yr as entered.' : 'No scholarship entered.';
    card.append(name,amount,note);
    if(difference){
      const test=document.createElement('button');
      test.textContent=String(i)===$('risk').value?'Restore award':'Test loss';
      test.onclick=()=>{
        $('risk').value=String(i)===$('risk').value?'-1':String(i);
        $('choice').value=String(i);
        render();showRisks();showGrades();
      };
      card.append(test);
    }
    return card;
  }));
  $('aidScenario').textContent=$('insight').textContent;
}
function setMenu(open){
  $('menu').setAttribute('aria-expanded',String(open));
  $('links').classList.toggle('open',open);
  $('menu').textContent=open?'×':'☰';
}
function setTheme(dark){
  document.documentElement.classList.toggle('dark',dark);
  $('theme').setAttribute('aria-pressed',String(dark));
  $('theme').textContent=dark?'☀':'☾';
  $('theme').title=dark?'Use light mode':'Use dark mode';
}
function reportReady(){
  return $('financing').checkValidity() && $('expenses').checkValidity();
}
function route(){
  const links=[...$('links').children];
  const current=links.find(a=>a.hash===location.hash)||links[0];
  const id=current.hash.slice(1);
  for(const link of [...links,...$('shortcuts').children]){
    if(link.hash===current.hash) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  for(const view of document.querySelectorAll('.page')) view.hidden=view.id!==id;
  document.title=current.textContent+' · ScholarShift';
  setMenu(false);
  stopPlayback();
  if(id==='careers') showCareer();
  if(id==='aid'){showRisks();setupAwards();}
  if(id==='simulator') drawBudget();
  if(id==='scanner') {
    $('parse').disabled=offers.length>=4;
    $('warning').textContent=offers.length>=4?'Remove an offer in Compare before adding a fifth.':'';
    updateClues();
  }
  if(id==='reports'){
    const valid=reportReady();
    for(const key of ['download','pdf','print']) $(key).disabled=!valid;
    $('summary').replaceChildren();
    if(valid){
      showReport(false);
      $('summary').innerHTML=$('paper').innerHTML;
      $('summary').firstElementChild.removeAttribute('id');
    } else {
      const problems=[...document.querySelectorAll('#financing :invalid, #expenses :invalid')]
        .map(input=>input.labels?.[0]?.textContent.trim() || input.id);
      $('summary').textContent='Fix these fields before exporting a complete report — '+problems.join(', ')+'. ';
      const fix=document.createElement('a');
      fix.href='#simulator';
      fix.textContent='Review simulator and budget';
      fix.onclick=()=>window.addEventListener('hashchange',()=>{
        document.querySelector('#financing :invalid, #expenses :invalid')?.focus();
      },{once:true});
      $('summary').append(fix);
    }
  }
  $(id).focus({preventScroll:true});
  window.scrollTo(0,0);
}
function updateClues(){
  drawWarnings();
  const clues=renewalClues($('paste').value);
  $('clues').textContent=clues.length ? clues.join('\n') : 'Lines mentioning GPA, full-time status, credits or renewal will appear here. Confirm conditions with the college.';
}
function setupPages(){
  try {setTheme(localStorage.getItem('scholarTheme')==='dark');} catch {setTheme(false);}
  $('theme').onclick=()=>{
    const dark=!document.documentElement.classList.contains('dark');
    setTheme(dark);
    try{localStorage.setItem('scholarTheme',dark?'dark':'light');}catch{}
  };
  $('menu').onclick=()=>setMenu(!$('links').classList.contains('open'));
  $('links').onclick=()=>setMenu(false);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false);});
  $('paste').oninput=updateClues;
  for(const key of ['graduate','alternative','horizon']) $(key).oninput=showReturns;
  $('applySalary').onclick=()=>{
    $('salary').value=$('graduate').value;
    render();
    location.hash='simulator';
  };
  window.addEventListener('hashchange',route);
  route();
}
