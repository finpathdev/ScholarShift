'use strict';

function forecast(current, earned, upcoming, target, next) {
  const total = earned + upcoming;
  const score = (current * earned + next * upcoming) / total;
  const raw = (target * total - current * earned) / upcoming;
  const needed = Math.max(0,Math.ceil(raw * 100 - 1e-8) / 100);
  return {score, needed, meets: score + 1e-10 >= target};
}

function monthlyBudget(salary, cut, bills, payment) {
  const pay = salary * (100 - cut) / 1200;
  const expenses = bills.reduce((sum,value)=>sum+value,0);
  return {pay, expenses, left: pay - expenses - payment};
}
if(typeof module!=='undefined') module.exports = {forecast,monthlyBudget};

function setupAwards(){
  const select = $('awardSchool');
  select.replaceChildren();
  offers.forEach((offer,i)=>{
    if(offer.scholarship>0 && offer.years>1) select.add(new Option(offer.school,String(i)));
  });
  if(!select.length) select.add(new Option('No renewable award','-1'));
  select.disabled = select.value==='-1';
  showGrades();
}
function showGrades(){
  const index = +$('awardSchool').value;
  const lost = $('risk').value === String(index);
  $('nextValue').textContent = (+$('prediction').value).toFixed(2);
  const result = $('gradeResult');
  const valid = $('grades').checkValidity();
  $('applyRisk').hidden = index<0;
  $('applyRisk').disabled = !valid;
  $('applyRisk').textContent = lost ? 'Restore this award' : 'Test loss after year one';
  if(!valid){
    result.textContent='Check your GPA and credit inputs. Use at least one graded credit next term.';
    return;
  }
  const g = forecast(+$('currentGpa').value,+$('earned').value,+$('upcoming').value,+$('threshold').value,+$('prediction').value);
  const atRisk = index<0 ? 0 : project(offers[index],+$('growth').value,true).total - project(offers[index],+$('growth').value).total;
  const required = g.needed>4 ? 'Above 4.00' : g.needed.toFixed(2);
  result.innerHTML='<span>Next-term GPA needed</span><strong>'+required+'</strong>'+
    '<p>Projected cumulative GPA ≈ '+g.score.toFixed(3)+' · '+(g.meets?'Meets target':'Below target')+'</p>'+
    '<div class="gauge"><i style="width:'+g.score*25+'%"></i><b style="left:'+Number($('threshold').value)*25+'%"></b></div>'+
    '<p>'+(g.needed>4?'One term cannot reach this target. Ask about review options. ':'')+
    (index<0?'Add a multi-year award in Compare to test its cost.':money(atRisk)+' in extra costs if this award ends after year one.')+'</p>';
}
function budgetValues(){
  if(!plans || !$('expenses').checkValidity()) return null;
  const payment = ($('accelerate').checked ? plans.fast : plans.normal).payment;
  const bills = ['rent','food','travel','other'].map(id=>+$(id).value);
  return {...monthlyBudget(+$('salary').value,+$('cut').value,bills,payment),payment};
}
function drawBudget(){
  drawFuture();
  $('cutLabel').textContent = $('cut').value+'%';
  const output = $('budgetResult');
  const values = budgetValues();
  if(!values){
    output.textContent='Check your salary, loan and budget inputs. Use whole dollars for monthly expenses.';
    return;
  }
  const {pay,expenses,payment,left}=values;
  const total = Math.max(pay,expenses+payment,1);
  const name = document.createElement('span');
  name.textContent=offers[+$('simSchool').value].school+' · '+rounded(pay)+' take-home pay';
  output.replaceChildren(name);
  const amount=document.createElement('strong');
  amount.textContent=rounded(Math.abs(left))+(left<0?' short':' left');
  output.append(amount);
  const bar=document.createElement('div');
  bar.className='budgetBar';
  output.append(bar);
  const items=[['Living expenses',expenses,'#b7aeff'],['Loan payment',payment,'#ffb381'],['Remaining',Math.max(0,left),'#aaf1bd']];
  for(const [label,value,color] of items){
    const segment=document.createElement('i');
    segment.style.width=(100*value/total)+'%';
    segment.style.background=color;
    bar.append(segment);
    const line=document.createElement('p');
    line.className='row';
    line.style.borderLeft='4px solid '+color;
    line.textContent=label;
    const number=document.createElement('b');
    number.textContent=rounded(value);
    line.append(number);
    output.append(line);
  }
}
function setupLabs(){
  $('skipBudget').onclick=()=>$('lifestyle').scrollIntoView({block:'start'});
  $('grades').onsubmit=$('expenses').onsubmit=e=>e.preventDefault();
  $('grades').oninput=showGrades;
  $('expenses').oninput=drawBudget;
  $('expenses').onreset=()=>queueMicrotask(drawBudget);
  $('applyRisk').onclick=()=>{
    const index=$('awardSchool').value;
    $('risk').value=$('risk').value===index?'-1':index;
    $('choice').value=$('simSchool').value=index;
    render();
    showRisks();
    showGrades();
    $('aidScenario').scrollIntoView({block:'center'});
  };
}
