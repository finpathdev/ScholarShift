'use strict';
const meanings={
  'Offer':'A college’s estimate of what it costs and what help you can get to pay for it.',
  'Tuition':'The price of classes. Housing, meals and other fees can cost extra.',
  'Scholarship':'Money that lowers your college cost. You may need certain grades to keep it each year.',
  'Grant':'Money for school that you usually do not repay. Check whether it lasts more than one year.',
  'Net cost':'College costs minus grants and scholarships. This is what you still need to cover.',
  'Renewal':'Keeping an award for another year. Check the school’s rules and deadlines.',
  'Financial aid':'Help paying for school. Grants and scholarships lower the cost. Loans must be repaid.',
  'Gap':'Here, the difference between two four-year costs. Divide it by four to find the extra help needed each year.',
  'GPA':'Grade point average. Some scholarships require you to stay above a particular GPA.',
  'Loan':'Money you borrow and pay back later, usually with extra money called interest.',
  'Interest':'The price of borrowing money. A 6% yearly rate costs about $60 in one year if $1,000 stays unpaid.',
  'Monthly payment':'What you pay the lender each month. It includes part of the amount borrowed and any interest due.',
  'Principal':'The amount borrowed that you still owe, before interest.',
  'Gross pay':'What you earn before taxes and other deductions come out.',
  'Take-home pay':'The part of your paycheck you actually receive after deductions.',
  'Median pay':'Half the people in this job earn less and half earn more. Starting pay can be different.',
  'Break-even':'When two choices cost the same, or when extra earnings have covered the cost of a degree.'
};
const guides={
  home:['Start with what you’ll pay after free aid. Then check what you might need to borrow.','Offer','Grant','Scholarship','Loan'],
  compare:['Compare all four years. A cheaper first year can hide a big jump later.','Tuition','Net cost','Scholarship','Renewal','Break-even'],
  scanner:['Remove personal details first. Check each amount and how often it applies before you save.','Offer','Grant','Scholarship','Loan'],
  simulator:['Enter what you can pay each year. The calculator assumes you borrow the rest.','Loan','Principal','Interest','Monthly payment','Take-home pay'],
  careers:['Choose a job, then enter your own starting pay estimate to compare college with working right away.','Median pay','Gross pay','Break-even'],
  aid:['Check the grades you need to keep your award. Then see how much extra help would make two colleges cost the same.','Financial aid','GPA','Renewal','Gap'],
  reports:['Check your assumptions before sharing. Your report may include personal numbers.','Net cost','Principal','Interest','Gross pay']
};
let beginner=true;
try{beginner=localStorage.getItem('scholarshift:beginner')!=='off';}catch{}
function aidExample(scholarship){
  const grant=4000,price=20000,loan=5000;
  const net=price-grant-scholarship;
  return {price,grant,scholarship,loan,net,cash:net-loan};
}
function showTerms(host,terms){
  host.replaceChildren();
  const controls=document.createElement('div');
  controls.className='wordList';
  const output=document.createElement('p');
  output.setAttribute('role','status');
  output.hidden=true;
  for(const term of terms){
    const btn=document.createElement('button');
    btn.type='button';
    btn.textContent=term;
    btn.setAttribute('aria-expanded','false');
    btn.onclick=()=>{
      const expand=btn.getAttribute('aria-expanded')==='false';
      for(const button of controls.children)button.setAttribute('aria-expanded','false');
      btn.setAttribute('aria-expanded',String(expand));
      output.hidden=!expand;
      output.textContent=expand?meanings[term]:'';
    };
    controls.append(btn);
  }
  host.append(controls,output);
}
function buildGuide(){
  const box=document.createElement('aside');
  box.className='learnBox';
  box.innerHTML='<button type="button" class="learnToggle" aria-label="Beginner mode"></button><div class="learnBody"><p></p><div class="termHost"></div><details><summary>How does aid change my bill?</summary><p>One fictional year costs $20,000. Try turning a $6,000 scholarship on and off.</p><label><input type="checkbox" checked> Keep the scholarship</label><div class="aidDiagram" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="billLabels"></div><p role="status"></p></details></div>';
  const toggle=box.querySelector('button'),body=box.querySelector('.learnBody'),example=box.querySelector('details');
  const keep=box.querySelector('input');
  function paint(){
    const e=aidExample(keep.checked?6000:0);
    const labels=box.querySelector('.billLabels');
    labels.replaceChildren();
    ['Grant','Scholarship','Loan','Cash'].forEach((name,i)=>{
      const value=e[name.toLowerCase()];
      box.querySelectorAll('i')[i].style.width=(100*value/e.price)+'%';
      const label=document.createElement('span');
      label.textContent=name+' '+money(value);
      labels.append(label);
    });
    example.lastElementChild.textContent='Net cost '+money(e.net)+'. You pay '+money(e.cash)+' now and borrow $5,000. The loan changes when you pay. You still owe it, plus interest.';
  }
  keep.onchange=paint;
  paint();
  function update(){
    const id=location.hash.slice(1);
    const page=Object.hasOwn(guides,id)?id:'home';
    const [tip,...terms]=guides[page];
    toggle.textContent=beginner?'Beginner mode • On':'Beginner mode • Off';
    toggle.setAttribute('aria-pressed',String(beginner));
    body.hidden=!beginner;
    body.firstElementChild.textContent=tip+' Tap a word for its meaning.';
    showTerms(box.querySelector('.termHost'),terms);
    example.open=false;
    if(page==='home') document.querySelector('.hero').after(box);
    else $(page).prepend(box);
  }
  toggle.onclick=()=>{
    beginner=!beginner;
    try{localStorage.setItem('scholarshift:beginner',beginner?'on':'off');}catch{}
    update();
    toggle.focus({preventScroll:true});
  };
  window.addEventListener('hashchange',update);
  update();
}
if(typeof module!=='undefined')module.exports={aidExample,meanings,guides};
else if(new URLSearchParams(location.search).get('test')!=='1')buildGuide();
