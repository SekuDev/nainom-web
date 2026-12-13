// Only the Supabase public client credentials are included. No privileged secrets.
export const PROJECT_URL='https://eiqluawnfmmqffkkqifa.supabase.co';
const PUBLISHABLE_KEY='sb_publishable_qmP1WC5or821TFBQcuauDA_HqyvZ_ix';
// Explicit user-triggered diagnostic. No local records, account info, or health data are sent.
export async function checkCloud({request=fetch,signal}={}){
 const response=await request(PROJECT_URL+'/rest/v1/rpc/nainom_preview_status',{
  method:'POST',headers:{apikey:PUBLISHABLE_KEY,'Content-Type':'application/json'},
  body:'{}',cache:'no-store',credentials:'omit',signal
 });
 if(!response.ok)throw new Error('Cloud diagnostic HTTP '+response.status);
 const data=await response.json();
 if(data?.ready!==true||data?.scope!=='fictional-preview')throw new Error('Unexpected diagnostic response');
 return true;
}

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function demoPayload(value){if(!value||!['day','night'].includes(value.theme)||!['on','off'].includes(value.motion)||!['morning','midday','evening'].every(k=>typeof value[k]==='boolean'))throw new Error('Invalid sample');return {theme:value.theme,motion:value.motion,morning:value.morning,midday:value.midday,evening:value.evening}}
export function createPreviewClient({request=fetch,clock=()=>Date.now(),random=()=>crypto.randomUUID()}={}){
 let session=null;
 const send=async(path,{method='GET',body,token,prefer}={})=>{const h={apikey:PUBLISHABLE_KEY,Accept:'application/json'};if(body!==undefined)h['Content-Type']='application/json';if(token)h.Authorization='Bearer '+token;if(prefer)h.Prefer=prefer;const r=await request(PROJECT_URL+path,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(15000)});if(!r.ok){const e=new Error('Request failed');e.status=r.status;throw e}return r.status===204?null:r.json()};
 const current=()=>{if(!session||clock()>=session.expires){session=null;throw new Error('Sign in again')}return session};
 const rowPath=s=>'/rest/v1/nainom_demo_sync?user_id=eq.'+s.id;
 const columns='theme,motion,morning,midday,evening,revision';
 function readRow(row){if(!row||!UUID.test(row.revision))throw new Error('Invalid cloud sample');return {...demoPayload(row),revision:row.revision}}
 return {
 async signIn(email,password){session=null;const r=await send('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});if(typeof r?.access_token!=='string'||!UUID.test(r?.user?.id||'')||!Number.isFinite(r.expires_in)||r.expires_in<=0)throw new Error('Invalid session');session={token:r.access_token,id:r.user.id,expires:clock()+r.expires_in*1000};return true},
 signedIn(){return !!session&&clock()<session.expires},
 async signOut(){const s=session;session=null;if(s)await send('/auth/v1/logout?scope=local',{method:'POST',token:s.token})},
 async load(){const s=current(),r=await send(rowPath(s)+'&select='+columns,{token:s.token});if(!Array.isArray(r)||r.length>1)throw new Error('Unexpected result');return r.length?readRow(r[0]):null},
 async save(value,expected){const s=current(),revision=random();if(!UUID.test(revision)||!(expected===null||UUID.test(expected)))throw new Error('Invalid revision');const data={...demoPayload(value),revision};let r;if(expected===null){r=await send('/rest/v1/nainom_demo_sync?select='+columns,{method:'POST',token:s.token,prefer:'return=representation',body:{user_id:s.id,...data}})}else{r=await send(rowPath(s)+'&revision=eq.'+expected+'&select='+columns,{method:'PATCH',token:s.token,prefer:'return=representation',body:data})}if(!Array.isArray(r)||r.length!==1){const e=new Error('Cloud copy changed');e.status=409;throw e}return readRow(r[0])},
 async remove(expected){const s=current();if(!UUID.test(expected||''))throw new Error('Load your sample first');const r=await send(rowPath(s)+'&revision=eq.'+expected+'&select=revision',{method:'DELETE',token:s.token,prefer:'return=representation'});if(!Array.isArray(r)||r.length!==1){const e=new Error('Cloud copy changed');e.status=409;throw e}}
 }
}
export async function findLabels(input,{request=fetch,signal}={}){
 const q=input.trim().replace(/ +/g,' ');if(!/^[A-Za-z0-9][A-Za-z0-9 .-]{1,69}$/.test(q))throw new Error('Enter a medicine name, not personal details.');
 const url=new URL('https://api.fda.gov/drug/label.json');url.searchParams.set('search','(openfda.brand_name:"'+q+'" OR openfda.generic_name:"'+q+'")');url.searchParams.set('limit','8');
 const response=await request(url.href,{signal:signal||AbortSignal.timeout(15000),credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'});
 if(response.status===404){const body=await response.json();if(body?.error?.code==='NOT_FOUND')return [];throw new Error('Source unavailable')}
 if(!response.ok)throw new Error('Source unavailable');const body=await response.json();if(!Array.isArray(body.results))throw new Error('Invalid source response');
 const out=[],seen=new Set(),str=v=>Array.isArray(v)?v.filter(x=>typeof x==='string').slice(0,3).join(', ').slice(0,220):'';
 for(const r of body.results.slice(0,8)){if(!UUID.test(r?.set_id||'')||seen.has(r.set_id))continue;const f=r.openfda||{},brand=str(f.brand_name),generic=str(f.generic_name);if(!brand&&!generic)continue;seen.add(r.set_id);out.push({id:r.set_id,brand:brand||generic,generic,manufacturer:str(f.manufacturer_name),route:str(f.route),date:/^\d{8}$/.test(r.effective_time||'')?r.effective_time.replace(/^(\d{4})(\d{2})(\d{2})$/,'$1-$2-$3'):'Not provided',url:'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid='+r.set_id})}return out;
}
