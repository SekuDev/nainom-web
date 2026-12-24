import './week.test.mjs';
import './calendar.test.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import {dayNumber,shift,scheduled,schedule,validate,progress,logKey} from './engine.mjs';
const m={id:'sample',name:'Sample medicine',dose:'1 fictional unit',time:'08:00',start:'2026-12-13',interval:2};
test('valid calendar dates only',()=>{assert.ok(Number.isFinite(dayNumber('2024-02-29')));for(const d of ['2026-02-29','2026-02-31','2026-13-01','not a date'])assert.ok(Number.isNaN(dayNumber(d)))});
test('calendar arithmetic across month and year',()=>{assert.equal(shift('2026-12-31',1),'2027-01-01');assert.equal(shift('2024-03-01',-1),'2024-02-29')});
test('anchored recurrence and exclusive end date',()=>{assert.equal(scheduled(m,'2026-12-12'),false);assert.equal(scheduled(m,'2026-12-13'),true);assert.equal(scheduled(m,'2026-12-14'),false);assert.equal(scheduled(m,'2026-12-15'),true);assert.equal(scheduled({...m,end:'2026-12-15'},'2026-12-15'),false)});
test('recurrence invariants across 365 dates',()=>{for(const interval of [1,2,3,7])for(let i=-10;i<365;i++)assert.equal(scheduled({...m,interval},shift(m.start,i)),i>=0&&i%interval===0)});
test('validate explicit inputs',()=>{assert.equal(validate(m),true);for(const patch of [{name:' '},{dose:''},{time:'24:00'},{start:'2026-02-30'},{interval:0},{interval:2.5}])assert.equal(validate({...m,...patch}),false)});
test('date scoped journal and empty progress',()=>{const day=m.start,logs={[logKey(day,m.id)]:true};assert.deepEqual(progress([m],logs,day),{total:1,taken:1,pending:0,percent:100});assert.deepEqual(progress([m],logs,shift(day,1)),{total:0,taken:0,pending:0,percent:null});assert.equal(progress([m],logs,shift(day,2)).taken,0)});
test('timeline sorting',()=>{assert.deepEqual(schedule([m,{...m,id:'early',time:'06:00'}],m.start).map(x=>x.id),['early','sample'])});

import {validStock,stockLevel,weeklyRecords} from './engine.mjs';
test('stock validates whole nonnegative quantities',()=>{assert.equal(stockLevel({remaining:0,threshold:0}),'empty');assert.equal(stockLevel({remaining:5,threshold:5}),'low');assert.equal(stockLevel({remaining:6,threshold:5}),'ok');assert.equal(stockLevel({remaining:-1,threshold:5}),'unknown');assert.equal(validStock({remaining:1.2,threshold:5}),false);assert.equal(stockLevel(null),'unknown')});
test('weekly records include seven dates without treating missing logs as missed doses',()=>{const m={id:'a',name:'Sample',dose:'1 sample unit',time:'08:00',start:'2026-12-10',interval:1};const rows=weeklyRecords([m],{'2026-12-12|a':{}},'2026-12-13');assert.equal(rows.length,7);assert.equal(rows.reduce((n,x)=>n+x.total,0),4);assert.equal(rows.reduce((n,x)=>n+x.taken,0),1)});

import {repeatLabel,upcomingDates,stockDates} from './engine.mjs';
test('one-time and weekday schedules preserve old recurrence',()=>{const once={...m,once:true};assert.equal(validate(once),true);assert.equal(scheduled(once,m.start),true);assert.equal(scheduled(once,shift(m.start,2)),false);const weekly={...m,interval:1,weekdays:[1,3]};assert.equal(validate(weekly),true);assert.deepEqual(upcomingDates(weekly,m.start),['2026-12-14','2026-12-16','2026-12-21']);assert.equal(repeatLabel(weekly),'Mon, Wed');assert.equal(validate({...weekly,weekdays:[]}),false);assert.equal(validate({...weekly,weekdays:[1,1]}),false);assert.equal(validate({...weekly,once:true}),false);assert.equal(validate({...m,interval:14}),true)});
test('stock dates are explicit and calendar checked',()=>{assert.equal(validStock({remaining:1,threshold:5,expiry:'2026-02-30'}),false);assert.deepEqual(stockDates({remaining:1,threshold:5,refill:'2026-12-13',expiry:'2026-12-30'},'2026-12-14').map(x=>x.status),['past','soon'])});

import {rollDate} from './engine.mjs';
test('day rollover follows today and preserves historical selection',()=>{assert.equal(rollDate('2026-12-14','2026-12-14','2026-12-15'),'2026-12-15');assert.equal(rollDate('2026-12-13','2026-12-14','2026-12-15'),'2026-12-13')});

import {doseTimes,hasScheduleRecords,supplyOverview} from './engine.mjs';
test('multiple times preserve legacy primary key and separate recorded slots',()=>{const med={...m,interval:1,extraTimes:['06:00','20:00'],until:m.start};assert.equal(validate(med),true);assert.deepEqual(schedule([med],m.start).map(x=>x.id),['sample@06:00','sample','sample@20:00']);assert.equal(progress([med],{[logKey(m.start,'sample@20:00')]:{id:'sample@20:00'}},m.start).taken,1);assert.equal(hasScheduleRecords({one:{id:'sample@20:00'}},'sample'),true);assert.equal(schedule([med],shift(m.start,1)).length,0);assert.equal(validate({...med,extraTimes:['08:00']}),false);assert.equal(validate({...med,until:'2026-12-12'}),false)});
test('supply overview shows due dates, not treatment advice',()=>{assert.equal(supplyOverview([{...m,stock:{remaining:2,threshold:5,refill:'2026-12-15'}}],'2026-12-14').length,1)});

import {scheduleEnded} from './engine.mjs';
test('planned end and one-time completion affect cabinet and stock status',()=>{assert.equal(scheduleEnded({...m,once:true},m.start),false);assert.equal(scheduleEnded({...m,once:true},shift(m.start,1)),true);assert.equal(scheduleEnded({...m,until:m.start},m.start),false);assert.equal(scheduleEnded({...m,until:m.start},shift(m.start,1)),true)});

test('invalid and extreme dates do not throw or return malformed strings',()=>{assert.ok(Number.isNaN(dayNumber(['2026-12-14'])));assert.ok(Number.isNaN(dayNumber('0000-01-01')));assert.equal(shift('invalid',1),'');assert.equal(shift('9999-12-31',1),'');assert.equal(shift('0001-01-01',-1),'');assert.equal(validate(null),false);assert.deepEqual(upcomingDates({...m,start:'9999-12-31',interval:1},'9999-12-31'),['9999-12-31'])});

import {progressForSlots,recordedDays} from './engine.mjs';
test('single schedule pass produces identical progress and indexed recorded days',()=>{const meds=[{...m,interval:1,extraTimes:['13:00','20:00']}],logs={[logKey(m.start,'sample')]:{},[logKey(m.start,'sample@20:00')]:{},[logKey(shift(m.start,1),'sample')]:{}};assert.deepEqual(progressForSlots(schedule(meds,m.start),logs,m.start),progress(meds,logs,m.start));assert.deepEqual([...recordedDays(logs)],[m.start,shift(m.start,1)]);assert.equal(progressForSlots(schedule(meds,m.start),logs,m.start).taken,2)});

test('custom day intervals are bounded and remain anchored to the entered start',()=>{const custom={...m,interval:90};assert.equal(validate(custom),true);assert.equal(validate({...custom,interval:91}),false);assert.equal(validate({...custom,interval:1.5}),false);assert.deepEqual(upcomingDates(custom,custom.start),[custom.start,shift(custom.start,90),shift(custom.start,180)]);assert.equal(scheduled(custom,shift(custom.start,89)),false);assert.equal(scheduled(custom,shift(custom.start,90)),true)});

import {trackedStock,adjustDoseStock} from './engine.mjs';
test('stock follows a scheduled time across versions, with exact undo after a partial or zero deduction',()=>{
 const stock={remaining:3,threshold:1,perDose:2},meds=[{id:'a'},{id:'b',previousId:'a',stock}];
 assert.equal(trackedStock(meds,'a@12:00'),stock);
 const day='2026-12-21',a={day},b={day},c={day};
 const apply=(log,undo=false)=>adjustDoseStock(stock,log,undo,day,()=> 'count1');
 assert.equal(apply(a),1);
 assert.equal(stockLevel(stock),'low');
 assert.equal(apply(a),null);
 assert.equal(apply(b),0);
 assert.equal(apply(c),0);
 assert.equal(apply(c,true),null);
 assert.equal(apply(b,true),1);
 stock.perDose=1;
 assert.equal(apply(a,true),3);
});
test('manual stock, invalid dates, legacy logs and recounts stay independent',()=>{
 const stock={remaining:8,threshold:2},log={day:'2026-12-20'};
 const apply=(l,undo=false)=>adjustDoseStock(stock,l,undo,'2026-12-20',()=> 'baseline');
 for(const day of ['2026-12-21','2026-02-30',''])assert.equal(apply({day}),null);
 assert.equal(apply({...log},true),null);
 assert.equal(apply(log),7);
 stock.countId='recount';stock.remaining=20;
 assert.equal(apply(log,true),null);
 stock.perDose=0;
 assert.equal(apply({day:log.day}),null);
 assert.equal(stock.remaining,20);
 assert.equal(validStock({...stock,perDose:-1}),false);
});

test('late logs debit current stock once, including extra times and schedule edits',()=>{
 const stock={remaining:5,threshold:1,perDose:2};
 const meds=[{id:'old'},{id:'new',previousId:'old',stock}];
 const log={id:'old@12:00',day:'2026-12-19'};
 const apply=(entry,undo=false)=>adjustDoseStock(trackedStock(meds,entry.id),entry,undo,'2026-12-20',()=> 'c');
 assert.equal(apply(log),3);
 assert.equal(apply(log),null);
 const morning={id:'old',day:log.day};
 assert.equal(apply(morning),1);
 assert.equal(apply(log,true),3);
 assert.equal(apply(log,true),null);
 stock.countId='recount';stock.remaining=20;
 assert.equal(apply(morning,true),null);
 assert.equal(stock.remaining,20);
});
