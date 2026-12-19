// MotionCore Flow: coordinated finite animations. Navigation and data never depend on animation completion.
export function motionAllowed(doc=globalThis.document,media=globalThis.matchMedia){if(!doc||doc.hidden||doc.body?.dataset.motion==='off')return false;try{return typeof media!=='function'||!media.call(doc.defaultView||globalThis,'(prefers-reduced-motion: reduce)').matches}catch{return false}}
export function animateSafe(el,frames,options){if(!el?.animate||!motionAllowed())return null;try{return el.animate(frames,options)}catch{return null}}
const activeEffects=new WeakMap(),running=new Set();
function play(el,frames,options){if(!el)return null;activeEffects.get(el)?.cancel();const result=animateSafe(el,frames,options);if(result){activeEffects.set(el,result);running.add(result);if(result.finished?.then)result.finished.then(()=>running.delete(result),()=>running.delete(result));}return result}
export function cancelVisualMotion(){for(const a of running)a.cancel();running.clear()}
export const FLOW_TIMING=Object.freeze({exit:95,surface:610,heading:340,dialog:340});
// Keep route surfaces fully opaque; motion is spatial, not a luminance effect.
export function routeMotion(target,heading){
 if(!target||!motionAllowed())return [];
 const ease='cubic-bezier(.16,.78,.22,1)',animations=[];
 const add=(el,frames,opts)=>{const animation=play(el,frames,opts);if(animation)animations.push(animation)};
 add(target,[{opacity:1,transform:'translate3d(0,10px,0)'},{opacity:1,transform:'translate3d(0,1px,0)',offset:.43},{opacity:1,transform:'translate3d(0,0,0)'}],{duration:FLOW_TIMING.surface,easing:ease});
 add(heading,[{opacity:1,translate:'0 5px'},{opacity:1,translate:'0 0'}],{duration:FLOW_TIMING.heading,easing:ease});
 return animations
}
export function feedbackMotion(el,kind){return play(el,[{scale:'1'},{scale:kind==='undo'?'.975':'1.035'},{scale:'1'}],{duration:400,easing:'cubic-bezier(.2,.75,.25,1)'})}
export function initVisualMotion(root=document){
 root.addEventListener('click',event=>{const b=event.target.closest?.('button');if(!b||b.disabled||!motionAllowed()||b.matches('.nav,[data-do=take],.picker-option'))return;const art=b.querySelector('.sculpt');if(art)play(art,[{scale:'1',rotate:'0deg'},{scale:'.92',rotate:'-4deg',offset:.22},{scale:'1.06',rotate:'2deg',offset:.58},{scale:'1',rotate:'0deg'}],{duration:410,easing:'ease-out'});const icon=b.querySelector('svg');if(icon)play(icon,[{scale:'1'},{scale:'1.04 .89',offset:.18},{scale:'.98 1.06',offset:.53},{scale:'1'}],{duration:310,easing:'ease-out'})});
 const observer=typeof MutationObserver==='function'?new MutationObserver(records=>{for(const r of records){const dialog=r.target;if(dialog.open&&motionAllowed())play(dialog,dialog.dataset.ascMorph==='true'?[{opacity:1,translate:'0 15px',scale:'.94'},{opacity:1,translate:'0 2px',scale:'.99',offset:.62},{opacity:1,translate:'0 0',scale:'1'}]:[{opacity:1,translate:'0 26px'},{opacity:1,translate:'0 4px',offset:.55},{opacity:1,translate:'0 0'}],{duration:FLOW_TIMING.dialog,easing:'cubic-bezier(.16,.78,.22,1)'});else activeEffects.get(dialog)?.cancel()}}):null;
 root.querySelectorAll('dialog').forEach(d=>observer?.observe(d,{attributes:true,attributeFilter:['open']}));
 // The tab icon lifts and settles. Its label and focus target stay still.
 const iconObserver=typeof MutationObserver==='function'?new MutationObserver(records=>{for(const {target} of records){if(target.getAttribute('aria-current')!=='page'||!motionAllowed())continue;const icon=target.querySelector('svg');if(icon)play(icon,[
  {translate:'0 0',scale:'1'}, {translate:'0 1px',scale:'1.04 .92',offset:.14},
  {translate:'0 -3px',scale:'.98 1.06',offset:.46}, {translate:'0 .5px',scale:'1.015 .99',offset:.78},
  {translate:'0 0',scale:'1'}
 ],{duration:350,easing:'ease-out'})}}):null;
 root.querySelectorAll('.nav').forEach(nav=>iconObserver?.observe(nav,{attributes:true,attributeFilter:['aria-current']}));
 // Decorative overlapping orbits are composited as a group; route surfaces stay opaque.
 const headerArt=root.querySelector('.app-header-orbit');if(headerArt&&motionAllowed())play(headerArt,[{opacity:.45},{opacity:1}],{duration:260,easing:'ease-out'});

 try{const media=window.matchMedia('(prefers-reduced-motion: reduce)');media.addEventListener?.('change',()=>{if(media.matches)cancelVisualMotion()})}catch{}
}
