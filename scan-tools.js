'use strict';
function scanQuality(data){
  const uncertain=[];
  for(const b of data.blocks||[])for(const p of b.paragraphs||[])for(const l of p.lines||[])
    for(const w of l.words||[])if(w.confidence<85&&/[\d$]/.test(w.text))uncertain.push(w.text);
  const score=Number.isFinite(data.confidence)?Math.round(data.confidence):null;
  return {score,uncertain};
}
function scanWarnings(text){
  const warnings=[];
  const lines=text.split(/\r?\n/);
  const values=new Map();
  lines.forEach((line,i)=>{
    const nums=line.match(/\$\s*[\d,]+(?:\.\d+)?/g)||[];
    const warn=msg=>warnings.push('Line '+(i+1)+' · '+msg);
    if(/\$\s*[\d.,]*[OIlS]|[0-9][OIlS][0-9]/.test(line))warn('Possible letter in a dollar amount. Check the original.');
    if(!nums.length)return;
    const amount=n=>Number(n.replace(/[$,\s]/g,''));
    if(nums.some(n=>amount(n)>100000))warn('Large amount. Confirm the billing period and decimal point.');
    if(nums.length===3&&Math.abs(amount(nums[0])+amount(nums[1])-amount(nums[2]))>.01)warn('The first two amounts do not add up to the third. Check the columns.');
    if(nums.length!==1)return;
    const key=(line.match(/\b(tuition|fees?|housing|books?|grants?|scholarships?)\b/i)||[])[0];
    if(!key)return;
    const id=key.toLowerCase().replace(/s$/,'')+':'+amount(nums[0]);
    if(values.has(id))warn('Same category and amount as line '+values.get(id)+'. Confirm both should count.');
    values.set(id,i+1);
  });
  return warnings;
}
function scanRaster(source){
  const w=source.width,h=source.height;
  if(!w||!h||w*h>50000000)throw new RangeError('Crop the image to the award table first.');
  const k=Math.min(2,Math.max(1,1550/w),2600/Math.max(w,h),Math.sqrt(4300000/(w*h)));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(k*w));canvas.height=Math.max(1,Math.round(k*h));
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(source,0,0,canvas.width,canvas.height);
  return canvas;
}
function enhanceScan(canvas){
  const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d');
  const frame=ctx.getImageData(0,0,w,h),d=frame.data,gray=new Uint8Array(w*h);
  let sum=0;
  for(let i=0;i<gray.length;i++){gray[i]=(d[i*4]*77+d[i*4+1]*150+d[i*4+2]*29)>>8;sum+=gray[i];}
  const invert=sum/gray.length<100;
  for(let i=0;i<gray.length;i++){
    const c=gray[i],edge=i>=w&&i<gray.length-w?4*c-gray[i-1]-gray[i+1]-gray[i-w]-gray[i+w]:0;
    const v=(c+.24*edge-128)*1.23+128;
    d[i*4]=d[i*4+1]=d[i*4+2]=invert?255-v:v;
  }
  ctx.putImageData(frame,0,0);
}
if(typeof module!=='undefined')module.exports={scanQuality,scanWarnings};
