import test from 'node:test';import assert from 'node:assert/strict';import {MEDICINES,lookupName,labelSections,getLabel,rankMedicineNames,inlineMedicineCompletion} from './guide.mjs';
test('browse names unique; alias lookup',()=>{assert.equal(new Set(MEDICINES).size,MEDICINES.length);assert.equal(lookupName('Paracetamol'),'Acetaminophen')});
test('preserves full source warnings and marks missing sections',()=>{const raw='Important warning '.repeat(1000);const groups=labelSections({boxed_warning:[raw],drug_interactions:['Interaction'],indications_and_usage:['Use']});assert.equal(groups[0].parts[0].text,raw);assert.equal(groups.find(x=>x.title==='Avoid / interactions').parts[0].text,'Interaction');assert.equal(groups.find(x=>x.title.startsWith('How to')).parts.length,0)});
test('exact label ID only',async()=>{const id='a1234567-1234-1234-1234-123456789012';const reply=row=>new Response(JSON.stringify({results:[row]}));const data=await getLabel(id,{request:async(u,o)=>{assert.match(u,/api.fda.gov/);assert.equal(o.referrerPolicy,'no-referrer');return reply({set_id:id,boxed_warning:['warning']})}});assert.equal(data.sections[0].parts[0].text,'warning');await assert.rejects(getLabel(id,{request:async()=>reply({set_id:'different'})}));await assert.rejects(getLabel('bad'))});
import {PROFILES,identifyMedicine,suggestMedicines,screenMedicines,PROFILE_EXTRAS,knownInteractions,parseDoseAmount,reviewDose,reviewCombinedAmounts,combinationReport,safetyContext,emptySafetyProfile,parseLiquidAmount,recentRecordedAmounts,reviewUpcomingDose,profileSourceUrl} from './medicine-intelligence.mjs';
test('offline profiles have unique ingredients, source IDs and complete summary fields',()=>{assert.equal(new Set(PROFILES.map(p=>p.id)).size,PROFILES.length);assert.ok(PROFILES.every(p=>p.use&&p.doText&&p.avoid&&p.urgent&&profileSourceUrl(p.sourceId)));assert.equal(identifyMedicine(' acetaminophen ').id,'paracetamol');assert.equal(identifyMedicine('warfarin 5mg'),null);assert.equal(identifyMedicine('unknown'),null);assert.equal(suggestMedicines('ibu')[0].id,'ibuprofen')});
test('limited screening flags recognized pairs and duplicate aliases without clearing unknown names',()=>{const today='2026-12-15';const meds=['Warfarin','Ibuprofen','Paracetamol','Acetaminophen','Unknown'].map((name,i)=>({name,id:String(i),start:today}));const r=screenMedicines(meds,today);assert.equal(r.unknown,1);assert.equal(r.recognized,4);assert.equal(r.alerts.length,2);assert.equal(screenMedicines(meds,today,{focusId:'0'}).alerts.length,1);assert.equal(screenMedicines([{name:'Warfarin',id:'old',end:'2026-12-01'},{name:'Ibuprofen',id:'new'}],today).alerts.length,0);assert.equal(screenMedicines([{name:'Warfarin',id:'old',end:'2026-12-14'},{name:'Ibuprofen',id:'new'}],today).alerts.length,1)});

test('oral iron salts share a safety group, but unknown combinations never become known',()=>{for(const name of ['Iron','ferrous sulfate','ferrous fumarate','ferrous gluconate'])assert.equal(identifyMedicine(name).id,'iron');const now='2026-12-15',r=screenMedicines(['Ferrous sulfate','Ferrous fumarate','Levothyroxine','Unknown multivitamin'].map((name,i)=>({id:String(i),name,start:now})),now);assert.equal(r.unknown,1);assert.ok(r.alerts.some(a=>/duplicate iron exposure/i.test(a.message)));assert.ok(r.alerts.some(a=>/levothyroxine absorption/i.test(a.message)));assert.equal(identifyMedicine('amoxicillin').sourceId,'a685001');assert.equal(identifyMedicine('acarbose').sourceId,'a696015')});

test('expanded source profiles retain unique names and new documented interaction pairs',()=>{assert.ok(PROFILES.length>=32);const aliases=PROFILES.flatMap(p=>[p.name,...p.aliases]).map(n=>n.toLowerCase());assert.equal(new Set(aliases).size,aliases.length);const d='2026-12-15';const check=(names)=>screenMedicines(names.map((name,i)=>({id:String(i),name,start:d})),d);assert.match(check(['Clopidogrel','Omeprazole']).alerts[0].message,/antiplatelet/);assert.equal(check(['Fluconazole','Naproxen']).alerts.length,1);assert.equal(check(['Clopidogrel','Unknown supplement']).unknown,1)});

test('practical guide notes refer to existing ingredients and interaction lists match the screening rules',()=>{assert.equal(Object.keys(PROFILE_EXTRAS).length,10);for(const [id,items] of Object.entries(PROFILE_EXTRAS)){assert.ok(PROFILES.some(p=>p.id===id));assert.ok(items.every(([k,v])=>k&&v))}assert.ok(knownInteractions('iron').some(r=>r.name==='Levothyroxine'));assert.equal(knownInteractions('unknown').length,0)});

test('name suggestions prefer exact and prefix matches without silently correcting typed medicines',()=>{assert.equal(inlineMedicineCompletion('amox'),'Amoxicillin');assert.equal(inlineMedicineCompletion('am'),'');assert.equal(inlineMedicineCompletion('Amoxicillin'),'');assert.equal(inlineMedicineCompletion('amoxx'),'');assert.equal(inlineMedicineCompletion('ibu '),'');assert.equal(rankMedicineNames('iron')[0],'Iron');assert.equal(rankMedicineNames('ferrous sul')[0],'Ferrous sulfate');assert.equal(rankMedicineNames('amoxx').length,0);assert.equal(inlineMedicineCompletion('hydro',['Hydrocortisone','Hydrochlorothiazide']),'')});

test('dose parsing never guesses tablet strength',()=>{assert.deepEqual(parseDoseAmount('6'),{kind:'count',count:6});assert.deepEqual(parseDoseAmount('6 tablets'),{kind:'count',count:6});assert.deepEqual(parseDoseAmount('2 x 5 mg'),{kind:'mass',mg:10,count:2,strength:5});assert.equal(parseDoseAmount('0.5 g').mg,500);assert.equal(parseDoseAmount('5 mL').kind,'unknown');assert.equal(parseDoseAmount('5 mg/mL').kind,'unknown');assert.equal(parseDoseAmount('0 mg').kind,'unknown')});
test('selected dose rules warn about count and excess without giving safety clearance',()=>{assert.equal(reviewDose('Cetirizine','6').level,'review');assert.equal(reviewDose('Cetirizine','6 tablets').level,'review');assert.equal(reviewDose('Cetirizine','1 tablet').level,'incomplete');assert.equal(reviewDose('Cetirizine','10 mg',2).level,'exceeds');assert.equal(reviewDose('Cetirizine','10 mg').level,'limited');assert.equal(reviewDose('Unknown','6 tablets').level,'uncovered');assert.equal(reviewDose('Paracetamol','1000 mg',4).level,'exceeds');assert.equal(reviewDose('Ibuprofen','400 mg',4).level,'exceeds');assert.equal(reviewDose('Loratadine','10 mg',2).level,'exceeds')});
test('combined amount review groups exact aliases only and preserves unknown strengths',()=>{assert.equal(reviewCombinedAmounts([{name:'Paracetamol',dose:'1 g'},{name:'Acetaminophen',dose:'3 g'}]).length,1);assert.equal(reviewCombinedAmounts([{name:'Cetirizine',dose:'10 mg'},{name:'Cetirizine',dose:'1 tablet'}]).length,0);assert.equal(reviewCombinedAmounts([{name:'Cetirizine',dose:'5 mg'},{name:'Loratadine',dose:'10 mg'}]).length,0)});

test('new interaction checks identify overlapping antihistamines and clinically important pairs',()=>{const check=names=>screenMedicines(names.map((name,i)=>({name,id:String(i),start:'2026-12-15'})),'2026-12-15');assert.match(check(['Cetirizine','Loratadine']).alerts[0].message,/antihistamines/);assert.match(check(['Warfarin','Fluconazole']).alerts[0].message,/bleeding/);assert.match(check(['Losartan','Spironolactone']).alerts[0].message,/potassium/);assert.ok(check(['Cetirizine','Loratadine']).alerts[0].sourceUrl.startsWith('https://www.nhs.uk/'))});

test('dose checks reject unsupported input forms instead of estimating volume or strength',()=>{for(const value of ['6 mg/mL','1 teaspoon','6 mg + 2 mg','-1 mg','6 pills of unknown strength'])assert.equal(parseDoseAmount(value).kind,'unknown');assert.equal(reviewDose('Cetirizine','6 tablets').level,'review');assert.equal(reviewDose('Cetirizine','5 mg/mL').level,'incomplete')});

test('combination report distinguishes avoid, duplicate, review, timing and unknown pairs',()=>{const check=(...names)=>combinationReport(names.map(name=>({name})));assert.equal(check('Cetirizine','Loratadine').level,'avoid');assert.equal(check('Ibuprofen','Naproxen').level,'avoid');assert.equal(check('Clopidogrel','Omeprazole').level,'avoid');assert.equal(check('Clopidogrel','Aspirin').level,'review');assert.equal(check('Iron','Levothyroxine').level,'timing');assert.equal(check('Paracetamol','Acetaminophen').level,'duplicate');assert.equal(check('Paracetamol','Amoxicillin').level,'unchecked');assert.equal(check('Unknown','Amoxicillin').unknownNames[0],'Unknown');assert.equal(check('Cetirizine','Loratadine','Unknown').pairs.length,3);assert.equal(check('Cetirizine','Loratadine','Unknown').counts.unchecked,2);assert.equal(check('Cetirizine','Loratadine','Unknown').pairs[0].level,'avoid');assert.ok(check('Clopidogrel','Aspirin').pairs[0].action.includes('do not stop'))});
test('dose warning cannot be hidden by an unchecked pair or missing amount',()=>{const r=combinationReport([{name:'Cetirizine',dose:'6 tablets'},{name:'Unknown'}]);assert.equal(r.level,'avoid');assert.equal(r.hasDoseConcern,true);assert.equal(r.doses[1].level,'incomplete');assert.equal(r.pairs[0].level,'unchecked');assert.equal(combinationReport([{name:'Iron'},{name:'Levothyroxine'}]).hasDoseConcern,false)});

test('levocetirizine recognition and overlapping antihistamine warnings',()=>{
 assert.equal(identifyMedicine('Xyzal').id,'levocetirizine');
 assert.equal(identifyMedicine('Levocetirizine dihydrochloride').id,'levocetirizine');
 const r=combinationReport([{name:'Cetirizine',dose:'6'},{name:'Levocetirizine',dose:'8'}]);
 assert.equal(r.level,'avoid');assert.equal(r.counts.avoid,1);assert.equal(r.unknownNames.length,0);
 assert.ok(r.doses.every(d=>d.level==='review'));
 assert.equal(reviewDose('Levocetirizine','8 x 5 mg').level,'exceeds');
 assert.equal(reviewDose('Levocetirizine','1 tablet').level,'incomplete');
 assert.equal(combinationReport([{name:'Loratadine'},{name:'Levocetirizine'}]).level,'avoid');
 assert.equal(reviewCombinedAmounts([{name:'Xyzal',dose:'5 mg'},{name:'Levocetirizine',dose:'5 mg'}]).length,1);
 assert.equal(screenMedicines([{name:'Cetirizine',id:'a'},{name:'Levocetirizine',id:'b'}],'2026-12-15').alerts[0].level,'avoid');
});

test('safety context flags selected allergies, related medicines, conditions and high alert medicines',()=>{
 const flags=['pregnant','breastfeeding','kidney','liver','alcohol','vitaminK','stJohnsWort','calcium','iron','grapefruit','cranberry'];
 const p={age:'child',allergies:'cetirizine, penicillin, aspirin',flags};
 const items=['Levocetirizine','Amoxicillin','Ibuprofen','Warfarin','Losartan','Paracetamol','Metronidazole','Levothyroxine','Simvastatin','Methotrexate','Insulin','Unknown'].map(name=>({name}));
 const r=safetyContext(items,p);const has=(name,title)=>r.some(a=>a.name===name&&a.title.includes(title));
 for(const [name,title] of [['Levocetirizine','Related antihistamine allergy'],['Levocetirizine','Kidney disease'],['Amoxicillin','penicillin-family'],['Ibuprofen','cross-reaction'],['Warfarin','High-alert'],['Losartan','Pregnancy needs'],['Paracetamol','Liver condition'],['Metronidazole','Alcohol'],['Levothyroxine','Supplement timing'],['Simvastatin','Grapefruit'],['Warfarin','Food or drink'],['Methotrexate','High-alert'],['Insulin','High-alert'],['Unknown','coverage incomplete']])assert.ok(has(name,title),name+' '+title);
 assert.ok(has('Paracetamol','Child-specific'));assert.ok(has('Paracetamol','Breastfeeding'));
 assert.ok(safetyContext([{name:'Cetirizine'}],{age:'older',allergies:'',flags:[]}).some(a=>a.title.includes('Older-adult')));
 assert.ok(safetyContext([{name:'Biogesic'}],{...emptySafetyProfile(),allergies:'acetaminophen'}).some(a=>a.title.includes('Reported ingredient allergy')));
 assert.equal(identifyMedicine('Virlix').id,'cetirizine');assert.equal(identifyMedicine('Biogesic').id,'paracetamol');
 assert.equal(combinationReport([{name:'Apixaban'},{name:'Ibuprofen'}]).level,'review');
 assert.equal(combinationReport([{name:'Methotrexate'},{name:'Naproxen'}]).level,'review');
});
test('liquid conversions require explicit concentration and never clear a dose',()=>{
 assert.deepEqual(parseLiquidAmount('5 mL of 120 mg/5 mL'),{kind:'mass',mg:120,liquid:true});
 assert.equal(parseLiquidAmount('5 mL at 2 mg/mL').mg,10);
 for(const x of ['5 mL','120 mg/5 mL','5 teaspoons','5 mL of 120 mg/0 mL','-1 mL of 2 mg/mL'])assert.equal(parseLiquidAmount(x),null);
 assert.equal(reviewDose('Paracetamol','5 mL of 120 mg/5 mL').level,'review');
});
test('rolling intake keeps actual times separate from recording times across midnight',()=>{
 const now=Date.parse('2026-12-15T01:00:00Z');
 const logs={a:{name:'Cetirizine',dose:'10 mg',takenAt:'2026-12-14T23:00:00Z',recorded:'2026-12-15T00:00:00Z'},b:{name:'Virlix',dose:'10 mg',recorded:'2026-12-15T00:30:00Z'},c:{name:'Cetirizine',dose:'10 mg',takenAt:'2026-12-13T23:00:00Z',recorded:'2026-12-15T00:40:00Z'},d:{name:'Cetirizine',dose:'10 mg',recorded:'2026-12-16T00:00:00Z'}};
 const [r]=recentRecordedAmounts(logs,now);assert.equal(r.mg,20);assert.equal(r.confirmedMg,10);assert.equal(r.unconfirmed,1);assert.equal(r.count,2);assert.equal(r.level,'review');assert.match(r.message,/Missing records/);
});

test('upcoming dose review warns when recent records or exact allergy raise concern',()=>{
 const now=Date.parse('2026-12-15T01:00:00Z'),logs={a:{name:'Cetirizine',dose:'10 mg',takenAt:'2026-12-14T23:00:00Z'}};
 assert.equal(reviewUpcomingDose('Virlix','10 mg',1,logs,emptySafetyProfile(),now).title,'Recent amount needs review');
 assert.equal(reviewUpcomingDose('Biogesic','500 mg',1,{}, {...emptySafetyProfile(),allergies:'paracetamol'},now).title,'Reported ingredient allergy');
 assert.equal(reviewUpcomingDose('Cetirizine','10 mg',1,{},emptySafetyProfile(),now).level,'limited');
});

test('every directory name resolves to a complete offline reference guide',()=>{
 const missing=MEDICINES.filter(name=>!identifyMedicine(name));assert.deepEqual(missing,[]);
 assert.equal(MEDICINES.length,93);assert.equal(PROFILES.length,86);
 for(const name of MEDICINES){const p=identifyMedicine(name);assert.ok(p.use&&p.doText&&p.avoid&&p.urgent&&profileSourceUrl(p.sourceId),name)}
 assert.equal(identifyMedicine('Acetylcysteine').id,'acetylcysteine');assert.equal(identifyMedicine('Albuterol').id,'salbutamol');
 assert.ok(profileSourceUrl(identifyMedicine('Ambroxol').sourceId).includes('ema.europa.eu'));
 assert.ok(profileSourceUrl(identifyMedicine('Gliclazide').sourceId).includes('nhs.uk'));
 assert.equal(reviewDose('Digoxin','1 tablet').level,'uncovered');
 assert.equal(combinationReport([{name:'Acyclovir'},{name:'Allopurinol'}]).level,'unchecked');
});
