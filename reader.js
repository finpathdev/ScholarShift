'use strict';

const scanFile = $('upload');
let scanId = 0;

let previewPages=[],activeWorker=null;
function clearPreview(){
  $('sampleProof')?.remove();
  previewPages=[];$('originalPanel').hidden=true;
  $('scanPage').replaceChildren();$('scanPreview').removeAttribute('src');
  $('confidence').replaceChildren();$('scanAlerts').replaceChildren();
  $('scanFrame').classList.remove('zoom');
}
function showPreview(){
  const page=previewPages[+$('scanPage').value];
  if(!page)return;
  $('scanPreview').src=page.image;
  $('originalPanel').hidden=false;
  $('scanPage').hidden=previewPages.length===1;
  $('scanFrame').scrollTop=$('scanFrame').scrollLeft=0;
  const q=page.quality;
  $('confidence').textContent=!q?'Selectable PDF text · verify the amounts below.':
    'OCR confidence '+(q.score===null?'unavailable':q.score+' / 100')+' · This is a page estimate, not a guarantee.'+
    (q.uncertain.length?' Check these readings: '+q.uncertain.slice(0,10).join(', '):' Verify all numbers against this page.');
}
function checkScannedText(){
  const alerts=scanWarnings($('paste').value),list=$('scanAlerts');
  list.replaceChildren();
  for(const item of alerts.slice(0,12)){
    const li=document.createElement('li');li.textContent=item;list.append(li);
  }
  list.hidden=!alerts.length;
}
function stopScanning(){
  const worker=activeWorker;activeWorker=null;
  if(worker)worker.terminate().catch(()=>{});
}
$('scanPage').onchange=showPreview;
$('zoomScan').onclick=()=>{const z=$('scanFrame').classList.toggle('zoom');$('zoomScan').textContent=z?'Fit page':'Zoom in';};
$('paste').addEventListener('input',checkScannedText);
for(const id of ['sample','semesterSample'])$(id).addEventListener('click',()=>{
  if($('paste').value!==previewPages.map(p=>p.text).join('\n\n').trim()){clearPreview();checkScannedText();}
});
async function extractPage(canvas,id,text=''){
  const image=canvas.toDataURL('image/jpeg',.86);
  let quality=null;
  if(!text.trim()){
    $('progress').textContent='Reading scanned page '+(previewPages.length+1)+'…';
    if($('enhanceScan').checked)enhanceScan(canvas);
    const data=await recognize(canvas,id);
    if(id!==scanId)return '';
    quality=scanQuality(data);text=data.text.trim();
  }
  if(id!==scanId)return '';
  if(!text.trim())throw new RangeError('No readable text on page '+(previewPages.length+1)+'. Crop the award table or paste the text.');
  previewPages.push({image,quality,text});
  $('scanPage').add(new Option('Page '+previewPages.length,previewPages.length-1));
  return text;
}

function pageLines(items) {
  const lines = [];
  for (const item of items) {
    if (!item.str?.trim()) continue;
    const y = item.transform[5];
    let line = lines.find(row => Math.abs(row.y-y)<3);
    if (!line) {
      line = { y, cells: [] };
      lines.push(line);
    }
    line.cells.push({ x:item.transform[4], text:item.str.trim() });
  }
  return lines.sort((a,b)=>b.y-a.y).map(row=>row.cells.sort((a,b)=>a.x-b.x)
    .map(cell=>cell.text).join(' ')).join('\n');
}

async function readPDF(file, id) {
  const base = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/';
  const pdf = await import(base+'pdf.min.mjs');
  pdf.GlobalWorkerOptions.workerSrc = base+'pdf.worker.min.mjs';
  const task = pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false});
  task.onPassword = () => task.destroy();
  try {
    const doc = await task.promise;
    if (doc.numPages>5) throw new RangeError('Select a PDF of up to five pages.');
    const pages = [];
    for (let n=1;n<=doc.numPages && id===scanId;n++){
      const page = await doc.getPage(n);
      const rows = pageLines((await page.getTextContent()).items);
      const size=page.getViewport({scale:1});
      const scale=Math.min(2.4,2600/Math.max(size.width,size.height),Math.sqrt(4300000/(size.width*size.height)));
      const viewport=page.getViewport({scale});
      const canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
      await page.render({canvasContext:canvas.getContext('2d',{willReadFrequently:true}),viewport}).promise;
      if(id!==scanId)return '';
      const needsOCR=$('forceScan').checked||!rows.trim()||(!/\d[\d,]{2,}/.test(rows)&&rows.length<100);
      pages.push(await extractPage(canvas,id,needsOCR?'':rows));
      canvas.width=canvas.height=1;page.cleanup();
    }
    return pages.join('\n\n');
  } finally { await task.destroy(); }
}

async function recognize(file,id) {
  if (!window.Tesseract) await new Promise((resolve,reject)=>{
    const tag = document.createElement('script');
    tag.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js';
    tag.onload = resolve;
    tag.onerror = reject;
    document.head.append(tag);
  });
  if(id!==scanId)return null;
  const worker = activeWorker || await window.Tesseract.createWorker('eng',1,{
    logger: event => {
      if (id===scanId && event.status==='recognizing text')
        $('progress').textContent = 'Reading image… '+Math.round(100*event.progress)+'%';
    }
  });
  if(id!==scanId){await worker.terminate();return null;}
  activeWorker=worker;
  const result=await worker.recognize(file,{rotateAuto:true},{text:true,blocks:true});
  return result.data;
}

function lockScan(busy) {
  for (const control of [scanFile,$('scanDemo'),$('enhanceScan'),$('forceScan'),$('sample'),$('semesterSample'),$('parse'),$('paste'),$('imageDemo'),$('pdfDemo')]) control.disabled = busy || (control===$('parse') && offers.length>=4);
}

async function scan(file,checkSample=false) {
  if (!file) return;
  if ($('paste').value.trim() && !confirm('Replace the current text with the scanned letter?')) return;
  const id = ++scanId;
  clearPreview();$('zoomScan').textContent='Zoom in';
  lockScan(true);
  $('warning').textContent = '';
  $('progress').textContent = 'Loading document reader…';
  const timeout = setTimeout(()=>{
    if (id!==scanId) return;
    scanId++;stopScanning();clearPreview();
    lockScan(false);
    $('progress').textContent = 'Reader timed out. Please paste the text instead.';
  },120000);
  try {
    if (file.size>8*1024*1024) throw new RangeError('Choose a file smaller than 8 MB.');
    if (!['application/pdf','image/png','image/jpeg'].includes(file.type))
      throw new RangeError('Choose a PDF, PNG or JPEG.');
    let result;
    if(file.type==='application/pdf')result=await readPDF(file,id);
    else{
      const bitmap=await createImageBitmap(file);
      try{result=await extractPage(scanRaster(bitmap),id);}finally{bitmap.close();}
    }
    if (id!==scanId) return;
    if (!result.trim()) throw new RangeError('No text detected. Try a clearer image or paste the text.');
    if (result.length>15000) throw new RangeError('Select a shorter section of the letter or paste only the cost table.');
    $('paste').value = result.trim();
    showPreview();checkScannedText();updateClues();
    if(checkSample && previewPages.length===1 && previewPages[0].quality){
      const proof=document.createElement('details');
      proof.id='sampleProof';
      const head=document.createElement('summary');
      proof.append(head);
      const seen=result.trim().split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
      let exact=0;
      for(let i=0;i<Math.max(demoLines.length,seen.length);i++){
        const line=document.createElement('p');
        const match=seen[i]===demoLines[i];
        if(match)exact++;
        line.textContent=match?'✓ '+seen[i]:'Check line '+(i+1)+' · Original: '+(demoLines[i]||'none')+' · Read: '+(seen[i]||'missing');
        proof.append(line);
      }
      head.textContent='Sample scan · '+exact+' of '+Math.max(seen.length,demoLines.length)+' lines match exactly';
      proof.open=exact!==Math.max(seen.length,demoLines.length);
      $('progress').after(proof);
    }
    $('progress').textContent = 'Check the numbers and remove totals or duplicate lines before review.';
  } catch(error) {
    if (id===scanId) $('progress').textContent = error instanceof RangeError ? error.message :
      'Could not read this file. Check your connection or paste text from an unlocked document.';
  } finally {
    clearTimeout(timeout);
    if (id===scanId){stopScanning();lockScan(false);if($('originalPanel').hidden)clearPreview();}
  }
}
scanFile.onchange = () => { scan(scanFile.files[0]); scanFile.value=''; };
$('letter').addEventListener('close',()=>{
  scanId++;stopScanning();clearPreview();
  lockScan(false);
  $('progress').textContent='';
});

// Build both example files in memory so the demo exercises the real readers.
const demoLines = ['Tuition and fees $21,000','Housing and meals $10,000','Books $900',
  'State grant $4,000','Merit scholarship $8,000','Direct loan $5,500','Work-study $2,000'];

function demoImage(){
  const canvas = document.createElement('canvas');
  canvas.width = 980;
  canvas.height = 500;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'white';
  ctx.fillRect(0,0,980,500);
  ctx.font = '36px Arial';
  ctx.fillStyle = 'black';
  demoLines.forEach((line,i)=>ctx.fillText(line,45,65+60*i));
  return canvas;
}
$('imageDemo').onclick=()=>demoImage().toBlob(scan,'image/png');
$('scanDemo').onclick=()=>{
  const jpeg=atob(demoImage().toDataURL('image/jpeg',.97).split(',')[1]);
  const stream='q 490 0 0 250 5 5 cm /Photo Do Q';
  const objects=[
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 500 260] /Resources << /XObject << /Photo 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /XObject /Subtype /Image /Width 980 /Height 500 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n'+jpeg+'\nendstream',
    '<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream'
  ];
  let pdf='%PDF-1.4\n',xref='xref\n0 6\n0000000000 65535 f \n';
  objects.forEach((obj,i)=>{
    xref+=String(pdf.length).padStart(10,'0')+' 00000 n \n';
    pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n';
  });
  pdf+=xref+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+pdf.length+'\n%%EOF';
  scan(new Blob([Uint8Array.from(pdf,ch=>ch.charCodeAt(0))],{type:'application/pdf'}),true);
};

$('pdfDemo').onclick = () => {
  const stream = 'BT /F1 16 Tf 50 700 Td 32 TL '+demoLines.map(line=>'('+line+') Tj T*').join(' ')+' ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream'
  ];
  let source = '%PDF-1.4\n';
  let table = 'xref\n0 6\n0000000000 65535 f \n';
  objects.forEach((obj,i)=>{
    table+=String(source.length).padStart(10,'0')+' 00000 n \n';
    source+=(i+1)+' 0 obj\n'+obj+'\nendobj\n';
  });
  source+=table+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+source.length+'\n%%EOF';
  scan(new Blob([source],{type:'application/pdf'}));
};
