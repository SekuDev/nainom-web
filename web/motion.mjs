// MotionCore / Atelier: short, interruptible effects. Never hide application content.
export function motionAllowed(doc=globalThis.document,media=globalThis.matchMedia){if(!doc||doc.hidden||doc.body?.dataset.motion==='off')return false;try{return typeof media!=='function'||!media.call(doc.defaultView||globalThis,'(prefers-reduced-motion: reduce)').matches}catch{return false}}
export function animateSafe(el,frames,options){if(!el?.animate||!motionAllowed())return null;try{return el.animate(frames,options)}catch{return null}}
const activeEffects=new WeakMap();
function play(el,frames,options){if(!el)return null;activeEffects.get(el)?.cancel();const result=animateSafe(el,frames,options);if(result)activeEffects.set(el,result);return result}
// One continuous page surface; no independent card translations or layout changes.
export function routeMotion(target,heading,wash){
 if(!target||!motionAllowed())return [];
 const ease='cubic-bezier(.16,.78,.22,1)',animations=[];
 const add=(el,frames,opts)=>{const animation=play(el,frames,opts);if(animation)animations.push(animation)};
 add(target,[{opacity:.62,transform:'translate3d(0,7px,0)'},{opacity:1,transform:'translate3d(0,0,0)'}],{duration:490,easing:ease});
 add(heading,[{opacity:.7},{opacity:1}],{duration:350,easing:ease});
 if(wash){const r=target.getBoundingClientRect(),top=Math.max(0,r.top),bottom=Math.min(innerHeight,r.bottom);
 if(r.width>0&&bottom>top){Object.assign(wash.style,{left:Math.max(0,r.left)+'px',top:top+'px',width:Math.min(r.width,innerWidth-Math.max(0,r.left))+'px',height:(bottom-top)+'px'});
 add(wash,[{opacity:.38,transform:'scaleY(.08)'},{opacity:.2,transform:'scaleY(.72)',offset:.55},{opacity:0,transform:'scaleY(1)'}],{duration:520,easing:ease})}}
 return animations
}
export function feedbackMotion(el,kind){return play(el,[{scale:'1'},{scale:kind==='undo'?'.96':'1.045'},{scale:'1'}],{duration:330,easing:'cubic-bezier(.2,.75,.25,1)'})}
export function initVisualMotion(root=document){
 root.addEventListener('click',event=>{const b=event.target.closest?.('button');if(!b||b.disabled||!motionAllowed()||b.matches('.nav,[data-do=take]'))return;const icon=b.querySelector('svg');if(icon)play(icon,[{scale:'1'},{scale:'.9'},{scale:'1'}],{duration:230,easing:'ease-out'})});
 const observer=typeof MutationObserver==='function'?new MutationObserver(records=>{for(const r of records){const dialog=r.target;if(dialog.open&&motionAllowed())play(dialog,[{translate:'0 16px'},{translate:'0 0'}],{duration:300,easing:'cubic-bezier(.18,.8,.25,1)'})}}):null;
 root.querySelectorAll('dialog').forEach(d=>observer?.observe(d,{attributes:true,attributeFilter:['open']}));
}
