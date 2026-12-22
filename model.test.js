const test = require('node:test');
const assert = require('node:assert/strict');
const project = require('./model');
const offer = { tuition: 22000, living: 12000, grant: 5000, scholarship: 12000, years: 4 };

test('full renewal', () => assert.equal(project(offer).total, 68000));
test('nonrenewal', () => assert.deepEqual(project(offer, 0, true).annual, [17000,29000,29000,29000]));
test('two years of aid', () => assert.equal(project({...offer, years: 2}).total, 92000));
test('only tuition compounds', () => assert.deepEqual(project(offer,10).annual,[17000,19200,21620,24282]));
test('surplus aid never creates negative costs', () => assert.equal(project({...offer, grant:40000}).total,0));
test('loans and work-study never reduce cost', () => assert.equal(project({...offer, loans:8000, workStudy:2000}).total,68000));
