export const ENDING_SCROLL_DELAY=5000;
export const ENDING_SCROLL_STEP_MS=50;

/** Advance one pixel, reversing smoothly at either end rather than jumping back. */
export function nextEndingScroll(position:number,max:number,direction:1|-1){
 if(max<=0)return {position:0,direction:1 as const};
 const current=Math.max(0,Math.min(max,position));
 const nextDirection=current>=max?-1:current<=0?1:direction;
 const next=Math.max(0,Math.min(max,current+nextDirection));
 return {position:next,direction:(next>=max?-1:next<=0?1:nextDirection) as 1|-1};
}

export function attachEndingGalleryScroll(row:HTMLElement){
 const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
 let timer:number|undefined, direction:1|-1=1, held=false, lastAuto:number|null=null;
 const maxScroll=()=>Math.max(0,row.scrollWidth-row.clientWidth);
 const clear=()=>{if(timer!==undefined){window.clearTimeout(timer);timer=undefined;}};
 const canScroll=()=>!held&&!document.hidden&&!reducedMotion.matches&&maxScroll()>0;
 const schedule=(delay=ENDING_SCROLL_DELAY)=>{
  clear();
  if(canScroll())timer=window.setTimeout(step,delay);
 };
 function step(){
  timer=undefined;
  if(!canScroll())return;
  const next=nextEndingScroll(row.scrollLeft,maxScroll(),direction);
  direction=next.direction;
  row.scrollLeft=next.position;
  lastAuto=row.scrollLeft;
  schedule(ENDING_SCROLL_STEP_MS);
 }
 const pause=()=>schedule();
 const press=()=>{held=true;clear();};
 const release=()=>{if(held){held=false;schedule();}};
 const onScroll=()=>{
  if(lastAuto!==null&&Math.abs(row.scrollLeft-lastAuto)<.5)return;
  lastAuto=null;
  schedule();
 };
 const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(pause):null;
 observer?.observe(row);
 window.addEventListener('resize',pause);
 row.addEventListener('pointerdown',press);
 window.addEventListener('pointerup',release);
 window.addEventListener('pointercancel',release);
 row.addEventListener('wheel',pause,{passive:true});
 row.addEventListener('focusin',pause);
 row.addEventListener('keydown',pause);
 row.addEventListener('scroll',onScroll,{passive:true});
 document.addEventListener('visibilitychange',pause);
 reducedMotion.addEventListener('change',pause);
 schedule();
 return ()=>{
  clear();
  observer?.disconnect();
  window.removeEventListener('resize',pause);
  row.removeEventListener('pointerdown',press);
  window.removeEventListener('pointerup',release);
  window.removeEventListener('pointercancel',release);
  row.removeEventListener('wheel',pause);
  row.removeEventListener('focusin',pause);
  row.removeEventListener('keydown',pause);
  row.removeEventListener('scroll',onScroll);
  document.removeEventListener('visibilitychange',pause);
  reducedMotion.removeEventListener('change',pause);
 };
}
