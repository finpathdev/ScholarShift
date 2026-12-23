'use strict';

function demoFigures(sample,years,funds,rent,math={project,repayment,monthlyBudget}) {
  const outcomes = sample.slice(0,2).map((offer,index)=>{
    const total = math.project(index===0 ? {...offer,years} : offer);
    const loan = math.repayment(total.annual,funds,6,10);
    const budget = math.monthlyBudget(75000,22,[rent,450,350,600],loan.monthly);
    return [total.total,loan.monthly,budget.left];
  });
  return outcomes;
}
if(typeof module!=='undefined') {
  const math = {project:require('./model'),repayment:require('./finance').repayment,monthlyBudget:require('./labs').monthlyBudget};
  module.exports = (sample,years,funds,rent)=>demoFigures(sample,years,funds,rent,math);
}
else {
  const steps=[
    ['Which offer costs less?', 'Maya is comparing two fictional colleges. Oakridge offers $12,000 a year. Move the slider to see how losing that scholarship changes her four-year cost.', 'See loan payments →'],
    ['What would I owe each month?', 'Maya borrows what she can’t cover at 6% for 10 years. Move the slider to change how much she can pay each year.', 'See monthly budget →'],
    ['What’s left after bills?', 'Assume a $75,000 salary, 22% payroll deductions and $1,400 in other monthly bills. Adjust rent to test your budget.', 'Finish demo']
  ];
  let step=0;
  function updateDemo(){
    const years=+$('tourYears').value, funds=+$('tourFunds').value, rent=+$('tourHousing').value;
    const [oak,cedar]=demoFigures(examples,years,funds,rent).map(data=>Math.round(data[step]));
    $('coverage').textContent=years+(years===1?' year':' years');
    $('tourLoss').textContent=years===1?'Restore all four years':'Lose award after year one';
    $('funds').textContent=money(funds);
    $('housing').textContent=money(rent);
    const scale=Math.max(1,Math.abs(oak),Math.abs(cedar));
    for(const [key,n] of [['oak',oak],['cedar',cedar]]){
      $(key+'Value').textContent=money(Math.abs(n))+(n<0?' short':'');
      $(key+'Bar').style.width=100*Math.abs(n)/scale+'%';
      $(key+'Bar').classList.toggle('negative',n<0);
    }
    const winner=(step===2?oak>cedar:oak<cedar)?'Oakridge':'Cedar State';
    $('tourFinding').textContent=oak===cedar?(step===0?'At '+years+' funded years, both cost '+money(oak)+'. One fewer year puts Cedar State ahead.':'The two offers tie in this scenario.'):
      winner+(step===2?' leaves ':' costs ')+money(Math.abs(oak-cedar))+[' less over four years.',' less per month.',' more each month.'][step];
  }
  function displayStep(){
    $('tourStep').textContent='GUIDED DEMO · '+(step+1)+' OF 3';
    $('tourProgress').value=step+1;
    const [title,intro,next]=steps[step];
    $('tourTitle').textContent=title;
    $('tourIntro').textContent=intro;
    $('tourNext').textContent=next;
    $('tourBack').disabled=step===0;
    ['tourAward','tourCash','tourRent'].forEach((id,i)=>$(id).hidden=i!==step);
    updateDemo();
    $('tourTitle').focus({preventScroll:true});
    $('tour').scrollTop=0;
  }
  $('launchTour').onclick=()=>{
    step=0;
    $('tourYears').value=4;
    $('tourFunds').value=12000;
    $('tourHousing').value=1600;
    $('tour').showModal();
    displayStep();
  };
  $('tourClose').onclick=()=>$('tour').close();
  $('tourTie').onclick=()=>{
    const match=renewalPoint(examples.slice(0,2),0).first;
    if(match){ $('tourYears').value=match.years; updateDemo(); }
  };
  $('tourLoss').onclick=()=>{ $('tourYears').value=$('tourYears').value==='1'?4:1; updateDemo(); };
  $('tourNext').onclick=()=>{ if(step===2) $('tour').close(); else {step++;displayStep();} };
  $('tourBack').onclick=()=>{step--;displayStep();};
  for(const slider of ['tourYears','tourFunds','tourHousing']) $(slider).oninput=updateDemo;
  $('semesterSample').onclick=()=>{
    if ($('paste').value.trim() && !confirm('Replace the current text with a fictional semester table?')) return;
    $('paste').value=['Item | Fall | Spring | Annual total','Tuition | $11,000 | $11,000 | $22,000','Housing | $5,000 | $5,000 | $10,000','Grant | $2,500 | $2,500 | $5,000','Merit scholarship | $6,000 | $6,000 | $12,000','Direct loan | $2,750 | $2,750 | $5,500'].join('\n');
    updateClues();
  };
}
