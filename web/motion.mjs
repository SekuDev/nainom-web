// MotionCore Flow: coordinated finite animations. Navigation and data never depend on animation completion.
export function motionAllowed(doc=globalThis.document,media=globalThis.matchMedia){if(!doc||doc.hidden||doc.body?.dataset.motion==='off')return false;try{return typeof media!=='function'||!media.call(doc.defaultView||globalThis,'(prefers-reduced-motion: reduce)').matches}catch{return false}}
export function animateSafe(el,frames,options){if(!el?.animate||!motionAllowed())return null;try{return el.animate(frames,options)}catch{return null}}
const activeEffects=new WeakMap(),running=new Set();
function play(el,frames,options){if(!el)return null;activeEffects.get(el)?.cancel();const result=animateSafe(el,frames,options);if(result){activeEffects.set(el,result);running.add(result);if(result.finished?.then)result.finished.then(()=>running.delete(result),()=>running.delete(result));}return result}
export function cancelVisualMotion(){for(const a of running)a.cancel();running.clear()}
export const FLOW_TIMING=Object.freeze({exit:165,surface:640,heading:440,light:680,dialog:410});
export function routeMotion(target,heading,wash,direction=1){
 if(!target||!motionAllowed())return [];
 const ease='cubic-bezier(.16,.78,.22,1)',animations=[];const lightDevice=(globalThis.navigator?.deviceMemory||8)<=2||(globalThis.navigator?.hardwareConcurrency||8)<=2;
 const add=(el,frames,opts)=>{const animation=play(el,frames,opts);if(animation)animations.push(animation)};
 // Measure the layout before any transform, then animate the surface as a whole.
 const r=wash?target.getBoundingClientRect():null;
 add(target,[{opacity:.36,transform:'translate3d('+((direction<0?-1:1)*12)+'px,12px,0)'},{opacity:.86,transform:'translate3d(0,3px,0)',offset:.43},{opacity:1,transform:'translate3d(0,0,0)'}],{duration:FLOW_TIMING.surface,easing:ease});
 add(heading,[{opacity:.26,translate:'0 5px'},{opacity:1,translate:'0 0'}],{duration:FLOW_TIMING.heading,easing:ease});
 if(wash&&r){const top=Math.max(0,r.top),bottom=Math.min(innerHeight,r.bottom),left=Math.max(0,r.left),right=Math.min(innerWidth,r.right);
 if(right>left&&bottom>top){Object.assign(wash.style,{left:left+'px',top:top+'px',width:(right-left)+'px',height:(bottom-top)+'px'});
 add(wash,[{opacity:lightDevice?.32:.78},{opacity:lightDevice?.22:.60,offset:.36},{opacity:0}],{duration:FLOW_TIMING.light,easing:'ease-out'});
 const beam=wash.querySelector('.route-beam');add(beam,[{transform:'translate3d(0,-100%,0)'},{transform:'translate3d(0,0,0)',offset:.68},{transform:'translate3d(0,18%,0)'}],{duration:FLOW_TIMING.light,easing:ease})}}
 return animations
}
export function feedbackMotion(el,kind){return play(el,[{scale:'1'},{scale:kind==='undo'?'.975':'1.035'},{scale:'1'}],{duration:400,easing:'cubic-bezier(.2,.75,.25,1)'})}
export function initVisualMotion(root=document){
 root.addEventListener('click',event=>{const b=event.target.closest?.('button');if(!b||b.disabled||!motionAllowed()||b.matches('.nav,[data-do=take],.picker-option'))return;const icon=b.querySelector('svg');if(icon)play(icon,[{scale:'1'},{scale:'.86'},{scale:'1'}],{duration:290,easing:'cubic-bezier(.2,.75,.25,1)'})});
 const observer=typeof MutationObserver==='function'?new MutationObserver(records=>{for(const r of records){const dialog=r.target;if(dialog.open&&motionAllowed())play(dialog,dialog.dataset.ascMorph==='true'?[{opacity:.45,translate:'0 15px',scale:'.94'},{opacity:.94,translate:'0 2px',scale:'.99',offset:.62},{opacity:1,translate:'0 0',scale:'1'}]:[{opacity:.46,translate:'0 26px'},{opacity:.9,translate:'0 4px',offset:.55},{opacity:1,translate:'0 0'}],{duration:FLOW_TIMING.dialog,easing:'cubic-bezier(.16,.78,.22,1)'});else activeEffects.get(dialog)?.cancel()}}):null;
 root.querySelectorAll('dialog').forEach(d=>observer?.observe(d,{attributes:true,attributeFilter:['open']}));
 try{const media=window.matchMedia('(prefers-reduced-motion: reduce)');media.addEventListener?.('change',()=>{if(media.matches)cancelVisualMotion()})}catch{}
}
