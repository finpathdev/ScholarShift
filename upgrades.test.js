const test=require('node:test');
const assert=require('node:assert/strict');
const {scanQuality,scanWarnings}=require('./scan-tools');
const {collegeMatch,collegeMetrics,scoreFields}=require('./catalog');
const {scorecardRecords}=require('./planner');
const data=require('./colleges.json');
test('public index has coverage and unique ids',()=>{
  assert.ok(data.rows.length>=500);
  assert.equal(data.rows.length,new Set(data.rows.map(r=>r[0])).size);
  assert.ok(data.rows.every(r=>r.length===10&&r[1]&&r[9]));
});
test('search matches both college name and city without case sensitivity',()=>{
  const rice=collegeMatch(data,'rice houston');
  assert.ok(rice.some(r=>r.id===227757));
  assert.equal(collegeMatch(data,'RICE UNIVERSITY')[0].id,227757);
  assert.equal(collegeMatch(data,'').length,0);
});
test('missing data remains distinct from zero',()=>{
  const m=collegeMetrics({[scoreFields[6]]:0,[scoreFields[7]]:null,[scoreFields[8]]:0});
  assert.deepEqual(m,['0.0%','Unavailable','$0']);
});
test('offline records and online API results use the same fields',()=>{
  const row=collegeMatch(data,'Purdue University Main Campus')[0];
  const result=scorecardRecords({results:[row]})[0];
  assert.equal(result.id,243780);
  assert.deepEqual(result.fees,[row[scoreFields[4]],row[scoreFields[5]]]);
  assert.equal(result.metrics.length,3);
});
test('OCR separates weak numbers from ordinary words',()=>{
 const words=[{text:'$5,OOO',confidence:61},{text:'College',confidence:33},{text:'$21000',confidence:96}];
 assert.deepEqual(scanQuality({confidence:89.7,blocks:[{paragraphs:[{lines:[{words}]}]}]}),{score:90,uncertain:['$5,OOO']});
 assert.deepEqual(scanQuality({}),{score:null,uncertain:[]});
});
test('flag transcription, duplicate and incorrect total warnings without changing text',()=>{
 const warnings=scanWarnings('Tuition $2O,000\nGrant $6,000\nState grant $6000\nFees $10 $20 $40\nHousing $180000');
 assert.equal(warnings.length,4);
 assert.deepEqual(scanWarnings('Grant $1,000 $2,000 $3,000'),[]);
});
