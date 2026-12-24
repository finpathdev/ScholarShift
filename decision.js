'use strict';
// Change only one renewal term. All other offers keep their entered terms.
function reviewTerms(list,growth,calc){
 const totals=list.map(o=>calc(o,growth).total);
 return list.flatMap((o,i)=>{
  if(!o.scholarship||list.length<2)return [];
  const other=Math.min(...totals.filter((_,j)=>j!==i));
  const alternatives=list.filter((_,j)=>j!==i&&totals[j]===other).map(x=>x.school);
  const costs=[1,2,3,4].map(years=>calc({...o,years},growth).total);
  const threshold=costs.findIndex(c=>c<=other)+1;
  return [{i,other,alternatives,costs,threshold,swing:costs[0]-costs[3],decisive:threshold>1}];
 }).sort((a,b)=>Number(b.decisive)-Number(a.decisive)||b.swing-a.swing);
}
function outcomeText(record){
 const days=Math.floor((record.end-record.start)/86400000);
 const changed=record.school.trim().toLowerCase()!==record.final.trim().toLowerCase();
 return ['ScholarShift · voluntary self-report',days+' days since first choice',
  'Decision: '+record.stage,'School name changed: '+(changed?'yes':'no'),
  'Role of ScholarShift: '+record.role,
  'First-year cost compared with initial estimate: '+(record.actual===null||changed?'not compared':record.actual===record.estimate?'same':record.actual>record.estimate?'higher':'lower')
 ].join('\n');
}
if(typeof module!=='undefined')module.exports={reviewTerms,outcomeText};
else if(new URLSearchParams(location.search).get('test')!=='1')(()=>{
 const q=s=>document.querySelector(s);
 const el=(tag,value,parent)=>{
  const x=document.createElement(tag);x.textContent=value;parent.append(x);return x;
 };
 function fold(parent,nodes,title){
  const area=el('details','',parent);
  area.className='ssFold';nodes[0].before(area);el('summary',title,area);
  area.append(...nodes);return area;
 }
 const home=$('home'),compare=$('compare');
 const tools=fold(home,[q('#home .planTools'),q('#home .tiles')],'More tools · tuition, careers and repayment');
 const family=q('#home .familyBar');
 tools.before(family);
 const extra=fold(compare,[...compare.querySelectorAll(':scope > .familyLink,:scope > .planTools')],'Family, scholarship and career tools');
 $('offers').after(extra);
 const quick=el('div','',home);quick.id='quickPath';family.before(quick);
 const sample=el('button','Explore sample offers',quick);
 sample.onclick=()=>{location.hash='compare'};
 const scan=el('a','Scan an aid letter',quick);scan.href='#scanner';
 const resume=el('a','Return to my decision',quick);
 resume.href='#compare';resume.hidden=true;
 resume.onclick=()=>{log.open=true;requestAnimationFrame(()=>requestAnimationFrame(()=>{title.focus();log.scrollIntoView({block:'center'})}))};
 const intro=q('.intro p');
 intro.textContent='Add an offer to see four years of costs. No letter yet? Try three example colleges.';
 const guide=q('.learnBox');
 if(guide){
  const body=guide.querySelector('.learnBody');
  fold(body,[body.querySelector('.termHost'),body.querySelector('details')],'Explain the terms and show an example');
 }
 const review=el('section','',compare);review.id='verifyTerms';$('offers').after(review);
 const log=el('details','',compare);log.id='decisionLog';log.className='ssFold';review.after(log);
 const title=el('summary','',log),content=el('div','',log);
 const key='scholarshift:decision:v1';
 const message=el('p','',log);message.setAttribute('role','status');
 const status=t=>{message.textContent=t};
 let saved=null;
 function read(){
  const data=JSON.parse(localStorage.getItem(key));
  if(data&&(typeof data.school!=='string'||!Number.isFinite(data.start)||!Number.isFinite(data.estimate)))throw Error();
  return data;
 }
 let blocked=false;
 try{saved=read()}catch{blocked=true}
 function save(data){
  try{
   if(JSON.stringify(read())!==JSON.stringify(saved))return status('This record changed in another tab. Reload before saving.');
   if(data)localStorage.setItem(key,JSON.stringify(data));else localStorage.removeItem(key);
   saved=data;drawLog();status(data?'Saved on this device.':'Decision record deleted.');
  }catch{status('Browser storage is unavailable. No changes saved.')}
 }
 function field(parent,caption,type,values){
  const label=el('label',caption,parent),control=el(type==='select'?'select':'input','',label);
  if(values)for(const v of values)control.add(new Option(v,v));
  else control.type=type;
  return control;
 }
 function button(parent,text,fn){
  const b=el('button',text,parent);b.type='button';b.onclick=fn;return b;
 }
 const dated=t=>new Date(t).toLocaleDateString();
 function drawLog(){
  content.replaceChildren();status('');resume.hidden=!saved;
  title.textContent=saved?'Your decision · '+(saved.end?'review outcome':'add a follow-up'):'Track my decision over time';
  if(blocked){el('p','Cannot read your decision record in this browser.',content);return}
  el('p','Optional. School names, costs, answers and dates stay in this browser until deleted. Avoid a shared device. This record is separate from Save & resume.',content);
  if(!saved){
   if(offers.some(o=>examples.includes(o))){el('p','Use your own offers to track a real decision. Remove any fictional offers first.',content);return}
   const pick=field(content,'Which school would you choose today?','select',offers.map(o=>o.school));
   const note=el('p','',content);
   const forecast=()=>project(offers[pick.selectedIndex],0).annual[0];
   pick.onchange=()=>note.textContent='First year after grants and scholarships: '+money(forecast())+'. Come back after deciding or receiving your bill.';
   pick.onchange();
   button(content,'Save first choice on this device',()=>save({school:pick.value,estimate:forecast(),start:Date.now()}));return;
  }
  el('h3',saved.school+' · '+money(saved.estimate)+' estimated for year one',content);
  el('p','First choice saved '+dated(saved.start)+'. Suggested check-in '+dated(saved.start+30*86400000)+'. Return here on the same device.',content);
  if(saved.end){
   el('p',dated(saved.end)+' · '+saved.stage+' · '+saved.final,content);
   if(saved.actual!==null){
    const d=saved.actual-saved.estimate;
    el('p','Reported first-year cost '+money(saved.actual)+(schoolKey(saved.school)===schoolKey(saved.final)?(d===0?' · matches estimate':' · '+money(Math.abs(d))+(d>0?' above':' below')+' estimate'):' · different school, so costs are not compared'),content);
   }
   const summary=el('textarea','',content);summary.readOnly=true;summary.value=outcomeText(saved);summary.rows=6;summary.setAttribute('aria-label','Follow-up without names or dollar amounts');
   button(content,'Copy without names or amounts',async()=>{try{await navigator.clipboard.writeText(summary.value);status('Copied. Share only if you choose.')}catch{summary.select();status('Copy the selected text manually.')}});
  }
  const form=el('form','',content);
  const stage=field(form,'Where are you now?','select',['Still deciding','Chose a college','Enrolled']);
  const final=field(form,'Current college choice','text');final.maxLength=120;final.required=true;final.pattern='.*\\S.*';final.value=saved.final||saved.school;
  const actual=field(form,'Actual full first-year cost after grants and scholarships, before loans ($, optional)','number');
  actual.min=0;actual.max=9999999;actual.step=1;actual.value=saved.actual??'';
  const role=field(form,'What role did ScholarShift play?','select',['Unsure','No effect','Confirmed my choice','Led me to ask about aid','Helped change my choice']);
  if(saved.end){stage.value=saved.stage;role.value=saved.role}
  el('button',saved.end?'Update latest follow-up':'Save follow-up',form).className='primary';
  form.onsubmit=e=>{e.preventDefault();save({...saved,end:Date.now(),final:final.value.trim(),stage:stage.value,role:role.value,actual:actual.value===''?null:Number(actual.value)})};
  button(content,'Delete decision record',()=>{if(confirm('Delete your first choice and follow-up from this device?'))save(null)});
 }
 let last='';
 function update(){
  const demo=offers.every(o=>examples.includes(o));
  sample.textContent=demo?'Explore sample offers':'View current comparison';
  intro.textContent=demo?'Add an offer to see four years of costs. No letter yet? Try three example colleges.':'Your comparison is ready. Add a college or check which scholarship terms matter most.';
  const fingerprint=JSON.stringify([offers,$('growth').value,demo]);
  if(fingerprint===last)return;
  last=fingerprint;drawLog();review.replaceChildren();
  const list=reviewTerms(offers,Number($('growth').value),project);
  if(!list.length){
   el('strong',offers.length===1?'Add a second offer to compare costs.':'No scholarship amounts to check.',review);
   return;
  }
  el('small','WHAT COULD CHANGE THE LOWEST COST?',review);
  const select=field(review,'Check a scholarship','select',list.map(r=>offers[r.i].school));
  const answer=el('div','',review);
  select.onchange=()=>{
   answer.replaceChildren();
   const row=list[select.selectedIndex],o=offers[row.i],other=row.alternatives.join(' / ');
   const n=row.threshold;
   el('h3',!n?'Even four years of funding would leave '+other+' cheaper.':n===1?o.school+' matches or beats '+other+' with one funded year.':o.school+' needs at least '+n+' funded years to match or beat '+other+'.',answer);
   el('p','Only this award changes. Other offers keep their entered terms, even if you are testing a loss elsewhere. '+other+' costs '+money(row.other)+' over four years.',answer);
   const grid=el('div','',answer);grid.className='termGrid';
   row.costs.forEach((cost,j)=>{
    const cell=el('div','',grid);el('span',(j+1)+' yr'+(j?'s':'')+' funded',cell);
    el('strong',money(cost),cell);el('span',cost===row.other?'Tied':money(Math.abs(cost-row.other))+(cost>row.other?' more':' less'),cell);
    if(j+1===n)cell.className='threshold';
   });
   const ask='Can you confirm in writing '+(n?'whether my '+money(o.scholarship)+' annual scholarship can cover at least '+n+' year'+(n===1?'':'s'):'whether there is any additional grant aid beyond my '+money(o.scholarship)+' annual scholarship')+' at '+o.school+'? What GPA, credit load and renewal deadlines apply?';
   const prompt=el('p',ask,answer);
   const copied=el('span','',answer);copied.setAttribute('role','status');
   button(answer,'Copy question for financial aid',async()=>{try{await navigator.clipboard.writeText(ask);copied.textContent='Copied. '}catch{const r=document.createRange();r.selectNodeContents(prompt);getSelection().removeAllRanges();getSelection().addRange(r);copied.textContent='Copy the highlighted question. '}});
   button(answer,'Update offer after confirming',()=>edit(row.i));
  };select.onchange();
 }
 new MutationObserver(update).observe($('offers'),{childList:true});
 update();
})();
