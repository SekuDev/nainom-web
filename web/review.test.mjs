import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewWeek,supplyPlan} from './review.mjs';
import {shift} from './engine.mjs';
const day='2026-12-28',med={id:'m',name:'Example',dose:'Sample',time:'09:00',extraTimes:['13:00'],interval:1,start:day,stock:{remaining:7,perDose:2,threshold:3}};
const sample=()=>({meds:[{...med,checks:[{day,time:'13:00',at:0}]}],logs:{[day+'|m']:{stockUsed:2}}});
test('review distinguishes actual records, open flags and missing slots without mutation',()=>{
 const s=sample(),copy=structuredClone(s),week=reviewWeek(s,shift(day,6));
 assert.equal(week.length,7);
 assert.deepEqual(week[0].entries.map(e=>e.status),['Logged','Unsure']);
 assert.equal(week[0].flagged,1);assert.equal(week[0].logged,1);
 assert.equal(week[6].entries[0].status,'Unlogged');
 assert.equal(week[6].day,'2027-01-03');
 const [r]=supplyPlan(s,day,7);
 assert.equal(r.slots,13);assert.equal(r.flags,1);assert.equal(r.units,26);assert.equal(r.shortfall,19);
 assert.equal(r.firstGap,shift(day,2));assert.equal(r.lowOn,shift(day,1));assert.deepEqual(s,copy);
});
test('inventory respects intervals, weekdays, end dates, one-time, manual and untracked schedules',()=>{
 const plan=m=>supplyPlan({meds:[{...med,...m}],logs:{}},day,14)[0];
 assert.equal(plan({once:true}).slots,2);
 assert.equal(plan({until:day}).slots,2);
 assert.equal(plan({end:day}),undefined);
 assert.equal(plan({weekdays:[1,3]}).slots,8);
 assert.equal(plan({interval:3}).slots,10);
 assert.equal(plan({stock:{...med.stock,perDose:0}}).units,null);
 assert.equal(plan({stock:null}).units,null);
 assert.equal(plan({start:shift(day,14)}).units,0);
 assert.equal(plan({stock:{remaining:28,threshold:3}}).shortfall,0);
});
test('a moved count includes old version slots once, then follows new schedule',()=>{
 const s=sample();
 s.meds=[{...med,end:shift(day,1),stock:null},{...med,id:'new',previousId:'m',start:shift(day,1),extraTimes:[]}];
 const rows=supplyPlan(s,day,30);
 assert.equal(rows.length,1);assert.equal(rows[0].slots,30);
 assert.equal(rows[0].shortfall,53);
});
