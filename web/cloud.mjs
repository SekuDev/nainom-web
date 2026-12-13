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
