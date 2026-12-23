'use strict';

const scanFile = $('upload');
let scanId = 0;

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
      if (!rows.trim()) throw new RangeError('A page has no selectable text. Try a screenshot of the award table instead.');
      pages.push(rows);
    }
    return pages.join('\n');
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
  const worker = await window.Tesseract.createWorker('eng',1,{
    logger: event => {
      if (id===scanId && event.status==='recognizing text')
        $('progress').textContent = 'Reading image… '+Math.round(100*event.progress)+'%';
    }
  });
  try {
    if (id!==scanId) return '';
    const result = await worker.recognize(file);
    return result.data.text;
  } finally { await worker.terminate(); }
}

function lockScan(busy) {
  for (const control of [scanFile,$('sample'),$('semesterSample'),$('parse'),$('paste'),$('imageDemo'),$('pdfDemo')]) control.disabled = busy || (control===$('parse') && offers.length>=4);
}

async function scan(file) {
  if (!file) return;
  if ($('paste').value.trim() && !confirm('Replace the current text with the scanned letter?')) return;
  const id = ++scanId;
  lockScan(true);
  $('warning').textContent = '';
  $('progress').textContent = 'Loading document reader…';
  const timeout = setTimeout(()=>{
    if (id!==scanId) return;
    scanId++;
    lockScan(false);
    $('progress').textContent = 'Reader timed out. Please paste the text instead.';
  },60000);
  try {
    if (file.size>8*1024*1024) throw new RangeError('Choose a file smaller than 8 MB.');
    if (!['application/pdf','image/png','image/jpeg'].includes(file.type))
      throw new RangeError('Choose a PDF, PNG or JPEG.');
    const result = file.type==='application/pdf' ? await readPDF(file,id) : await recognize(file,id);
    if (id!==scanId) return;
    if (!result.trim()) throw new RangeError('No text detected. Try a clearer image or paste the text.');
    if (result.length>15000) throw new RangeError('Select a shorter section of the letter or paste only the cost table.');
    $('paste').value = result.trim();
    updateClues();
    $('progress').textContent = 'Check the numbers and remove totals or duplicate lines before review.';
  } catch(error) {
    if (id===scanId) $('progress').textContent = error instanceof RangeError ? error.message :
      'Could not read this file. Check your connection or paste text from an unlocked document.';
  } finally {
    clearTimeout(timeout);
    if (id===scanId) lockScan(false);
  }
}
scanFile.onchange = () => { scan(scanFile.files[0]); scanFile.value=''; };
$('letter').addEventListener('close',()=>{
  scanId++;
  lockScan(false);
  $('progress').textContent='';
});

// Build both example files in memory so the demo exercises the real readers.
const demoLines = ['Tuition and fees $21,000','Housing and meals $10,000','Books $900',
  'State grant $4,000','Merit scholarship $8,000','Direct loan $5,500','Work-study $2,000'];

$('imageDemo').onclick = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 980;
  canvas.height = 500;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'white';
  ctx.fillRect(0,0,980,500);
  ctx.font = '36px Arial';
  ctx.fillStyle = 'black';
  demoLines.forEach((line,i)=>ctx.fillText(line,45,65+60*i));
  canvas.toBlob(scan,'image/png');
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
