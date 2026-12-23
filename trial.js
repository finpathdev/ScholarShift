'use strict';

const trialTasks = [
  {
    title:'Compare the offers',
    text:'Maya is comparing three colleges. Oakridge offers $12,000 a year, but imagine it ends after freshman year. Which college costs the least over all four years?',
    button:'Explore college costs', hint:'Compare the four-year totals after the scholarship ends. The smallest total wins.',
    options:['Oakridge University','Cedar State','Bayview College'],
    correct:1, explanation:'Cedar State costs $80,000. Without renewal, Oakridge rises to $104,000.'
  },
  {
    title:'Close the gap',
    text:'Maya still likes Oakridge. Its scholarship ends after year one. How much extra aid would she need each year to match Cedar State’s four-year cost?',
    button:'Check the aid gap', hint:'The gap is the difference in total costs. Look for the amount per year, not the four-year total.',
    options:['$24,000','$12,000','$6,000'],
    correct:2, explanation:'The $24,000 gap is spread over four years, so Oakridge needs $6,000 more per year.'
  },
  {
    title:'Check the paycheck',
    text:'Maya chooses Oakridge without any new aid. She has $12,000 each year and borrows the rest at 6% for 10 years. What is her regular monthly payment?',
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
function validTrial(s,now){
  return !!s && Number.isFinite(s.saved) && s.saved<=now && now-s.saved<86400000 &&
    Array.isArray(s.answers) && s.answers.length<=3 &&
    s.answers.every(a=>Number.isInteger(a)&&a>=-1&&a<=2) &&
    Array.isArray(s.elapsed) && s.elapsed.length===s.answers.length &&
    s.elapsed.every(n=>Number.isInteger(n)&&n>=0) &&
    Number.isFinite(s.ms) && s.ms>=0 && typeof s.open==='boolean' &&
    Array.isArray(s.hints) && s.hints.length===3 && s.hints.every(h=>typeof h==='boolean') &&
    (s.rating===null || (s.answers.length===3 && ratings.includes(s.rating)));
}
if(typeof module!=='undefined') module.exports={scoreTrial,trialTasks,validTrial};
else if(new URLSearchParams(location.search).get('test')==='1'){
  const key='scholarshift:guided:v2';
  const blank=()=>({answers:[],elapsed:[],ms:0,hints:[false,false,false],open:false,rating:null});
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
    run();
    persist();
    if(state.open){
      tool.replaceChildren(tools[index]);
      tool.hidden=false;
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
    const results=scoreTrial(answers);
    const score=results.filter(s=>s==='correct').length;
    summary=['ScholarShift guided test v2',...results.map((result,i)=>trialTasks[i].title+' — '+result+' ('+elapsed[i]+' s)'+(state.hints[i]?' • hint used':'')),'Ease — '+rating].join('\n');
    screen('RESULTS',score+' of 3 correct','No responses were sent. If you want to share your results, copy them and send them to the person who invited you.');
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
      try{localStorage.removeItem('scholarshift:guided:v2');}catch{unavailable();}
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
    'ScholarShift shows what college costs after financial aid and what you might owe later. Try three short tasks with Maya’s fictional offers. Open the highlighted calculator, read the numbers, then pick an answer. No personal details needed.');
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
