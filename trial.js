'use strict';

const trialTasks = [
  {
    title:'Compare the offers',
    text:'Use the site to find which college has the lowest four-year cost if Oakridge loses its scholarship after the first year.',
    options:['Oakridge University','Cedar State','Bayview College'],
    correct:1, explanation:'Cedar State costs $80,000. Without renewal, Oakridge rises to $104,000.'
  },
  {
    title:'Close the gap',
    text:'Keep the scholarship loss in effect. Find the extra aid Oakridge would need each year to match Cedar State over four years.',
    options:['$24,000','$12,000','$6,000'],
    correct:2, explanation:'The $24,000 gap is spread over four years, so Oakridge needs $6,000 more per year.'
  },
  {
    title:'Check the paycheck',
    text:'Keep that loss in effect. Find the monthly payment for Oakridge with $12,000 available each year, 6% interest, 10 years and no extra payment. Round to a dollar.',
    options:['$622','$722','$355'],
    correct:0, explanation:'The $56,000 balance costs about $622 per month. The $722 figure includes a $100 extra payment.'
  }
];

function scoreTrial(answers) {
  return trialTasks.map((task,i)=>answers[i]===task.correct ? 'correct' :
    answers[i]===-1 || answers[i]===undefined ? 'skipped' : 'incorrect');
}

if(typeof module!=='undefined') module.exports={scoreTrial,trialTasks};
else if(new URLSearchParams(location.search).get('test')==='1'){
  let answers=[], elapsed=[], started, summary='';
  const actions=$('trialActions');
  const toggle=collapsed=>{
    $('trialPanel').hidden=collapsed;
    $('resumeTrial').hidden=!collapsed;
  };
  const action=(name,fn,primary=false)=>{
    const button=document.createElement('button');
    button.textContent=name;
    if(primary) button.className='primary';
    button.onclick=fn;
    actions.append(button);
  };
  function screen(step,title,text){
    $('trialStep').textContent=step;
    $('trialTitle').textContent=title;
    $('trialText').textContent=text;
    actions.replaceChildren();
    toggle(false);
    $('trialPanel').scrollTop=0;
    $('trialTitle').focus({preventScroll:true});
  }
  function nextTask(){
    const index=answers.length;
    if(index===trialTasks.length){
      screen('FINAL QUESTION','How easy was that?','Choose a rating for the whole test. You can skip this question.');
      ['Very difficult','Difficult','Neutral','Easy','Very easy','Skip rating'].forEach(label=>action(label,()=>finish(label)));
      return;
    }
    const task=trialTasks[index];
    screen('TASK '+(index+1)+' OF 3',task.title,task.text+' Minimize this panel to explore, then use Resume task to answer.');
    started=performance.now();
    const record=value=>{
      answers.push(value);
      elapsed.push(Math.round((performance.now()-started)/1000));
      nextTask();
    };
    task.options.forEach((label,i)=>action(label,()=>record(i)));
    action('Skip task',()=>record(-1));
  }
  function finish(rating){
    const results=scoreTrial(answers);
    const score=results.filter(s=>s==='correct').length;
    summary=['ScholarShift student test v1',...results.map((result,i)=>trialTasks[i].title+' — '+result+' ('+elapsed[i]+' s)'),'Ease — '+rating].join('\n');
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
  }
  $('trial').hidden=false;
  $('beginTrial').onclick=nextTask;
  $('hideTrial').onclick=()=>toggle(true);
  $('resumeTrial').onclick=()=>toggle(false);
  $('leaveTrial').onclick=()=>{
    $('trial').hidden=true;
    history.replaceState(null,'',location.pathname+location.hash);
    document.body.classList.remove('testing');
  };
  document.body.classList.add('testing');
}
