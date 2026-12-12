// Unit tests for the pure helpers and the state validation. Run: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTimeInput,fmtDuration,hms,fmtSpan,dayKey,dayLabel,esc} from '../lib.js';
import {sanitize,defaults,cleanTask,BREAKS} from '../store.js';

test('parseTimeInput accepts minutes and h:mm',()=>{
  assert.equal(parseTimeInput('90'),90);
  assert.equal(parseTimeInput('1:30'),90);
  assert.equal(parseTimeInput('1:30:00'),90);
  assert.equal(parseTimeInput(''),0);
  assert.equal(parseTimeInput('abc'),0);
  assert.equal(parseTimeInput('-5'),0);
  assert.equal(parseTimeInput('99999'),1439);
});
test('fmtDuration is the inverse of parseTimeInput',()=>{
  for(const m of [0,1,25,59,60,90,125,1439])assert.equal(parseTimeInput(fmtDuration(m)),m);
});
test('hms',()=>{
  assert.equal(hms(0),'00:00:00');assert.equal(hms(59),'00:00:59');assert.equal(hms(3725),'01:02:05');assert.equal(hms(-4),'00:00:00');
});
test('fmtSpan',()=>{
  assert.equal(fmtSpan(0),'0 min');assert.equal(fmtSpan(20),'under 1 min');assert.equal(fmtSpan(600),'10 min');assert.equal(fmtSpan(3900),'1 h 05 min');
});
test('dayLabel',()=>{
  assert.equal(dayLabel('2026-12-11','2026-12-11'),'Today');
  assert.equal(dayLabel('2026-12-10','2026-12-11'),'Yesterday');
  assert.match(dayLabel('2026-12-01','2026-12-11'),/Dec/);
  assert.equal(dayKey(new Date(2026,11,5).getTime()),'2026-12-05');
});
test('esc blocks markup',()=>{
  assert.equal(esc('<img onerror="x()">'),'&lt;img onerror=&quot;x()&quot;&gt;');
});
test('sanitize survives garbage',()=>{
  for(const bad of [null,undefined,'x',42,[],{mode:'weird',upcoming:'no',active:5,settings:{breakMin:7}}]){
    const s=sanitize(bad);
    assert.equal(s.mode,'clock');assert.ok(Array.isArray(s.upcoming));assert.ok(BREAKS.includes(s.settings.breakMin));
  }
});
test('sanitize keeps valid tasks and cleans fields',()=>{
  const s=sanitize({mode:'task',active:{id:'a',title:'Math',info:'x',duration:25,color:'neon',spent:'12'},
    running:true,endAt:123,upcoming:[{title:'t'.repeat(200),duration:-4},null,{id:'b',color:'red'}]});
  assert.equal(s.mode,'task');assert.equal(s.active.color,'grey');assert.equal(s.active.spent,12);
  assert.equal(s.upcoming.length,2);assert.equal(s.upcoming[0].title.length,80);assert.equal(s.upcoming[0].duration,0);
  assert.equal(s.upcoming[1].color,'red');assert.equal(s.running,true);
});
test('a task mode without an active task falls back to clock',()=>{
  assert.equal(sanitize({mode:'task'}).mode,'clock');
  assert.equal(sanitize({mode:'break',running:true}).running,false); // no end time -> not running
});
test('defaults are independent objects',()=>{
  const a=defaults(),b=defaults();a.upcoming.push(cleanTask({title:'x'}));assert.equal(b.upcoming.length,0);
});
