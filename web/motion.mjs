// MotionCore / Atelier: short, interruptible effects. Never hide application content.
export function motionAllowed(doc=globalThis.document,media=globalThis.matchMedia){if(!doc||doc.hidden||doc.body?.dataset.motion==='off')return false;try{return typeof media!=='function'||!media.call(doc.defaultView||globalThis,'(prefers-reduced-motion: reduce)').matches}catch{return false}}
export function animateSafe(el,frames,options){if(!el?.animate||!motionAllowed())return null;try{return el.animate(frames,options)}catch{return null}}
const activeEffects=new WeakMap();
function play(el,frames,options){if(!el)return null;activeEffects.get(el)?.cancel();const result=animateSafe(el,frames,options);if(result)activeEffects.set(el,result);return result}
export function routeMotion(target,heading){if(!target||!motionAllowed())return [];const blocks=[...target.children].filter(e=>!e.hidden&&e.getBoundingClientRect().height>0&&e.getBoundingClientRect().top<innerHeight+60).slice(0,5);return [play(heading,[{translate:'0 8px'},{translate:'0 0'}],{duration:290,easing:'cubic-bezier(.18,.83,.24,1)'}),...blocks.map((el,i)=>play(el,[{translate:'0 10px'},{translate:'0 0'}],{duration:330,delay:Math.min(i*24,96),easing:'cubic-bezier(.18,.83,.24,1)'}))].filter(Boolean)}
export function feedbackMotion(el,kind){return play(el,[{scale:'1'},{scale:kind==='undo'?'.96':'1.045'},{scale:'1'}],{duration:330,easing:'cubic-bezier(.2,.75,.25,1)'})}
export function initVisualMotion(root=document){
 root.addEventListener('click',event=>{const b=event.target.closest?.('button');if(!b||b.disabled||!motionAllowed()||b.matches('.nav,[data-do=take]'))return;const icon=b.querySelector('svg');if(icon)play(icon,[{scale:'1'},{scale:'.9'},{scale:'1'}],{duration:230,easing:'ease-out'})});
 const observer=typeof MutationObserver==='function'?new MutationObserver(records=>{for(const r of records){const dialog=r.target;if(dialog.open&&motionAllowed())play(dialog,[{translate:'0 16px'},{translate:'0 0'}],{duration:300,easing:'cubic-bezier(.18,.8,.25,1)'})}}):null;
 root.querySelectorAll('dialog').forEach(d=>observer?.observe(d,{attributes:true,attributeFilter:['open']}));
}
