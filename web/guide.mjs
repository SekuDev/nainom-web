import {findLabels,PROJECT_URL} from './cloud.mjs';
// Browse shortcuts only, no invented uses, dosing, or brand mappings.
export const MEDICINES=Object.freeze(['Acarbose','Acetaminophen','Acetylcysteine','Acyclovir','Alendronate','Allopurinol','Alprazolam','Ambroxol','Amlodipine','Amoxicillin','Apixaban','Aspirin','Atenolol','Atorvastatin','Azithromycin','Baclofen','Biogesic','Bisacodyl','Bisoprolol','Budesonide','Captopril','Carbamazepine','Carbocisteine','Carvedilol','Cefalexin','Cefixime','Celecoxib','Cetirizine','Chlorpheniramine','Ciprofloxacin','Clarithromycin','Clindamycin','Clopidogrel','Colchicine','Dexamethasone','Diclofenac','Digoxin','Diphenhydramine','Doxycycline','Enalapril','Escitalopram','Esomeprazole','Famotidine','Ferrous fumarate','Ferrous gluconate','Ferrous sulfate','Fluconazole','Fluoxetine','Furosemide','Gabapentin','Gliclazide','Glimepiride','Hydrochlorothiazide','Hydrocortisone','Ibuprofen','Ipratropium','Irbesartan','Iron','Isosorbide mononitrate','Lactulose','Levocetirizine','Levothyroxine','Loperamide','Loratadine','Losartan','Metformin','Methotrexate','Metoclopramide','Metoprolol','Metronidazole','Montelukast','Naproxen','Nifedipine','Omeprazole','Ondansetron','Pantoprazole','Paracetamol','Prednisone','Pregabalin','Propranolol','Rosuvastatin','Salbutamol','Sertraline','Simvastatin','Sitagliptin','Spironolactone','Tamsulosin','Telmisartan','Tramadol','Valsartan','Virlix','Warfarin','Xyzal']);

// Suggestions are names only. Never silently replace a medicine name or infer an ingredient.
const nameKey=value=>String(value||'').trim().toLowerCase();
export function rankMedicineNames(value,names=MEDICINES){
 const q=nameKey(value);if(q.length<2)return [];
 const unique=[...new Map(names.map(n=>[nameKey(n),n])).values()];
 return unique.map(name=>({name,key:nameKey(name)})).filter(x=>x.key.includes(q)).sort((a,b)=>Number(b.key===q)-Number(a.key===q)||Number(b.key.startsWith(q))-Number(a.key.startsWith(q))||a.name.localeCompare(b.name)).map(x=>x.name);
}
export function inlineMedicineCompletion(value,names=MEDICINES){
 const raw=String(value||'');if(raw.length<3||raw!==raw.trim())return '';
 const q=nameKey(raw),matches=rankMedicineNames(raw,names);if(matches.some(n=>nameKey(n)===q))return '';
 const prefixes=matches.filter(n=>nameKey(n).startsWith(q));return prefixes.length===1?prefixes[0]:'';
}
export function attachMedicineSuggestions(input,{names=MEDICINES,identify=()=>null,dropdown=true,onAccept=()=>{}}={}){
 const label=input.closest('label');if(!label)throw Error('Medicine field requires a label');
 const wrap=document.createElement('span');wrap.className='medicine-input-wrap';input.before(wrap);wrap.append(input);
 input.setAttribute('autocomplete','off');input.setAttribute('autocorrect','off');input.setAttribute('spellcheck','false');
 const ghost=document.createElement('span');ghost.className='medicine-input-ghost';ghost.setAttribute('aria-hidden','true');ghost.hidden=true;
 const prefix=document.createElement('span'),suffix=document.createElement('span');prefix.className='medicine-ghost-prefix';ghost.append(prefix,suffix);wrap.append(ghost);
 const menu=document.createElement('div');menu.className='medicine-suggest-list';menu.setAttribute('role','group');menu.setAttribute('aria-label','Suggested medicine names');menu.hidden=true;if(dropdown)label.after(menu);
 const hint=document.createElement('div');hint.className='medicine-completion-hint';hint.hidden=true;const acceptButton=document.createElement('button');acceptButton.type='button';acceptButton.className='medicine-complete-button';hint.append(acceptButton);if(!dropdown)label.after(hint);
 let completion='',composing=false,suppressed=false;
 const active=()=>document.activeElement===input||menu.contains(document.activeElement)||hint.contains(document.activeElement);
 function accept(value){if(!value)return;input.value=value;suppressed=true;input.dispatchEvent(new Event('input',{bubbles:true}));input.focus({preventScroll:true});try{input.setSelectionRange(value.length,value.length)}catch{}refresh();onAccept(value)}
 function keepFocus(e){if(e.isPrimary!==false&&e.button===0)e.preventDefault()}
 function paintGhost(){ghost.hidden=true;const raw=input.value;if(!completion||document.activeElement!==input||composing||input.scrollLeft>0||input.selectionStart!==raw.length||input.selectionEnd!==raw.length)return;
 const style=getComputedStyle(input);ghost.style.fontFamily=style.fontFamily;ghost.style.fontSize=style.fontSize;ghost.style.fontWeight=style.fontWeight;ghost.style.fontStyle=style.fontStyle;ghost.style.letterSpacing=style.letterSpacing;ghost.style.left=(parseFloat(style.borderLeftWidth)+parseFloat(style.paddingLeft))+'px';ghost.style.right=(Math.max(28,parseFloat(style.paddingRight)||0)+parseFloat(style.borderRightWidth))+'px';prefix.textContent=raw;suffix.textContent=completion.slice(raw.length);ghost.hidden=false;}
 function refresh(){const q=nameKey(input.value),matches=rankMedicineNames(input.value,names),exact=matches.some(n=>nameKey(n)===q);completion=!composing&&!suppressed&&active()?inlineMedicineCompletion(input.value,names):'';paintGhost();
 hint.hidden=!completion||dropdown;if(completion)acceptButton.textContent='Use '+completion+' ↗';
 menu.replaceChildren();menu.hidden=!dropdown||!active()||composing||suppressed||exact||!matches.length;if(!menu.hidden){const heading=document.createElement('small');heading.className='medicine-suggest-title';heading.textContent='Choose the name on your label';menu.append(heading);for(const value of matches.slice(0,5)){const b=document.createElement('button');b.type='button';b.className='medicine-suggest-option';b.setAttribute('aria-label',value);const name=document.createElement('strong'),sub=document.createElement('small'),arrow=document.createElement('span');name.textContent=value;sub.textContent=identify(value)?'Offline guide available':'Name only';arrow.textContent='›';arrow.setAttribute('aria-hidden','true');const copy=document.createElement('span');copy.append(name,sub);b.append(copy,arrow);b.addEventListener('pointerdown',keepFocus);b.addEventListener('click',()=>accept(value));menu.append(b)}}}
 // The typed value stays intact until an explicit tap or Right Arrow at the end.
 acceptButton.addEventListener('pointerdown',keepFocus);acceptButton.addEventListener('click',()=>accept(completion));
 input.addEventListener('input',()=>{suppressed=false;refresh()});input.addEventListener('focus',()=>{suppressed=false;refresh()});input.addEventListener('click',paintGhost);input.addEventListener('keyup',paintGhost);input.addEventListener('scroll',paintGhost);
 input.addEventListener('compositionstart',()=>{composing=true;refresh()});input.addEventListener('compositionend',()=>{composing=false;refresh()});
 input.addEventListener('keydown',e=>{if(e.key==='Escape'){suppressed=true;refresh();return}if(e.key==='ArrowRight'&&!e.shiftKey&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.isComposing&&!ghost.hidden&&completion&&input.selectionStart===input.value.length&&input.selectionEnd===input.value.length){e.preventDefault();accept(completion)}});
 function onBlur(e){if(e.relatedTarget===input||menu.contains(e.relatedTarget)||hint.contains(e.relatedTarget))return;ghost.hidden=true;menu.hidden=true;hint.hidden=true;}
 input.addEventListener('focusout',onBlur);menu.addEventListener('focusout',onBlur);hint.addEventListener('focusout',onBlur);
 return {refresh,hide:()=>{suppressed=true;ghost.hidden=true;menu.hidden=true;hint.hidden=true}};
}
const aliases={paracetamol:'Acetaminophen',salbutamol:'Albuterol',cefalexin:'Cephalexin'};
export function lookupName(s){return aliases[s.toLowerCase()]||s}
const groups=[['Serious warnings',['boxed_warning']],['Usually used for',['indications_and_usage','purpose']],['How to take it (official label)',['dosage_and_administration','dosage_forms_and_strengths','instructions_for_use']],['Watch for',['warnings','warnings_and_cautions','adverse_reactions','stop_use','ask_doctor','ask_doctor_or_pharmacist','when_using']],['Avoid / interactions',['contraindications','drug_interactions','do_not_use','food_safety_warning']],['Special precautions',['use_in_specific_populations','pregnancy','pregnancy_or_breast_feeding','nursing_mothers','pediatric_use','geriatric_use','precautions','general_precautions','overdosage']],['Patient information',['spl_medguide','spl_patient_package_insert','patient_medication_information','information_for_patients','storage_and_handling']]];
export function labelSections(row){return groups.map(([title,keys])=>({title,parts:keys.flatMap(key=>[key,key+'_table'].flatMap(k=>Array.isArray(row?.[k])?row[k].filter(x=>typeof x==='string'&&x.trim()).map(text=>({key:k,text})):[]))}))}
export async function getLabel(id,{request=fetch,signal}={}){if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))throw Error('Invalid label');const url=new URL('https://api.fda.gov/drug/label.json');url.searchParams.set('search','set_id:"'+id+'"');url.searchParams.set('limit','1');const response=await request(url.href,{signal:signal||AbortSignal.timeout(15000),credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'});if(!response.ok)throw Error('Label unavailable');const data=await response.json(),row=data.results?.[0];if(row?.set_id?.toLowerCase()!==id.toLowerCase())throw Error('Label mismatch');return {sections:labelSections(row),date:/^\d{8}$/.test(row.effective_time||'')?row.effective_time.replace(/^(\d{4})(\d{2})(\d{2})$/,'$1-$2-$3'):'Not provided'}}
export function initGuide({addSample,getPins=()=>[],togglePin=()=>false,identify=()=>null,openOffline=()=>{}}){const $=s=>document.querySelector(s),list=$('#guideList'),query=$('#guideQuery'),count=$('#guideCount'),sheet=$('#medicineSheet'),title=$('#medicineTitle'),meta=$('#medicineMeta'),details=$('#medicineDetails'),full=$('#fullLabel'),add=$('#guideAdd'),copyLink=$('#copyLabelLink'),copyStatus=$('#labelCopyStatus');let searchSequence=0,detailSequence=0,selected=null,searchRequest=null,detailRequest=null;
function cancelSearch(){searchRequest?.abort();searchRequest=null;$('#guideCancel').hidden=true;list.removeAttribute('aria-busy')}
full.addEventListener('click',e=>{if(!navigator.onLine){e.preventDefault();$('#elySourceScope').textContent='Offline. Reconnect to open the official label, or consult the original leaflet or a pharmacist.'}else $('#elySourceScope').textContent='Opening the external label requires internet access. If unavailable, consult the original leaflet or a pharmacist.'});
function cancelDetail(){detailRequest?.abort();detailRequest=null}
function boundedRequest(){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);return {controller,done:()=>clearTimeout(timer)}}const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
function row(name,sub,fn){const b=make('button',undefined,'medicine-row');b.type='button';const art=make('span',name.trim().slice(0,1).toUpperCase(),'guide-pill');art.setAttribute('aria-hidden','true');const copy=make('span',undefined,'guide-row-copy');copy.append(make('strong',name),make('small',sub));b.append(art,copy,make('span','›','guide-chevron'));b.addEventListener('click',fn);return b}
let browseLimit=12,guideMode='browse';const letter=$('#apexLetter'),reset=$('#apexGuideReset');for(const ch of [...new Set(MEDICINES.map(n=>n[0]))].sort()){const o=make('option',ch);o.value=ch;letter.append(o)}
let savedOnly=false,pinSignature='';
const pins=()=>new Set(getPins().filter(name=>MEDICINES.includes(name)));
const saved=$('#pinnedGuide'),allNames=$('#allGuide');
function bookmark(name,group=null){
 if(!MEDICINES.includes(name))return null;
 const pin=make('button',undefined,'save-guide');
 pin.type='button';pin.dataset.pin=name;
 pin.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4Z"/></svg>';
 const label=make('span');if(!group)pin.append(label);
 function refresh(){
   const selected=pins().has(name);
   pin.setAttribute('aria-pressed',String(selected));
   pin.setAttribute('aria-label',(selected?'Remove saved guide for ':'Save guide for ')+name);
   label.textContent=selected?'Saved':'Save guide';
 }
 refresh();
 pin.addEventListener('click',()=>{
   if(!togglePin(name))return;
   if(!group){refresh();return}
   if(!group.isConnected)([...list.querySelectorAll('[data-pin]')].find(b=>b.dataset.pin===name)||saved).focus({preventScroll:true});
 });
 return pin;
}
function pinRow(name){
 const group=make('div',undefined,'directory-line');
 const profile=identify(name);
 const alt=profile&&nameKey(profile.name)!==nameKey(name)?profile.name:'';
 const item=row(name,profile?(alt?'See '+alt:'Offline summary'):'Name only · guide not ready',()=>openOffline(name));
 if(profile&&!alt)item.classList.add('simple-name');
 const pin=bookmark(name,group);
 group.append(item,pin);return group;
}
function browseRows(){
 const chosen=pins(),q=query.value.trim().toLowerCase();
 pinSignature=JSON.stringify([...chosen]);
 allNames.setAttribute('aria-pressed',String(!savedOnly));saved.setAttribute('aria-pressed',String(savedOnly));
 saved.querySelector('span').textContent='Saved'+(chosen.size?' ('+chosen.size+')':'');
 const matches=MEDICINES.filter(n=>(!savedOnly||chosen.has(n))&&(!letter.value||n.startsWith(letter.value))&&
   (n.toLowerCase().includes(q)||lookupName(n).toLowerCase().includes(q)))
   .sort((a,b)=>q?Number(b.toLowerCase()===q)-Number(a.toLowerCase()===q)||Number(b.toLowerCase().startsWith(q))-Number(a.toLowerCase().startsWith(q))||a.localeCompare(b):0);
 const visible=matches.slice(0,browseLimit);
 list.replaceChildren(...visible.map(n=>pinRow(n)));
 const summaries=matches.filter(n=>identify(n)).length;
 count.textContent=matches.length+' '+(matches.length===1?'medicine':'medicines')+' · '+summaries+' '+(summaries===1?'summary':'summaries');
 $('#guidePageStatus').textContent=matches.length?'Showing '+visible.length+' of '+matches.length:'';
 $('#guideMore').hidden=visible.length>=matches.length;
 if(!matches.length)list.append(make('p',savedOnly&&!chosen.size?'Tap a bookmark beside a name in All names to save the guide on this device.':savedOnly?'No saved names match. Try All names.':'No matching browse names. Check the active ingredient or ask a pharmacist.'));
}
for(const b of [saved,allNames])b.addEventListener('click',()=>{
 savedOnly=b===saved;query.value='';letter.value='';browse();searchSuggestions.hide();
});
function browse(){cancelSearch();++searchSequence;guideMode='browse';letter.disabled=false;reset.hidden=true;$('#guideOnline').disabled=false;browseLimit=12;browseRows()}
letter.addEventListener('change',browse);reset.addEventListener('click',()=>{query.value='';letter.value='';browse();query.focus()});
$('#guideMore').addEventListener('click',()=>{browseLimit+=12;browseRows()});$('#guideCancel').addEventListener('click',()=>{browse();count.textContent='Search cancelled. Browse names or search again.';query.focus()});
async function search(name){const q=name.trim();if(q.length<2){browse();count.textContent='Enter at least 2 letters.';return}cancelSearch();guideMode='online';savedOnly=false;allNames.setAttribute('aria-pressed','false');saved.setAttribute('aria-pressed','false');letter.disabled=true;reset.hidden=false;const n=++searchSequence,request=boundedRequest();searchRequest=request.controller;$('#guideOnline').disabled=true;$('#guideCancel').hidden=false;list.setAttribute('aria-busy','true');count.textContent='Searching official labels…';$('#guideMore').hidden=true;$('#guidePageStatus').textContent='';list.replaceChildren();try{const rows=await findLabels(lookupName(q),{signal:request.controller.signal});if(n!==searchSequence)return;count.textContent=rows.length+' matching US labels';for(const r of rows)list.append(row(r.brand,[r.generic,r.manufacturer,r.route].filter(Boolean).join(' · '),()=>show(r)));if(!rows.length)list.append(make('p','No US label found. Check the Philippine FDA registry or ask a pharmacist.'))}catch{if(n===searchSequence){count.textContent='Search unavailable. Try again.';const fallback=make('div',undefined,'ely-guide-fallback'),link=make('a','Open Philippine FDA registry ↗');link.href='https://verification.fda.gov.ph/';link.target='_blank';link.rel='noopener noreferrer';fallback.append(make('p','You can still browse medicine names or use the official registry.'),link);list.append(fallback)}}finally{request.done();if(n===searchSequence){searchRequest=null;$('#guideOnline').disabled=false;$('#guideCancel').hidden=true;list.removeAttribute('aria-busy')}}}
const reader=$('#medicineReader'),find=$('#apexLabelFind'),next=$('#apexLabelNext'),matchStatus=$('#apexLabelMatches');let labelMatches=[],matchIndex=-1;
function updateReaderProgress(){const max=reader.scrollHeight-reader.clientHeight;$('#apexReaderProgress').style.transform='scaleX('+(max>0?Math.max(0,Math.min(1,reader.scrollTop/max)):0)+')'}
reader.addEventListener('scroll',updateReaderProgress,{passive:true});
function moveMatch(){if(!labelMatches.length)return;matchIndex=(matchIndex+1)%labelMatches.length;const el=labelMatches[matchIndex];reader.scrollTop+=el.getBoundingClientRect().top-reader.getBoundingClientRect().top-8;matchStatus.textContent=(matchIndex+1)+' of '+labelMatches.length+' matching passages'}
function findPassages(){const q=find.value.trim().toLocaleLowerCase();labelMatches=q?[...details.querySelectorAll('.label-text')].filter(p=>p.textContent.toLocaleLowerCase().includes(q)):[];matchIndex=-1;next.disabled=!labelMatches.length;matchStatus.textContent=q?(labelMatches.length?labelMatches.length+' matching passages':'No matching passages'):'';if(labelMatches.length)moveMatch()}
find.addEventListener('input',findPassages);next.addEventListener('click',moveMatch);$('#apexReaderTop').addEventListener('click',()=>{reader.scrollTop=0});
async function show(r){find.value='';find.disabled=true;findPassages();cancelDetail();const n=++detailSequence,request=boundedRequest();detailRequest=request.controller;selected=null;title.textContent=r.brand;meta.textContent=[r.generic,r.manufacturer,r.route,'US product label'].filter(Boolean).join(' · ');details.replaceChildren(make('p','Loading the exact product label…'));full.href=r.url;full.hidden=false;copyLink.hidden=false;copyStatus.textContent='';add.hidden=true;if(!sheet.open)sheet.showModal();$('#medicineReader').scrollTop=0;try{const data=await getLabel(r.id,{signal:request.controller.signal});if(n!==detailSequence||!sheet.open)return;details.replaceChildren();meta.textContent+=' · Updated '+data.date;details.append(make('p','Check the product, strength and manufacturer on the full label. Follow your prescription. This is reference information, not a personal dosing recommendation.','guide-foot'));const sectionNav=make('nav',undefined,'label-section-nav');sectionNav.setAttribute('aria-label','Label sections');details.append(sectionNav);for(const group of data.sections){if(!group.parts.length&&group.title==='Serious warnings')continue;const box=make('section',undefined,'label-section');const heading=make('h3',group.title);heading.tabIndex=-1;box.append(heading);if(group.title==='Serious warnings')box.classList.add('boxed-label');if(!group.parts.length)box.append(make('p','Not provided in this API record. Check the full label.'));else for(const part of group.parts){const p=make('p',part.text);p.className='label-text';box.append(p)}details.append(box);const jump=make('button',group.title);jump.type='button';jump.addEventListener('click',()=>{const reader=$('#medicineReader');reader.scrollTop+=box.getBoundingClientRect().top-reader.getBoundingClientRect().top-8;heading.focus({preventScroll:true});});sectionNav.append(jump)}selected=r;add.hidden=false;find.disabled=false;updateReaderProgress();const bookmark=make('button','Save official label link');bookmark.type='button';bookmark.addEventListener('click',()=>document.dispatchEvent(new CustomEvent('nainom:bookmark',{detail:{id:r.id,title:r.brand,generic:r.generic,manufacturer:r.manufacturer,route:r.route}})));details.prepend(bookmark)}catch{if(n===detailSequence&&sheet.open)details.replaceChildren(make('p','Details could not be loaded. Read the full label directly. Missing information does not mean a medicine is safe.'))}finally{request.done();if(n===detailSequence)detailRequest=null}}
const searchSuggestions=attachMedicineSuggestions(query,{identify,dropdown:false});document.addEventListener('nainom:routechange',event=>{if(event.detail?.id!=='explore'){searchSuggestions.hide();if(searchRequest)browse()}});query.addEventListener('input',e=>{if(!e.isTrusted&&document.activeElement!==query)savedOnly=false;letter.value='';browse()});query.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();browse()}});$('#guideOnline').addEventListener('click',()=>search(query.value));sheet.addEventListener('close',()=>{if(sheet.open)return;find.value='';find.disabled=true;findPassages();cancelDetail();++detailSequence;selected=null;copyStatus.textContent='';copyLink.hidden=true;full.hidden=true;full.removeAttribute('href');add.hidden=true;details.replaceChildren();meta.textContent='';title.textContent='Medicine information'});copyLink.addEventListener('click',async()=>{const token=detailSequence;if(!sheet.open||full.hidden)return;try{await navigator.clipboard.writeText(full.href);if(token===detailSequence&&sheet.open)copyStatus.textContent='Official label link copied.'}catch{if(token===detailSequence&&sheet.open)copyStatus.textContent='Copy unavailable. Open the full label link instead.'}});add.addEventListener('click',()=>{if(!selected)return;const name=selected.generic||selected.brand;sheet.close();addSample(name)});browse();
 return {bookmark,refreshPins(){if(guideMode==='browse'&&JSON.stringify([...pins()])!==pinSignature)browseRows()}};
}
