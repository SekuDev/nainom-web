import test from 'node:test';
import assert from 'node:assert/strict';
import {pending,notice,chime} from './reminders.mjs';
import {calendarFile} from './ascension-data.mjs';
const day='2026-12-19',at=Date.parse(day+'T23:50:00'),m={id:'one',name:'Sample',start:day,time:'23:50',extraTimes:['23:55'],interval:1};
test('coalesce, cross midnight, follow up only for missing logs and expire',()=>{
 const s={meds:[m,{...m,id:'two',extraTimes:[]}],logs:{}};
 const check=(min,r=true)=>pending(s,at+min*60000,at,r);
 assert.deepEqual(check(-1),[]);
 assert.deepEqual(check(0),[{at,stage:0}]);
 assert.equal(check(5).length,2);
 assert.deepEqual(check(16,false),[]);
 s.logs[day+'|one']=true;
 assert.equal(check(15)[0].stage,1);
 s.logs[day+'|two']=true;
 assert.deepEqual(check(50),[{at:at+300000,stage:2}]);
 assert.deepEqual(check(61),[]);
 s.logs[day+'|one@23:55']=true;
 assert.deepEqual(check(50),[]);
});
test('no retroactive or archived alerts',()=>{
 for(const med of [m,{...m,end:day}])assert.deepEqual(pending({meds:[med],logs:{}},at+1000,at+1,true),[]);
 assert.deepEqual(pending({meds:[{...m,end:day}],logs:{}},at,at,true),[]);
});
test('wording, chime and optional calendar alarms',()=>{
 assert.equal(new Set(Array.from({length:12},(_,i)=>notice(i,true))).size,12);
 for(let i=0;i<12;i++)assert.doesNotMatch(notice(i,false),/medicine|dose/i);
 assert.equal(Buffer.from(chime()).toString('ascii',0,4),'RIFF');
 assert.doesNotMatch(calendarFile([m],day,1).text,/VALARM/);
 const result=calendarFile([m],day,1,false,true).text;
 assert.equal(result.match(/BEGIN:VALARM/g).length,2);
 assert.doesNotMatch(result,/Sample/);
});
test('unsure replaces routine nudges with opt-in checks across midnight',()=>{
 const med={...m,extraTimes:[],checks:[{day,time:m.time,at}]};
 const check=(min,repeats=true)=>pending({meds:[med],logs:{}},at+min*60000,at,repeats);
 assert.deepEqual(check(0),[]);
 assert.deepEqual(check(15,false),[]);
 assert.deepEqual(check(15),[{at:'review-'+at,stage:1,review:true}]);
 assert.equal(check(45)[0].stage,2);
 assert.deepEqual(check(56),[]);
 med.checks=[];
 assert.deepEqual(pending({meds:[med],logs:{[day+'|one']:true}},at+45*60000,at,true),[]);
});
