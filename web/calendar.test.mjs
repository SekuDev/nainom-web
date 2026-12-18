import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inRange,monthDays,monthStep} from './calendar.mjs';
import {progress} from './engine.mjs';
import {freshAscension,readAscension} from './ascension-data.mjs';

test('month navigation stays within the date editor and handles leap years',()=>{
  assert.equal(monthStep('2024-01-31',1),'2024-02-29');
  assert.equal(monthStep('2025-03-31',-1),'2025-02-28');
  assert.equal(monthStep('2026-12-31',1),'2027-01-31');
  assert.equal(monthStep('2199-12-31',1),null);
  assert.equal(monthStep('1900-01-01',-1),null);
  assert.equal(inRange('2026-02-29'),false);
  assert.deepEqual(monthDays('bad',[],{}),[]);
});
test('monthly counts agree with Today including extra times, weekdays and schedule changes',()=>{
  const a={id:'first',start:'2024-02-01',interval:1,time:'17:00',extraTimes:['08:00'],end:'2024-02-15'};
  const meds=[a,{...a,id:'second',start:a.end,end:null,weekdays:[2,4],until:'2024-02-25'},
    {...a,id:'once',start:'2024-02-29',once:true,end:null}];
  const logs={'2024-02-10|first@08:00':{},'2024-02-11|first':{},'2024-02-29|first':{}};
  const before=JSON.stringify({meds,logs});
  const days=monthDays('2024-02-13',meds,logs);
  assert.equal(days.length,29);
  for (const {date,total,taken} of days) {
    const p=progress(meds,logs,date);
    assert.deepEqual([total,taken],[p.total,p.taken]);
  }
  assert.equal(JSON.stringify({meds,logs}),before);
});
test('appearance keeps older local and encrypted records compatible',()=>{
  const old=freshAscension();delete old.scene;
  assert.equal(readAscension(old).scene,'lake');
  for (const scene of ['lake','glass','dots','water','plain']) assert.equal(readAscension({...old,scene}).scene,scene);
  assert.equal(readAscension({...old,scene:'unrecognized'}),null);
});
