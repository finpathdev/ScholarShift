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
    title:'How much help each year?',
    text:'Maya wants Oakridge to cost the same as Cedar State. If she gets the same extra amount every year for four years, how much does she need each year?',
    terms:["Financial aid","Gap","Grant"], feedback:'The full difference covers four years. Divide it into four equal parts to find the amount for one year.',
    button:'Check the aid gap', hint:'The gap is the difference in total costs. Look for the amount per year, not the four-year total.',
    options:['$24,000','$12,000','$6,000'],
    correct:2, explanation:'The $24,000 gap is spread over four years, so Oakridge needs $6,000 more per year.'
  },
  {
    title:'What does Maya pay each month?',
    text:'Maya can pay $12,000 each year at Oakridge. She borrows the rest at 6% interest for 10 years. How much will she pay each month without paying extra?',
    terms:["Loan","Interest","Monthly payment"], feedback:'Find the regular monthly amount for Oakridge. The larger optional payment includes an extra $100.',
    button:'Explore loan payments', hint:'Find Monthly in the Oakridge payment breakdown. Ignore extra payments and total interest.',
    options:['$622','$722','$355'],
    correct:0, explanation:'The $56,000 balance costs about $622 per month. The $722 figure includes a $100 extra payment.'
  }
];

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
if(typeof module!=='undefined') module.exports={scoreTrial,trialTasks,validTrial,recordTry};
else if(new URLSearchParams(location.search).get('test')==='1'){
  const key='scholarshift:guided:v3';
  const blank=()=>({first:[],tries:[0,0,0],answers:[],elapsed:[],ms:0,hints:[false,false,false],open:false,rating:null});
  let state=blank(),started=null,active=false,summary='';
  const actions=$('trialActions'),tool=$('trialTool');
  const tools=[$('offers'),$('target').closest('.match'),$('payments')];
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
  function screen(step,title,text){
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
    $('trialHelp').hidden=false;
    showTerms($('trialHelp'),task.terms);
    run();
    persist();
    if(state.open){
      tool.replaceChildren(tools[index]);
      tool.hidden=false;
      if(index===0){
        const totals=offers.map((offer,i)=>project(offer,0,i===0).total);
        [...$('offers').children].forEach((card,i)=>{
          card.style.setProperty('--cost',100*totals[i]/Math.max(...totals)+'%');
        });
      }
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
    action('Skip task',()=>record(-1));
    function record(value){
      tick();
      if(!recordTry(state,index,value)){
        persist();
        screen('TASK '+(index+1)+' OF 3','Let’s look again',task.options[value]+' isn’t quite right. '+task.feedback);
        action('Try again',nextTask,true);
        action('See the answer',()=>{
          screen('EXPLANATION',task.title,task.explanation);
          action('Continue',()=>record(-1),true);
        });
        return;
      }
      state.answers.push(value);
      state.elapsed.push(Math.round(state.ms/1000));
      state.ms=0;
      state.open=false;
      nextTask();
    }
  }
  function finish(rating){
    state.rating=rating;
    persist();
    const {answers,elapsed}=state;
    const results=scoreTrial(state.first);
    const final=scoreTrial(answers);
    const score=results.filter(s=>s==='correct').length;
    summary=['ScholarShift guided test v3 • first answers',...results.map((result,i)=>trialTasks[i].title+' — '+result+' ('+elapsed[i]+' s)'+(state.tries[i]>1?' • '+state.tries[i]+' attempts':'')+(final[i]!==result?' • final '+final[i]:'')+(state.hints[i]?' • hint used':'')),'Ease — '+rating].join('\n');
    screen('RESULTS',score+' of 3 correct on the first try',final.filter(r=>r==='correct').length+' of 3 solved including retries. No responses were sent. If you want to share your results, copy them and send them to the person who invited you.');
    const output=document.createElement('textarea');
    output.readOnly=true;
    output.rows=6;
    output.setAttribute('aria-label','Results to share');
    output.value=summary;
    actions.append(output);
    action('Copy results',async()=>{
      try{ await navigator.clipboard.writeText(summary); $('trialText').textContent='Copied. You choose whether to share these results.'; }
      catch{output.select();$('trialText').textContent='Use Copy to copy the selected results.';}
    },true);
    const key=document.createElement('details');
    const heading=document.createElement('summary');
    heading.textContent='Review the answers';
    key.append(heading);
    for(const task of trialTasks){
      const line=document.createElement('p');
      line.textContent=task.explanation;
      key.append(line);
    }
    actions.append(key);
    action('Clear results and leave',()=>{
      if(!confirm('Delete these test results from this browser and leave?'))return;
      active=false;
      try{localStorage.removeItem('scholarshift:guided:v3');}catch{unavailable();}
      location.replace(location.pathname+'#home');
    });
  }
  document.body.classList.add('testing');
  document.querySelector('.brand').removeAttribute('href');
  $('trial').hidden=false;
  document.title='Student challenge · ScholarShift';
  $('risk').value='0';
  $('choice').value=$('simSchool').value='0';
  $('bonus').value=0;
  render();
  const resume=!!state.saved;
  screen('GUIDED STUDENT TEST',resume?'Welcome back':'Help Maya choose a college',
    'ScholarShift shows what college costs after financial aid and what you might owe later. Try three short tasks with Maya’s fictional offers. Open the highlighted calculator, read the numbers, then pick an answer. Tap any underlined word to learn what it means. You can retry missed questions. Your first answers count toward your score.');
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
