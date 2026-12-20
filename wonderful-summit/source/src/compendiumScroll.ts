/** Lock the page behind the portal while preserving native journal scrolling. */
export function lockCompendiumScroll(overlay:HTMLElement,scroller:HTMLElement){
 const html=overlay.ownerDocument.documentElement;
 const window=overlay.ownerDocument.defaultView!;
 const x=window.scrollX,y=window.scrollY;
 html.style.setProperty('--compendium-page-top',`${-y}px`);
 html.style.setProperty('--compendium-page-left',`${-x}px`);
 html.classList.add('compendium-open');
 // Safari can hand a gesture to the page when a nested scroller reaches its
 // boundary. Cancel only those moves, leaving native scrolling inside intact.
 let previousY=0;
 let startedInside=false;
 const start=(event:TouchEvent)=>{
  if(event.touches.length!==1)return;
  previousY=event.touches[0].clientY;
  startedInside=scroller.contains(event.target as Node);
 };
 const move=(event:TouchEvent)=>{
  if(event.touches.length!==1||!event.cancelable)return;
  const y=event.touches[0].clientY;
  const delta=y-previousY;
  previousY=y;
  const atTop=scroller.scrollTop<=0;
  const atBottom=scroller.scrollTop+scroller.clientHeight>=scroller.scrollHeight-1;
  if(!startedInside||(delta>0&&atTop)||(delta<0&&atBottom))event.preventDefault();
 };
 overlay.addEventListener('touchstart',start,{passive:true});
 overlay.addEventListener('touchmove',move,{passive:false});
 return()=>{
  overlay.removeEventListener('touchstart',start);
  overlay.removeEventListener('touchmove',move);
  html.classList.remove('compendium-open');
  html.style.removeProperty('--compendium-page-top');
  html.style.removeProperty('--compendium-page-left');
  window.scrollTo({left:x,top:y,behavior:'instant'});
 };
}
