'use strict';
// Compare shortfalls year by year. A surplus never creates a negative loan.
function planYears(offer,growth,funded,cash,replacement,calc){
  const base=calc(offer,growth).annual;
  const after=calc({...offer,years:Math.min(funded,offer.years)},growth).annual;
  return after.map((cost,i)=>{
    const lost=Math.max(0,cost-base[i]);
    const recovered=Math.min(lost,replacement);
    return {cost:cost-recovered,lost,recovered,gap:Math.max(0,cost-recovered-cash)};
  });
}
function decisionRows(list,growth,cash,pays,weight,calc){
  const rows=list.map((o,i)=>{
    const gap=years=>planYears(o,growth,years,cash,0,calc).reduce((s,r)=>s+r.gap,0);
    const normal=gap(o.years),stress=gap(1);
    return {i,normal,stress,months:12*(normal+(stress-normal)*weight)/pays[i]};
  });
  return rows.sort((a,b)=>a.months-b.months);
}
if(typeof module!=='undefined')var {collegeMetrics}=require('./catalog');
function scorecardRecords(data){
  return (data.results||[]).filter(r=>Number.isInteger(r.id)&&r['school.name']).map(r=>({
    name:r['school.name'],state:r['school.state'],city:r['school.city'],id:r.id,metrics:collegeMetrics(r),retrieved:r.retrieved,
    fees:['in_state','out_of_state'].map(key=>{
      const n=r['latest.cost.tuition.'+key];
      return Number.isInteger(n)&&n>=0&&n<=999999?n:null;
    })
  }));
}
if(typeof module!=='undefined') module.exports={planYears,decisionRows,scorecardRecords};
if(typeof document!=='undefined') (()=>{
  const words={
    en:['Parent Mode','Year 1','Still to cover over four years','Family budget per year ($)','If the award ends after year one','Based on the terms entered'],
    es:['Modo para padres','Primer año','Por cubrir en cuatro años','Presupuesto familiar anual ($)','Si la beca termina tras el primer año','Según las condiciones indicadas'],
    te:['తల్లిదండ్రుల కోసం','మొదటి సంవత్సరం','నాలుగేళ్లలో ఇంకా చెల్లించాల్సిన మొత్తం','ఏడాదికి కుటుంబ బడ్జెట్ ($)','మొదటి సంవత్సరం తర్వాత స్కాలర్‌షిప్ ఆగిపోతే','నమోదు చేసిన షరతుల ప్రకారం'],
    ar:['وضع الوالدين','السنة الأولى','المبلغ المتبقي لأربع سنوات','ميزانية الأسرة السنوية ($)','إذا انتهت المنحة بعد السنة الأولى','حسب الشروط المُدخلة'],
    hi:['अभिभावक मोड','पहला वर्ष','चार साल में शेष खर्च','परिवार का वार्षिक बजट ($)','यदि छात्रवृत्ति पहले वर्ष के बाद समाप्त हो जाए','दर्ज शर्तों के अनुसार'],
    'zh-Hans':['家长模式','第一年','四年资金缺口','家庭年度预算（美元）','如果奖学金在第一年后终止','按输入的条件'],
    vi:['Dành cho phụ huynh','Năm đầu','Số tiền còn thiếu trong bốn năm','Ngân sách gia đình mỗi năm ($)','Nếu học bổng kết thúc sau năm đầu','Theo điều kiện đã nhập'],
    fr:['Mode parents','Première année','Reste à financer sur quatre ans','Budget familial annuel ($)','Si la bourse s’arrête après un an','Selon les conditions saisies'],
    pt:['Modo para pais','Primeiro ano','Falta cobrir em quatro anos','Orçamento familiar anual ($)','Se a bolsa terminar após o primeiro ano','Conforme as condições informadas'],
    ko:['학부모 모드','첫해','4년간 부족한 금액','연간 가족 예산 ($)','첫해 이후 장학금이 중단될 경우','입력한 조건 기준']
  };
  const modal=$('planView'),body=$('planBody'),heading=$('planHeading'),locale=$('planLocale'),close=$('planClose');
  const node=(p,tag,text,cls)=>{
    const el=document.createElement(tag);
    if(text!==undefined)el.textContent=text;
    if(cls)el.className=cls;
    p.append(el);return el;
  };
  const field=(p,label,value,min=0,max=999999)=>{
    const input=node(node(p,'label',label),'input');
    Object.assign(input,{type:'number',min,max,required:true,value,step:1});
    return input;
  };
  function choose(p,label,options){
    const s=node(node(p,'label',label),'select');
    options.forEach((name,i)=>s.add(new Option(name,i)));
    return s;
  }
  const card=p=>node(p,'article',undefined,'planCard');
  const grid=p=>node(p,'div',undefined,'planGrid');
  function pair(p,label,value){
    const line=node(p,'div',undefined,'planPair');node(line,'span',label);node(line,'bdi',value);
  }
  const note=(p,msg)=>node(p,'p',msg,'planNote');
  function reactive(output,inputs,draw,error){
    const refresh=()=>{
      output.replaceChildren();
      if(inputs.some(i=>!i.validity.valid)){note(output,error||'Check your entries. Use whole dollars and a positive salary.');return;}
      draw();
    };
    for(const i of inputs)i.oninput=refresh;
    refresh();
  }
  const growth=()=>+$('growth').value;
  const cashDefault=()=>$('cash').validity.valid?+$('cash').value:0;
  const sample=()=>offers.some(o=>examples.includes(o));
  const salaries=new WeakMap();
  let budget,career,stance=1;
  function start(mode){
    const parent=mode==='parent',key=parent?locale.value:'en',t=familyWords[key],w=words[key];
    modal.lang=key;modal.dir=key==='ar'?'rtl':'ltr';locale.hidden=!parent;
    close.textContent=t[20];
    heading.textContent=parent?w[0]:mode==='dna'?'College Decision DNA':'Scholarship Survival Timeline';
    body.replaceChildren();
    note(body,(sample()?t[3]:t[4])+' · '+t[5]+' '+growth()+'% · '+(parent?w[5]:'Uses original award lengths. Explore changes here without editing offers.'));
    const controls=grid(body);
    const cash=field(controls,w[3],budget??cashDefault());
    cash.addEventListener('input',()=>{if(cash.validity.valid) budget=+cash.value;});
    if(parent){
      const out=node(body,'div');out.setAttribute('aria-live','polite');
      reactive(out,[cash],()=>{
        note(out,t[35]);
        const list=grid(out);
        for(const o of offers){
          const p=card(list),full=project(o,growth());
          node(p,'h3',o.school);
          pair(p,w[1],money(full.annual[0]));pair(p,t[6],money(full.total));
          const gap=years=>planYears(o,growth(),years,+cash.value,0,project).reduce((n,r)=>n+r.gap,0);
          pair(p,w[2],money(gap(o.years)));
          if(gap(1)>gap(o.years))pair(p,w[2]+' · '+w[4],money(gap(1)));
        }
        const ask=node(out,'div',undefined,'planFocus');node(ask,'strong',t[15]);node(ask,'p',t[16]);
        if(key!=='en'){const en=node(ask,'p',familyWords.en[16]);en.lang='en';en.dir='ltr';}
        const copy=node(out,'button',t[18],'primary');
        copy.onclick=async()=>{
          const summary=heading.textContent+'\n'+body.querySelector('p').innerText+'\n'+w[3]+' '+money(+cash.value)+'\n'+Array.from(out.children).slice(0,3).map(e=>e.innerText).join('\n');
          try{await navigator.clipboard.writeText(summary);copy.textContent=t[19];}
          catch{const a=node(out,'textarea');a.readOnly=true;a.value=summary;a.setAttribute('aria-label',t[33]);a.select();copy.hidden=true;}
        };
      },t[29]);return;
    }
    if(mode==='dna'){
      const risk=choose(controls,'How should we weigh renewal risk?',['Use entered terms','Balance both outcomes','Plan for early loss']);
      risk.selectedIndex=stance;
      const goal=choose(controls,'Career goal',[...jobs.map(j=>j[0]),'Other career']);
      goal.selectedIndex=career??occupation;
      const tip=note(body,'');
      const payGrid=grid(body);
      const pays=offers.map(o=>field(payGrid,o.school+' · starting pay ($/yr)',salaries.get(o)?.[goal.value]??($('graduate').validity.valid?$('graduate').value:75000),1,9999999));
      pays.forEach((p,i)=>p.addEventListener('input',()=>{
        if(p.validity.valid)salaries.set(offers[i],{...salaries.get(offers[i]),[goal.value]:+p.value});
      }));
      goal.onchange=()=>{career=goal.selectedIndex;start('dna');body.querySelectorAll('select')[1].focus();};
      const job=jobs[goal.selectedIndex];
      tip.textContent=(job?'National median for this career: '+money(job[1])+' (all experience levels). ':'')+'Enter your own starting pay estimates. Defaults come from Careers. Use equal pay unless you have evidence it varies by school.';
      if(job){const a=node(tip,'a',' BLS source ↗');a.href=job[2];a.target='_blank';a.rel='noopener';}
      const out=node(body,'div');out.setAttribute('aria-live','polite');
      reactive(out,[cash,risk,...pays],()=>{
        stance=risk.selectedIndex;
        const rows=decisionRows(offers,growth(),+cash.value,pays.map(p=>+p.value),stance/2,project);
        const best=rows.filter(r=>r.months.toFixed(1)===rows[0].months.toFixed(1));
        const banner=node(out,'div',undefined,'planFocus');
        node(banner,'small',rows.length===1?'ONE OFFER · ADD ANOTHER TO COMPARE':best.length>1?'TIED ON AFFORDABILITY':'LOWEST FUNDING GAP RELATIVE TO PAY');
        node(banner,'h2',best.map(r=>offers[r.i].school).join(' / '));
        node(banner,'span',rows[0].months.toFixed(1)+' months of gross starting pay · '+goal.selectedOptions[0].text);
        const list=grid(out);
        for(const r of rows){
          const p=card(list);node(p,'h3',offers[r.i].school);
          pair(p,'Gap as entered',money(r.normal));pair(p,'Gap if award ends after year 1',money(r.stress));
          pair(p,'Weighted gap ÷ monthly pay',r.months.toFixed(1)+' mo');
        }
        note(out,'Each year we subtract your available budget from net cost, counting only shortfalls. Early loss gets '+stance*50+'% weight and entered terms get '+(100-stance*50)+'%. These are preferences, not probabilities. Months measure scale, not repayment time. Consider program quality and fit separately.');
      });return;
    }
    const school=choose(controls,'College',offers.map(o=>o.school));
    const term=choose(controls,'Last year with this scholarship',[]);
    const extra=field(controls,'Replacement aid per affected year ($)',0);
    const out=node(body,'div');out.setAttribute('aria-live','polite');
    function configure(){
      const o=offers[school.selectedIndex];
      term.replaceChildren();
      const years=o.scholarship?o.years:0;
      if(!years)term.add(new Option('No award','0'));
      for(let i=1;i<=years;i++)term.add(new Option('Year '+i+(i===years?' · as entered':''),i));
      term.disabled=years<2;extra.value=0;
    }
    configure();
    school.addEventListener('input',configure);
    reactive(out,[school,cash,term,extra],()=>{
      const o=offers[school.selectedIndex],years=+term.value;
      const rows=planYears(o,growth(),years,+cash.value,+extra.value,project);
      const sum=k=>rows.reduce((s,r)=>s+r[k],0);
      const focus=node(out,'div',undefined,'planFocus');
      node(focus,'small','FOUR-YEAR COST AFTER REPLACEMENT AID');
      node(focus,'h2',money(sum('cost'))+' · '+money(sum('gap'))+' unfunded');
      node(focus,'span',money(sum('lost'))+' extra from early loss · '+money(sum('recovered'))+' offset');
      const list=node(out,'div',undefined,'planYears');
      const peak=Math.max(1,...rows.map(r=>r.cost));
      rows.forEach((r,i)=>{
        const p=card(list);
        node(p,'strong','Year '+(i+1));
        node(p,'div',i<years?'Award active':i<o.years&&o.scholarship?'Early loss':o.scholarship?'Term ended':'No award','planBadge');
        const meter=node(p,'div',undefined,'planMeter');
        node(meter,'div').style.width=(100*r.cost/peak)+'%';
        node(p,'h3',money(r.cost));node(p,'span',money(r.gap)+' gap');
        if(r.lost)note(p,'+'+money(r.lost)+' cost · '+money(r.recovered)+' offset');
      });
      const first=rows.findIndex(r=>r.gap>0);
      note(out,first<0?'Your annual budget covers each projected year.':'Before year '+(first+1)+', ask about additional grants or plan to save '+money(Math.ceil(rows[first].gap/12))+' a month over 12 months to cover that year’s gap.');
      note(out,years?'Confirm renewal rules before year '+(years+1)+' with the aid office. Replacement aid only offsets additional costs from early loss.':'No scholarship entered. Add one in Compare to test early loss.');
      if(years===4)out.lastChild.textContent='This award covers all four years. Choose an earlier end year to test a loss.';
    });
  }
  locale.replaceChildren(...Array.from($('familyLang').options,o=>o.cloneNode(true)));
  locale.onchange=()=>start('parent');
  close.onclick=()=>modal.close();
  function translateButtons(){
    document.querySelectorAll('[data-plan="parent"]').forEach(b=>b.textContent=words[$('homeLanguage').value][0]+' ↗');
  }
  translateButtons();
  for(const id of ['homeLanguage','familyLang'])$(id).addEventListener('change',translateButtons);
  document.querySelectorAll('[data-plan]').forEach(b=>b.onclick=()=>{
    locale.value=$('homeLanguage').value;
    start(b.dataset.plan);modal.showModal();modal.scrollTop=0;
  });

  // Keep address, budget, and personal award data out of Scorecard requests.
  const search=$('scoreQuery'),box=$('scoreResults'),find=$('scoreFind');
  let controller;
  // Keep only public matches in this tab. Never persist a search term or an offer.
  const cache=new Map();
  const recentKey='scholarshift:scorecard:1';
  function recent(){
    try{
      const data=JSON.parse(sessionStorage.getItem(recentKey));
      if(data && Date.now()-data.at<86400000 && Array.isArray(data.results))return data;
    }catch{}
    return null;
  }
  function cancel(){
    controller?.abort();controller=null;box.replaceChildren();find.disabled=false;
  }
  dialog.addEventListener('close',()=>{cancel();search.value='';$('scoreBox').open=false;});
  function showSchools(rows){
      for(const row of rows){
        const p=card(box);
        node(p,'strong',row.name);
        note(p,[row.city,row.state].filter(Boolean).join(', ')+' · '+row.id);
        note(p,row.retrieved?'Index · retrieved '+row.retrieved:'College Scorecard · latest reported figures');
        ['Completion rate','Median federal debt of graduates','Median earnings 10 years after entry'].forEach((label,i)=>pair(p,label,row.metrics[i]));
        row.fees.forEach((amount,i)=>{
          const title=i?'Out-of-state':'In-state';
          if(amount===null){note(p,title+' unavailable');return;}
          const use=node(p,'button',title+' · '+money(amount));use.type='button';
          use.onclick=()=>{
            const f=form.elements;
            if(f.school.value&&f.school.value!==row.name.slice(0,40)&&!confirm('Replace the college name and tuition? Other amounts will stay unchanged. Check that they belong to this school.'))return;
            f.school.value=row.name.slice(0,40);f.school.setCustomValidity('');f.tuition.value=amount;
            cancel();note(box,'Applied '+title.toLowerCase()+' tuition for '+row.name+'. Verify the name, living costs and aid before saving.');
            f.tuition.focus();
          };
        });
      }
  }
  function suggest(){
    if(!window.localColleges||search.value.trim().length<2)return;
    const rows=scorecardRecords({results:window.localColleges(search.value.trim())});
    if(rows.length)showSchools(rows);
    else note(box,'No local matches. Try the online search or another spelling.');
  }
  search.oninput=()=>{cancel();suggest();};
  search.addEventListener('catalogready',()=>{if(!controller&&!box.childElementCount)suggest();});
  search.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();find.click();}};
  find.onclick=async()=>{
    cancel();
    const q=search.value.trim();
    if(q.length<3){box.textContent='Enter at least three letters of the college name.';return;}
    const key=q.toLowerCase(),req=controller=new AbortController();
    const timeout=setTimeout(()=>req.abort(),12000);
    box.textContent='Looking up colleges…';find.disabled=true;
    try{
      let rows,warning='';
      if(cache.has(key)){rows=cache.get(key);warning='Showing results from your earlier search in this tab. Verify the latest amount with the college.';}
      else try{
        const params=new URLSearchParams({api_key:'DEMO_KEY','school.name':q,per_page:20,
          fields:scoreFields.join(',')});
        const res=await fetch('https://api.data.gov/ed/collegescorecard/v1/schools.json?'+params,{signal:req.signal,referrerPolicy:'no-referrer'});
        if(!res.ok)throw Error(String(res.status));
        const data=await res.json();
        if(controller!==req)return;
        if(!Array.isArray(data.results))throw Error('Invalid response');
        rows=scorecardRecords(data);
        if(rows.length){
          cache.set(key,rows);
          const combined=[...data.results,...(recent()?.results||[])];
          const results=combined.filter((r,i)=>combined.findIndex(x=>x.id===r.id)===i).slice(0,60);
          try{sessionStorage.setItem(recentKey,JSON.stringify({at:Date.now(),results}));}catch{}
        }
      }catch(error){
        const previous=recent();
        rows=scorecardRecords(previous||{}).filter(row=>row.name.toLowerCase().includes(key));
        if(!rows.length){rows=scorecardRecords({results:window.localColleges(q)});if(!rows.length)throw error;warning='Live search unavailable. Showing the local index. Verify the amounts.';}
        else 
        warning='Live search unavailable. Showing only recent matches saved in this tab. Verify tuition before using it.';
      }
      if(controller!==req)return;
      box.replaceChildren();
      if(warning)note(box,warning);
      if(!rows.length){note(box,'No online match. Try a shorter name or enter tuition manually.');suggest();}
      showSchools(rows);
    }catch(e){
      if(controller===req)box.textContent=(e.message==='429'?'Search limit reached.':'Scorecard is unavailable right now.')+' Use the official site below or enter tuition manually.';
    }finally{
      clearTimeout(timeout);if(controller===req)find.disabled=false;
    }
  };
  document.querySelectorAll('[data-lookup]').forEach(b=>b.onclick=()=>{
    if(offers.length<4){$('add').click();$('scoreBox').open=true;search.focus();}
    else{location.hash='compare';$('offers').scrollIntoView();alert('Four offers are already open. Edit a college to look up tuition or remove one to make room.');}
  });
})();
