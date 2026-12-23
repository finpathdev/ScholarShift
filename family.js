'use strict';

// Enumerate endpoints, without assigning odds to any renewal outcome.
function familyCases(list,growth,choices,calc){
  const rows=list.map((o,i)=>{
    const full=calc(o,growth).total, lost=calc(o,growth,true).total;
    const variable=o.years>1 && o.scholarship>0 && lost>full;
    return {school:o.school,full,lost,variable,mode:variable?choices[i]||'ask':'keep',gap:0};
  });
  let cases=[[]];
  for(const row of rows){
    const costs=row.mode==='ask'?[row.full,row.lost]:[row.mode==='lose'?row.lost:row.full];
    cases=cases.flatMap(c=>costs.map(cost=>c.concat(cost)));
    row.low=costs[0];row.high=costs.at(-1);
  }
  for(const costs of cases){
    const best=Math.min(...costs);
    rows.forEach((r,i)=>{r.gap=Math.max(r.gap,costs[i]-best);});
  }
  const min=Math.min(...rows.map(r=>r.gap));
  const ask=rows.filter(r=>r.mode==='ask').sort((a,b)=>(b.high-b.low)-(a.high-a.low))[0];
  return {rows,count:cases.length,min,winners:rows.filter(r=>r.gap===min),ask};
}
const familyWords={
 en:[
 'Family comparison','Which choice holds up if aid changes?',
 'We check every combination of scholarships lasting as entered or ending after year one. These are possible outcomes, not predictions.',
 'Includes sample offers','Your offers','Annual tuition growth','Four-year cost','Renewal','Unsure','Lasts as entered','Ends after year one',
 'Smallest worst-case gap','In each scenario we compare each school with the cheapest one. The gap below is the most extra you could pay in any of these scenarios.',
 'Scenarios checked','Largest possible gap','Ask first','Could you confirm how many years my scholarship lasts and what GPA and course load I need to keep it?',
 'Four-year cost at stake','Copy family summary','Copied','Close','Reset choices','One offer only. Add another in Compare to see the gap.',
 'Try two new offers','Use current comparison','College','Annual cost after grants, before scholarship','Annual scholarship','Years offered (1–4)','Enter whole dollars from 0 to 999,999 and a duration of 1 to 4 years.',
 'This quick example uses flat costs. Edits stay here and do not replace your offers.','Check the terms in your award letter. These settings affect only this view.','No uncertain renewals left.','Copy the text below','Your choices here replace the scholarship loss setting in Compare.','Cost after grants and scholarships, before loans.'],
 es:[
 'Comparación familiar','¿Qué opción resiste mejor los cambios en la ayuda?',
 'Probamos todas las combinaciones en las que cada beca dura el plazo indicado o termina después del primer año. Son posibilidades, no predicciones.',
 'Incluye ejemplos','Tus ofertas','Aumento anual de la matrícula','Costo de cuatro años','Renovación','Por confirmar','Dura el plazo indicado','Termina tras el primer año',
 'Menor diferencia en el peor caso','En cada escenario comparamos cada universidad con la más barata. La diferencia indica lo máximo que podrías pagar de más en esos escenarios.',
 'Escenarios evaluados','Diferencia máxima','Pregunta primero','¿Cuántos años dura mi beca y qué promedio y carga académica necesito para conservarla?',
 'Costo en juego en cuatro años','Copiar resumen familiar','Copiado','Cerrar','Restablecer opciones','Solo hay una oferta. Agrega otra en Compare para ver la diferencia.',
 'Probar dos ofertas nuevas','Usar la comparación actual','Universidad','Costo anual después de subvenciones y antes de la beca','Beca anual','Años de beca (1–4)','Ingresa dólares enteros de 0 a 999,999 y un plazo de 1 a 4 años.',
 'Este ejemplo usa costos fijos. Los cambios no reemplazan tus ofertas.','Revisa las condiciones de tu carta. Estos ajustes solo afectan esta vista.','No quedan renovaciones por confirmar.','Copia el texto de abajo','Estas opciones sustituyen el ajuste de pérdida de beca de Compare.','Costo después de subvenciones y becas, antes de préstamos.'],
 te:[
 'కుటుంబంతో పోల్చండి','స్కాలర్‌షిప్ మారితే ఏ కాలేజీకి తక్కువ అదనపు ఖర్చు అవుతుంది?',
 'ప్రతి స్కాలర్‌షిప్ ఇచ్చిన గడువు వరకు కొనసాగినా, మొదటి ఏడాదితో ముగిసినా వచ్చే అన్ని కలయికలను పరిశీలిస్తాం. ఇవి అంచనాలు మాత్రమే.',
 'నమూనా ఆఫర్లు ఉన్నాయి','మీ ఆఫర్లు','ఏటా ట్యూషన్ ఫీజు పెరుగుదల','నాలుగేళ్ల ఖర్చు','స్కాలర్‌షిప్ పునరుద్ధరణ','ఇంకా తెలియదు','ఇచ్చిన గడువు వరకు ఉంటుంది','మొదటి ఏడాదితో ముగుస్తుంది',
 'గరిష్ఠ అదనపు ఖర్చు అతి తక్కువగా ఉన్న ఎంపిక','ప్రతి పరిస్థితిలో ప్రతి కాలేజీని అత్యంత చవకైన కాలేజీతో పోలుస్తాం. అన్ని పరిస్థితుల్లో మీరు అదనంగా చెల్లించాల్సి వచ్చే అత్యధిక మొత్తమే ఈ తేడా.',
 'పరిశీలించిన పరిస్థితులు','గరిష్ఠ అదనపు ఖర్చు','ముందుగా అడగండి','నా స్కాలర్‌షిప్ ఎన్ని సంవత్సరాలు ఉంటుంది? దాన్ని కొనసాగించడానికి ఎంత జీపీఏ, ఎన్ని క్రెడిట్లు అవసరం?',
 'నాలుగేళ్ల ఖర్చులో తేడా','సారాంశాన్ని కాపీ చేయండి','కాపీ అయింది','మూసివేయండి','ఎంపికలను రీసెట్ చేయండి','ఒకే ఆఫర్ ఉంది. తేడా చూడటానికి Compare లో మరో ఆఫర్ చేర్చండి.',
 'రెండు కొత్త ఆఫర్లను పోల్చండి','ప్రస్తుత ఆఫర్లను వాడండి','కాలేజీ','గ్రాంట్లు తీసివేసిన తర్వాత, స్కాలర్‌షిప్ తీసివేయక ముందు ఏడాది ఖర్చు','ఏడాది స్కాలర్‌షిప్','గడువు (1–4 సంవత్సరాలు)','0 నుంచి 999,999 వరకు పూర్తి డాలర్లు, 1 నుంచి 4 వరకు సంవత్సరాలు నమోదు చేయండి.',
 'ఇక్కడ ఖర్చులు ఏటా ఒకేలా ఉంటాయి. మీ అసలు ఆఫర్లు మారవు.','ఆఫర్ లేఖలోని షరతులు చూడండి. ఇక్కడి మార్పులు ఈ పోలికకు మాత్రమే వర్తిస్తాయి.','ఇక నిర్ధారించాల్సిన పునరుద్ధరణలు లేవు.','కింది సమాచారాన్ని కాపీ చేయండి','ఇక్కడ మీ ఎంపికలు Compare లోని స్కాలర్‌షిప్ కోల్పోయే సెట్టింగ్ స్థానంలో వర్తిస్తాయి.','గ్రాంట్లు, స్కాలర్‌షిప్‌లు తీసివేసిన తర్వాత, రుణాలు తీసుకోక ముందు ఖర్చు.']
};
if(typeof module!=='undefined')module.exports={familyCases,familyWords};
else {
 const dlg=$('familyView'),lang=$('familyLang'),body=$('familyBody');
 let quick=false,choices=[],draft=[[29000,12000,4],[22000,2000,4]],summary='';
 const make=(parent,tag,content,cls)=>{
   const el=document.createElement(tag);
   if(content!==undefined)el.textContent=content;
   if(cls)el.className=cls;
   parent.append(el);return el;
 };
 try{const pref=localStorage.getItem('scholarshift:familyLanguage');if(Object.hasOwn(familyWords,pref))lang.value=pref;}catch{}
 function draw(){
   const t=familyWords[lang.value];
   dlg.lang=lang.value;
   $('familyClose').textContent=t[20];
   $('familyTitle').textContent=t[0];
   body.replaceChildren();
   make(body,'h2',t[1]);
   make(body,'p',t[2]);
   const growth=quick?0:Number($('growth').value);
   make(body,'strong',quick?t[30]:(offers.some(o=>examples.includes(o))?t[3]:t[4])+' · '+t[5]+' '+growth+'%');
   if(!quick)make(body,'p',t[34],'fine');
   const swap=make(body,'button',quick?t[24]:t[23]);
   swap.onclick=()=>{quick=!quick;choices=[];draw();body.querySelector('button').focus();};
   const inputs=[];
   if(quick){
     const forms=make(body,'div',undefined,'familyForms');
     draft.forEach((vals,i)=>{
       const field=make(forms,'fieldset');make(field,'legend',t[25]+' '+(i+1));
       vals.forEach((v,k)=>{
         const inp=make(make(field,'label',t[26+k]),'input');
         inp.type='number';inp.min=k===2?1:0;inp.max=k===2?4:999999;inp.required=true;inp.value=v;
         inp.oninput=()=>{draft[i][k]=inp.value;update();};inputs.push(inp);
       });
     });
   }
   const result=make(body,'div');
   function update(){
     result.replaceChildren();
     if(inputs.some(input=>!input.validity.valid)){make(result,'p',t[29]).role='alert';return;}
     const list=quick?draft.map(([cost,aid,years],i)=>({school:t[25]+' '+(i+1),tuition:+cost,living:0,grant:0,scholarship:+aid,years:+years})):offers;
     const {rows,count,min,winners,ask}=familyCases(list,growth,choices,project);
     const banner=make(result,'div',undefined,'familyTop');
     banner.setAttribute('aria-live','polite');
     const title=rows.length===1?t[22]:winners.map(r=>r.school).join(' / ')+' · '+money(min);
     make(banner,'span',t[11]);make(banner,'b',title);make(banner,'span',t[13]+' · '+count);
     make(result,'p',t[12]+' '+t[35]);
     const lines=[t[0],quick?t[30]:(offers.some(o=>examples.includes(o))?t[3]:t[4])+' · '+t[5]+' '+growth+'%',t[11],title,t[13]+' · '+count,t[12]];
     const cards=make(result,'div',undefined,'familyForms');
     rows.forEach((r,i)=>{
       const card=make(cards,'div',undefined,'familyCard');
       make(card,'strong',r.school);
       const cost=money(r.low)+(r.low===r.high?'':' – '+money(r.high));
       make(card,'span',t[6]);make(card,'b',cost);
       const gap=t[14]+' · '+money(r.gap);
       make(card,'span',gap);
       const line=[r.school,t[6]+' '+cost,gap];
       if(quick)line.push(t[26]+' '+money(+draft[i][0]),t[27]+' '+money(+draft[i][1]),t[28]+' '+draft[i][2]);
       if(r.variable){
         const sel=make(make(card,'label',t[7]),'select');
         sel.setAttribute('aria-label',r.school+' · '+t[7]);
         sel.dataset.row=i;
         ['ask','keep','lose'].forEach((k,j)=>sel.add(new Option(t[8+j],k)));
         sel.value=r.mode;line.push(t[7]+' · '+sel.selectedOptions[0].text);
         sel.onchange=()=>{choices[i]=sel.value;update();result.querySelector('[data-row="'+i+'"]').focus({preventScroll:true});};
       }
       lines.push(line.join('\n'));
     });
     if(ask){
       const prompt=make(result,'div',undefined,'familyAsk');
       const label=t[15]+' · '+ask.school;
       const impact=t[17]+' · '+money(ask.high-ask.low);
       make(prompt,'strong',label);make(prompt,'p',t[16]);make(prompt,'b',impact);
       lines.push(label,t[16],impact);
       if(lang.value!=='en'){make(prompt,'p',familyWords.en[16]).lang='en';lines.push(familyWords.en[16]);}
     }else make(result,'p',t[32]);
     make(result,'p',t[31],'fine');
     summary=lines.join('\n\n');
     const copy=make(result,'button',t[18],'primary');
     copy.onclick=async()=>{
       try{await navigator.clipboard.writeText(summary);copy.textContent=t[19];}
       catch{const area=make(result,'textarea');area.readOnly=true;area.value=summary;area.setAttribute('aria-label',t[33]);area.select();copy.textContent=t[33];}
     };
     make(result,'button',t[21]).onclick=()=>{choices=[];update();result.querySelector('select,button').focus();};
   }
   update();
 }
 lang.onchange=()=>{try{localStorage.setItem('scholarshift:familyLanguage',lang.value);}catch{}draw();};
 document.querySelectorAll('[data-family]').forEach(btn=>btn.onclick=()=>{
   if(btn.dataset.family){lang.value=btn.dataset.family;try{localStorage.setItem('scholarshift:familyLanguage',lang.value);}catch{}}
   choices=[];quick=false;draw();dlg.showModal();dlg.scrollTop=0;
 });
 $('familyClose').onclick=()=>dlg.close();
}
