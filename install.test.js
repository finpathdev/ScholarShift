const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const manifest=JSON.parse(readFileSync('manifest.webmanifest','utf8'));
const html=readFileSync('index.html','utf8');
const worker=readFileSync('sw.js','utf8');
test('installed app opens inside the repository path',()=>{
  assert.equal(manifest.display,'standalone');
  for(const key of ['start_url','id','scope']) assert.equal(manifest[key],'./');
});
test('PNG icon dimensions match manifest and Apple icon',()=>{
  for(const size of [180,192,512]){
    const bytes=readFileSync('icon-'+size+'.png');
    assert.equal(bytes.readUInt32BE(16),size);
    assert.equal(bytes.readUInt32BE(20),size);
    if(size!==180) assert.ok(manifest.icons.some(icon=>icon.sizes===size+'x'+size));
  }
});
test('all local scripts and styles have an offline entry',()=>{
  for (const [,path] of html.matchAll(/(?:src|href)="([^"]+\.(?:js|css)\?v=\d+)"/g)) assert.ok(worker.includes('./'+path),path);
});
