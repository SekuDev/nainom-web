import test from 'node:test';
import assert from 'node:assert/strict';
import {dayWindow,supplyDates,countedSupply,coastAt,validPins,scenes} from './week.mjs';
import {progress} from './engine.mjs';
import {freshAscension,readAscension} from './ascension-data.mjs';
import {validateBackup} from './backup.mjs';
const m={id:'a',name:'Sample',dose:'Example amount',start:'2028-02-25',time:'12:00',extraTimes:['08:00'],interval:2,stock:{remaining:4,threshold:4,refill:'2028-02-28',expiry:'2028-03-10'},packageEntries:[{id:'pack',label:'Box',units:6,expiry:'2028-03-01',lot:''}]};
test('week reflects versions and extra times through leap day without edits',()=>{
 const a=freshAscension();
 a.appointments=[{day:'2028-02-29',title:'Example',done:false,time:'09:00'},{day:'2028-02-29',title:'Closed',done:true}];
 a.profiles=[{name:'Profile',tasks:[{day:'2028-03-01',title:'Example',done:false}]}];
 const w={meds:[{...m,end:'2028-03-02'},{...m,start:'2028-03-02',id:'b',previousId:'a',once:true,stock:null,packageEntries:[]}],logs:{'2028-02-29|a@08:00':{}},notes:[{day:'2028-03-01'}],ascension:a};
 const before=JSON.stringify(w),days=dayWindow(w,'2028-02-27');
 assert.equal(days.length,7);
 for(const d of days){const p=progress(w.meds,w.logs,d.day);assert.deepEqual([d.taken,d.total],[p.taken,p.total]);}
 assert.equal(days[2].first,'08:00');assert.equal(days[2].taken,1);
 assert.equal(days[2].events.length,1);assert.equal(days[3].events.length,2);assert.equal(days[3].notes,1);
 assert.equal(JSON.stringify(w),before);
 assert.equal(dayWindow(w,'2199-12-30').length,2);assert.deepEqual(dayWindow(w,'2027-02-29'),[]);
});
test('supply review uses entered dates and counted units, ignores ended schedules',()=>{
 const meds=[m,{...m,id:'b',end:'2028-02-20'},{...m,id:'c',stock:null,packageEntries:[]}];
 assert.deepEqual(countedSupply(meds,'2028-02-29'),{active:2,tracked:1,low:1});
 assert.deepEqual(supplyDates(meds,'2028-02-29',7).map(x=>[x.kind,x.offset]),[['Refill',-1],['Package expiry',1]]);
 assert.equal(supplyDates(meds,'2028-02-29',30).at(-1).offset,10);
 assert.deepEqual(supplyDates(meds,'2028-02-29',0),[]);
});
test('scenes and saved guide names survive backups, invalid fields are rejected',()=>{
 const a=freshAscension();delete a.guidePins;
 assert.deepEqual(readAscension(a).guidePins,[]);
 assert.deepEqual([4,5,9,10,15,16,17,18,23].map(coastAt),['moon','sunrise','sunrise','lagoon','lagoon','sunset','sunset','moon','moon']);
 for(const scene of scenes)assert.ok(validateBackup({ascension:{...a,scene,guidePins:['Iron','Ferrous sulfate']},meds:[],logs:{},notes:[]}));
 for(const invalid of [null,1,[''],['x','x'],['<a>'],['A'.repeat(81)]]){assert.equal(validPins(invalid),false);assert.equal(readAscension({...a,guidePins:invalid}),null)}
});
