'use strict';

function project(offer, growth = 0, loseAward = false) {
  const { tuition, living, grant, scholarship, years } = offer;
  const duration = loseAward ? 1 : years;
  const annual = Array.from({ length: 4 }, (_, i) => {
    const costs = tuition * (1 + growth / 100) ** i + living
      + (offer.monthlyFee || 0) * (offer.feeMonths || 0);
    const giftAid = grant + (i===0 ? offer.firstGrant || 0 : 0) + (i < duration ? scholarship : 0);
    return Math.max(0, Math.round(costs - giftAid));
  });
  return { annual, total: annual.reduce((sum, cost) => sum + cost, 0) };
}

if (typeof module !== 'undefined') module.exports = project;

// Vary one award while all other offers keep their entered durations.
function renewalPoint(list,index,growth=0){
  const award=list[index];
  if(!award || !award.scholarship || award.years<2 || list.length<2)return null;
  const others=list.filter((_,i)=>i!==index);
  const totals=others.map(o=>project(o,growth).total);
  const benchmark=Math.min(...totals);
  const rivals=others.filter((_,i)=>totals[i]===benchmark).map(o=>o.school);
  const rows=Array.from({length:award.years},(_,i)=>{
    const years=i+1;
    const total=project({...award,years},growth).total;
    return {years,total,gap:total-benchmark};
  });
  const first=rows.find(r=>r.gap<=0);
  return {rows,benchmark,rivals,first};
}
if(typeof module!=='undefined') module.exports.renewalPoint=renewalPoint;
