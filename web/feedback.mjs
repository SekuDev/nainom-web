// Measured navigation geometry: offset metrics exclude transient press transforms.
export function lensGeometry(dock,tab){if(!dock||!tab||!dock.clientWidth||!tab.offsetWidth)return null;const left=tab.offsetLeft,width=tab.offsetWidth;return {left,width}}
export function alignLens(dock){const tab=dock?.querySelector('.nav.active'),lens=dock?.querySelector('.dock-lens'),geometry=lensGeometry(dock,tab);if(!lens||!geometry)return;const {left,width}=geometry;lens.style.setProperty('--lens-x',left+'px');lens.style.setProperty('--lens-w',width+'px');lens.dataset.aligned='true'}
export function initLens(dock){if(!dock)return;const sync=()=>alignLens(dock);sync();if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(sync);observer.observe(dock);dock.querySelectorAll('.nav').forEach(b=>observer.observe(b))}window.addEventListener('resize',sync,{passive:true});document.fonts?.ready.then(sync).catch(()=>{});document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})}
export function createSensory(preferences,{nav=globalThis.navigator,win=globalThis.window,doc=globalThis.document}={}){
 let context=null,last=0,timer=0,press=null;const Audio=win?.AudioContext||win?.webkitAudioContext;
 function play(kind='tap'){const config=preferences();if(doc?.hidden||(!config.sound&&!config.haptics))return;const now=Date.now();if(now-last<70)return;last=now;
 if(config.haptics&&typeof nav?.vibrate==='function'){try{nav.vibrate(kind==='confirm'?[10,30,12]:kind==='hold'?14:7)}catch{}}
 if(config.sound&&Audio){try{context??=new Audio();if(context.state==='suspended')context.resume().catch(()=>{});if(context.state!=='running')return;const t=context.currentTime,o=context.createOscillator(),g=context.createGain();o.type='sine';o.frequency.setValueAtTime(kind==='confirm'?660:kind==='hold'?310:490,t);o.frequency.exponentialRampToValueAtTime(kind==='confirm'?880:kind==='hold'?220:390,t+.065);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.025,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+.085);o.connect(g);g.connect(context.destination);o.start(t);o.stop(t+.09);o.onended=()=>{o.disconnect();g.disconnect()}}catch{}}
 }
 function clear(){if(timer)win.clearTimeout(timer);timer=0;press=null}
 function bind(root){root.addEventListener('click',e=>{const b=e.target.closest?.('button');if(!b||b.disabled||b.matches('#testSensory,[data-sound],[data-haptics]'))return;play('tap')});
 root.addEventListener('pointerdown',e=>{clear();const b=e.target.closest?.('button');if(!b||b.disabled||!e.isPrimary||e.button!==0||!b.matches('.nav,.quick-action,#openScheduleTools'))return;press={id:e.pointerId,x:e.clientX,y:e.clientY};timer=win.setTimeout(()=>{timer=0;if(press)play('hold')},460)},{passive:true});
 root.addEventListener('pointermove',e=>{if(press&&e.pointerId===press.id&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>9)clear()},{passive:true});for(const event of ['pointerup','pointercancel','scroll'])root.addEventListener(event,clear,{passive:true,capture:true});win.addEventListener('blur',clear);doc.addEventListener('visibilitychange',()=>{if(doc.hidden)clear()})
 }
 return {play,bind,supportText:()=>[Audio?'Sound supported':'Sound unavailable',typeof nav?.vibrate==='function'?'vibration supported':'vibration unavailable'].join(' · ')+'. Device settings may override feedback.'}
}
