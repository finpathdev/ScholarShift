'use strict';
const scoreFields=['id','school.name','school.city','school.state','latest.cost.tuition.in_state','latest.cost.tuition.out_of_state','latest.completion.rate_suppressed.overall','latest.aid.median_debt.completers.overall','latest.earnings.10_yrs_after_entry.median'];
function collegeMatch(data,query){
  const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const q=clean(query);
  if(q.length<2||!data)return [];
  const words=q.split(' ');
  return data.rows.map(r=>{
    const name=clean(r[1]),all=name+' '+clean(r[2]+' '+r[3]);
    if(!words.every(w=>all.includes(w)))return null;
    const row=Object.fromEntries(scoreFields.map((field,i)=>[field,r[i]]));
    row.retrieved=r[9];
    return {row,score:name===q?0:name.startsWith(q)?1:name.includes(q)?2:3};
  }).filter(Boolean).sort((a,b)=>a.score-b.score).slice(0,15).map(r=>r.row);
}
function collegeMetrics(row){
  const pct=row[scoreFields[6]],cash=n=>Number.isFinite(n)&&n>=0?'$'+Math.round(n).toLocaleString('en-US'):'Unavailable';
  return [Number.isFinite(pct)&&pct>=0&&pct<=1?(pct*100).toFixed(1)+'%':'Unavailable',cash(row[scoreFields[7]]),cash(row[scoreFields[8]])];
}
if(typeof module!=='undefined')module.exports={collegeMatch,collegeMetrics,scoreFields};
else {
  const status=$('catalogInfo'),link=$('catalogDownload');
  let snapshot=null,localURL=null;
  const endpoint='https://raw.githubusercontent.com/finpathdev/ScholarShift/main/colleges.json';
  function use(data){
    if(!Array.isArray(data?.rows)||!data.rows.length||!data.rows.every(r=>Array.isArray(r)&&typeof r[1]==='string'&&Number.isInteger(r[0])))return false;
    if(snapshot&&(data.release<snapshot.release||(data.release===snapshot.release&&data.rows.length<snapshot.rows.length)))return false;
    snapshot=data;
    status.textContent=data.rows.length.toLocaleString('en-US')+' of '+Number(data.total).toLocaleString('en-US')+' schools in this index · updated '+data.release+'. Type to search locally. Search online for other schools.';
    if(localURL)URL.revokeObjectURL(localURL);
    link.href=localURL=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
    link.hidden=false;
    $('scoreQuery').dispatchEvent(new Event('catalogready'));
    return true;
  }
  window.localColleges=q=>collegeMatch(snapshot,q);
  async function loadIndex(){
    try{use(await (await fetch('./colleges.json')).json());}catch{}
    let cache;
    try{
      cache=await caches.open('ss-public-colleges-v1');
      const saved=await cache.match(endpoint);
      if(saved)use(await saved.json());
    }catch{}
    if(!snapshot)status.textContent='Index unavailable. Search online or enter tuition manually.';
    if(!navigator.onLine)return;
    try{
      const r=await fetch(endpoint,{cache:'no-cache',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(9000)});
      if(r.ok&&use(await r.clone().json())&&cache)await cache.put(endpoint,r);
    }catch{}
  }
  loadIndex();
}
