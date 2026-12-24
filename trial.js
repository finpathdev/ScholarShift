'use strict';

const trialTasks = [
  {
    title:'Which college costs the least?',
    text:'Oakridge gives Maya $12,000 for her first year only. The totals below already include that change. Which college has the smallest bill for all four years combined?',
    terms:["Scholarship","Net cost","Renewal"], feedback:'The scholarship only lowers the first year’s bill. Compare the three four-year totals, including the last three years at full tuition.',
    button:'Explore college costs', hint:'Compare the four-year totals after the scholarship ends. The smallest total wins.',
    options:['Oakridge University','Cedar State','Bayview College'],
    correct:1, explanation:'Cedar State costs $80,000. Without renewal, Oakridge rises to $104,000.'
  },
  {
    title:'How much extra aid per year?',
    text:'Oakridge costs more than Cedar State over four years. Maya wants to close that gap with an equal grant in each of the four years. How much should she ask for in ONE year?',
    terms:["Financial aid","Gap","Grant"], feedback:'The full difference covers four years. Divide it into four equal parts to find the amount for one year.',
    button:'Work out the yearly grant', hint:'Divide the full four-year gap by the number of years the grant will cover.',
    options:['$24,000','$12,000','$6,000'],
    correct:2, explanation:'$104,000 − $80,000 = $24,000 across all four years. $24,000 ÷ 4 = $6,000 of extra aid each year.'
  },
  {
    title:'What does Maya pay each month?',
    text:'Maya didn’t get the extra aid. She can pay $12,000 a year at Oakridge and borrows the rest at 6% for 10 years. What’s her regular monthly payment, rounded to the nearest dollar?',
    terms:["Loan","Interest","Monthly payment"], feedback:'The monthly rate shown applies to each $1,000 borrowed. Check the number of thousands in the loan.',
    button:'Work out the monthly payment', hint:'Divide the loan by 1,000. Multiply that result by the monthly cost per $1,000, then round to the nearest dollar.',
    options:['$622','$722','$355'],
    correct:0, explanation:'$56,000 ÷ $1,000 = 56. At about $11.10 per $1,000, that’s $621.60, or $622 a month.'
  }
];

function recapRows(index,list,calc){
  if(!index)return [];
  const totals=list.map((o,i)=>calc(o,0,i===0).total);
  const rows=list.map((o,i)=>[o.school,totals[i]]);
  const gap=totals[0]-totals[1];
  rows.push(['Gap for all 4 years combined',gap]);
  if(index===2)rows.push(['Grant needed each year',gap/4],['Grant actually received',0],['Maya pays over 4 years',12000*4],['Loan for Oakridge',totals[0]-12000*4]);
  return rows;
}
function resultLines(state){
  const first=scoreTrial(state.first),final=scoreTrial(state.answers);
  return ['Costs','Aid','Loan'].map((name,i)=>{
    const status=first[i]===final[i]?first[i]:first[i]+' → '+final[i];
    const meta=[state.elapsed[i]+'s'];
    if(state.tries[i]>1)meta.push(state.tries[i]+' tries');
    if(state.hints[i])meta.push('hint');
    return [name,status,meta.join(' · ')];
  });
}

function scoreTrial(answers) {
  return trialTasks.map((task,i)=>answers[i]===task.correct ? 'correct' :
    answers[i]===-1 || answers[i]===undefined ? 'skipped' : 'incorrect');
}

const ratings=['Very difficult','Difficult','Neutral','Easy','Very easy','Skip rating'];
function recordTry(state,index,value){
  if(state.first[index]===undefined)state.first[index]=value;
  if(value!==-1)state.tries[index]++;
  return value===-1 || value===trialTasks[index].correct;
}
function validTrial(s,now){
  return !!s && Number.isFinite(s.saved) && s.saved<=now && now-s.saved<86400000 &&
    Array.isArray(s.first) && s.first.length<=3 && s.first.every(a=>Number.isInteger(a)&&a>=-1&&a<=2) &&
    Array.isArray(s.tries) && s.tries.length===3 && s.tries.every(n=>Number.isInteger(n)&&n>=0) &&
    Array.isArray(s.answers) && s.answers.length<=3 &&
    s.answers.every(a=>Number.isInteger(a)&&a>=-1&&a<=2) &&
    Array.isArray(s.elapsed) && s.elapsed.length===s.answers.length &&
    s.elapsed.every(n=>Number.isInteger(n)&&n>=0) &&
    Number.isFinite(s.ms) && s.ms>=0 && typeof s.open==='boolean' &&
    Array.isArray(s.hints) && s.hints.length===3 && s.hints.every(h=>typeof h==='boolean') &&
    (s.rating===null || (s.answers.length===3 && ratings.includes(s.rating)));
}
function arithmetic(left,op,right){
  const clean=x=>String(x).trim().replace(/^[$]/,'');
  const parse=x=>/^-?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?$/.test(clean(x))?Number(clean(x).replaceAll(',','')):NaN;
  const a=parse(left),b=parse(right);
  if(!Number.isFinite(a)||!Number.isFinite(b))return null;
  const n=op==='+'?a+b:op==='-'?a-b:op==='*'?a*b:op==='/'&&b!==0?a/b:NaN;
  return Number.isFinite(n)?n:null;
}
function calculator(){
  const box=document.createElement('details');
  box.className='scratchMath';
  box.innerHTML=`<summary>Calculator</summary>
    <div class="mathLine">
      <input inputmode="decimal" autocomplete="off" placeholder="Number" aria-label="First number">
      <select aria-label="Operation"><option value="+">+</option><option value="-">−</option><option value="*">×</option><option value="/">÷</option></select>
      <input inputmode="decimal" autocomplete="off" placeholder="Number" aria-label="Second number">
    </div>
    <output aria-live="polite">Enter two numbers</output>
    <div class="mathButtons"><button type="button" disabled>Use result</button><button type="button">Clear</button></div>`;
  const [a,b]=box.querySelectorAll('input'),op=box.querySelector('select'),answer=box.querySelector('output');
  const [use,clear]=box.querySelectorAll('button');
  let n=null;
  function update(){
    n=arithmetic(a.value,op.value,b.value);
    use.disabled=n===null;
    answer.textContent=!a.value||!b.value?'Enter two numbers':n!==null?'= '+n.toLocaleString('en-US',{maximumFractionDigits:8}):op.value==='/'&&Number(b.value)===0?'Cannot divide by zero':'Check both numbers';
  }
  for(const field of [a,b,op])field.oninput=update;
  use.onclick=()=>{a.value=String(n);b.value='';update();op.focus();};
  clear.onclick=()=>{a.value=b.value='';op.value='+';update();a.focus();};
  return box;
}
if(typeof document!=='undefined')$('scratchSlot').append(calculator());
if(typeof module!=='undefined') module.exports={arithmetic,recapRows,resultLines,scoreTrial,trialTasks,validTrial,recordTry};
else if(new URLSearchParams(location.search).get('test')==='1'){
  const key='scholarshift:guided:v5';
  const blank=()=>({first:[],tries:[0,0,0],answers:[],elapsed:[],ms:0,hints:[false,false,false],open:false,rating:null});
  let state=blank(),started=null,active=false,summary='';
  const actions=$('trialActions'),tool=$('trialTool');

  const storage=$('trialStorage');
  const unavailable=()=>storage.textContent='Storage unavailable. Keep this tab open to finish.';
  storage.textContent='Progress stays in this browser for 24 hours after your last activity. Nothing is sent automatically.';
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    if(validTrial(saved,Date.now()))state=saved;
    else localStorage.removeItem(key);
  }catch{unavailable();}
  function tick(){
    if(started!==null)state.ms+=performance.now()-started;
    started=null;
  }
  function persist(){
    try{localStorage.setItem(key,JSON.stringify({...state,saved:Date.now()}));}
    catch{unavailable();}
  }
  function pause(){if(active){tick();persist();}}
  function run(){
    if(active && state.answers.length<3 && started===null && !document.hidden)started=performance.now();
  }
  document.addEventListener('visibilitychange',()=>document.hidden?pause():run());
  window.addEventListener('pagehide',pause);
  window.addEventListener('pageshow',run);
  function action(name,fn,primary=false){
    const button=document.createElement('button');
    button.textContent=name;
    if(primary)button.className='primary';
    button.onclick=fn;
    actions.append(button);
  }
  function recap(index){
    const box=$('recap');
    box.replaceChildren();
    if(!index)return;
    box.hidden=false;
    const title=document.createElement('strong');
    title.textContent='Maya’s four-year costs';
    box.append(title);
    for(const [label,value] of recapRows(index,offers,project)){
      const line=document.createElement('div'),amount=document.createElement('b');
      amount.textContent=money(value);
      line.append(label,amount);
      box.append(line);
    }
  }
  function review(i){
    pause();
    active=false;
    const task=trialTasks[i];
    screen('REVIEW · '+(i+1)+' OF 3',task.title,task.text);
    recap(i||1);
    const note=document.createElement('p');
    note.textContent='Your first answer was '+(task.options[state.first[i]]||'skipped')+'. '+task.explanation;
    actions.append(note);
    action('Return to task '+(state.answers.length+1),nextTask,true);
    if(i)action('Previous question',()=>review(i-1));
  }
  function screen(step,title,text){
    $('recap').hidden=true;
    [...$('milestones').children].forEach((el,i)=>{
      el.classList.toggle('done',i<state.answers.length);
      if(step.includes(' OF 3') && step.startsWith('TASK') && i===state.answers.length)el.setAttribute('aria-current','step');
      else el.removeAttribute('aria-current');
    });
    $('trialStep').textContent=step;
    $('trialProgress').value=state.answers.length;
    $('trialTitle').textContent=title;
    $('trialText').textContent=text;
    $('trialHelp').hidden=true;
    tool.hidden=true;
    actions.replaceChildren();
    window.scrollTo(0,0);
    $('trialTitle').focus({preventScroll:true});
  }
  function nextTask(){
    active=true;
    const index=state.answers.length;
    if(state.rating!==null)return finish(state.rating);
    if(index===3){
      screen('FINAL QUESTION','How easy was that?','Rate the whole experience, or skip to your results.');
      ratings.forEach(label=>action(label,()=>finish(label)));
      return;
    }
    const task=trialTasks[index];
    screen('TASK '+(index+1)+' OF 3',task.title,task.text);
    recap(index);
    $('trialHelp').hidden=false;
    showTerms($('trialHelp'),task.terms);
    run();
    persist();
    if(state.open || index>0){
      tool.replaceChildren();
      tool.hidden=false;
      if(index===0){
        // Each offer gets the same treatment. No winner badges or solved panels.
        const totals=offers.map((o,i)=>project(o,0,i===0).total);
        offers.forEach((o,i)=>{
          const row=document.createElement('div'),amount=document.createElement('strong');
          amount.textContent=money(totals[i]);
          row.className='trialCost';
          row.append(o.school,amount);
          const bar=document.createElement('div');
          bar.className='trialBar';
          bar.style.width=100*totals[i]/Math.max(...totals)+'%';
          tool.append(row,bar);
        });
      }else{
        const info=document.createElement('div');
        info.textContent=index===1?'Four-year gap = the extra cost over the entire degree. Your answer should cover just one year.':'For this 10-year loan at 6%, each $1,000 borrowed costs about $11.10 per month. Round only at the end.';
        tool.append(info);
      }
      const calc=calculator();
      calc.open=index>0;
      tool.append(calc);
      const prompt=document.createElement('strong');
      prompt.textContent='Choose your answer';
      actions.append(prompt);
      task.options.forEach((label,i)=>action(label,()=>record(i)));
    }else action(task.button+' →',()=>{state.open=true;nextTask();},true);
    const hint=document.createElement('details');
    const label=document.createElement('summary');
    label.textContent='Need a hint?';
    const text=document.createElement('p');
    text.textContent=task.hint;
    hint.append(label,text);
    hint.ontoggle=()=>{if(hint.open){state.hints[index]=true;persist();}};
    actions.append(hint);
    if(index)action('Previous question',()=>review(index-1));
    action('Skip task',()=>record(-1));
    function record(value){
      tick();
      active=false;
      if(!recordTry(state,index,value)){
        persist();
        screen('TASK '+(index+1)+' OF 3','Let’s look again',task.options[value]+' isn’t quite right. '+task.feedback);
        recap(index);
        action('Try again',nextTask,true);
        action('See the answer',()=>record(-1));
        return;
      }
      state.answers.push(value);
      state.elapsed.push(Math.round(state.ms/1000));
      state.ms=0;
      state.open=false;
      persist();
      screen('TASK '+(index+1)+' COMPLETE',value===-1?'Answer explained':'Correct!',task.explanation);
      recap(index||1);
      action(index===2?'Rate the test':'Next question',nextTask,true);
    }
  }
  function finish(rating){
    state.rating=rating;
    persist();
    const {answers,elapsed}=state;
    const results=scoreTrial(state.first);
    const final=scoreTrial(answers);
    const score=results.filter(s=>s==='correct').length;
    const lines=resultLines(state);
    summary=['ScholarShift v5 · '+score+'/3 first try',...lines.map(line=>line.join(' · ')),'Ease · '+rating].join('\n');
    screen('RESULTS',score+' of 3 correct on the first try',final.filter(r=>r==='correct').length+' of 3 solved including retries. No responses were sent. If you want to share your results, copy them and send them to the person who invited you.');
    for(const [name,status,meta] of lines){
      const card=document.createElement('div');
      card.className='trialResult';
      const title=document.createElement('strong'),details=document.createElement('span');
      title.textContent=name+' · '+status;
      details.textContent=meta;
      card.append(title,details);
      actions.append(card);
    }
    const ease=document.createElement('strong');
    ease.textContent='Ease · '+rating;
    actions.append(ease);
    const output=document.createElement('textarea');
    output.hidden=true;
    output.readOnly=true;
    output.rows=6;
    output.setAttribute('aria-label','Results to share');
    output.value=summary;
    actions.append(output);
    action('Copy results',async()=>{
      try{ await navigator.clipboard.writeText(summary); $('trialText').textContent='Copied. You choose whether to share these results.'; }
      catch{output.hidden=false;output.select();$('trialText').textContent='Use Copy to copy the selected results.';}
    },true);
    const answerKey=document.createElement('details');
    const heading=document.createElement('summary');
    heading.textContent='Review the answers';
    answerKey.append(heading);
    for(const task of trialTasks){
      const line=document.createElement('p');
      line.textContent=task.explanation;
      answerKey.append(line);
    }
    actions.append(answerKey);
    action('Clear results and leave',()=>{
      if(!confirm('Delete these test results from this browser and leave?'))return;
      active=false;
      try{localStorage.removeItem(key);}catch{unavailable();}
      location.replace(location.pathname+'#home');
    });
  }
  document.body.classList.add('testing');
  document.querySelector('.brand').removeAttribute('href');
  $('trial').hidden=false;
  document.title='Student challenge · ScholarShift';
  offers=examples.slice();
  $('growth').value=0;
  $('cash').value=12000;
  $('apr').value=6;
  $('term').value=10;
  $('risk').value='0';
  $('choice').value=$('simSchool').value='0';
  $('bonus').value=0;
  render();
  const resume=!!state.saved;
  screen('GUIDED STUDENT TEST',resume?'Welcome back':'Help Maya choose a college',
    'Compare three fictional colleges, find the extra aid Maya needs, then check her loan payment. Use the numbers provided and choose an answer. A calculator is available. Tap underlined words for help. You can retry, and we score your first answer.');
  action(resume?(state.rating?'View saved results':state.answers.length===3?'Finish test':'Resume task '+(state.answers.length+1)):'Start test',nextTask,true);
  if(resume)action('Start over',()=>{
    if(!confirm('Clear the saved test and start again?'))return;
    state=blank();nextTask();
  });
  $('leaveTrial').onclick=()=>{
    pause();
    if(!confirm('Exit the student test? '+storage.textContent)){run();return;}
    active=false;
    location.replace(location.pathname+'#home');
  };
}
