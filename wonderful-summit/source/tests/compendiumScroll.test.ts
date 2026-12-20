import test from 'node:test';
import assert from 'node:assert/strict';
import {lockCompendiumScroll} from '../src/compendiumScroll.ts';

test('Compendium locks an already-scrolled page, contains touch gestures and restores the page on close',()=>{
 const classes=new Set<string>(),styles=new Map<string,string>();
 const listeners=new Map<string,(event:TouchEvent)=>void>();
 const restored:ScrollToOptions[]=[];
 const inside={},outside={};
 const scroller={
  scrollTop:0,clientHeight:250,scrollHeight:1000,
  contains:(target:unknown)=>target===inside,
 };
 const overlay={
  ownerDocument:{
   documentElement:{
    classList:{add:(name:string)=>classes.add(name),remove:(name:string)=>classes.delete(name)},
    style:{setProperty:(name:string,value:string)=>styles.set(name,value),removeProperty:(name:string)=>styles.delete(name)},
   },
   defaultView:{scrollX:0,scrollY:92,scrollTo:(options:ScrollToOptions)=>restored.push(options)},
  },
  addEventListener:(name:string,handler:(event:TouchEvent)=>void,options:AddEventListenerOptions)=>{
   assert.equal(options.passive,name==='touchstart');
   listeners.set(name,handler);
  },
  removeEventListener:(name:string,handler:(event:TouchEvent)=>void)=>{
   assert.equal(listeners.get(name),handler);
   listeners.delete(name);
  },
 };
 const unlock=lockCompendiumScroll(overlay as unknown as HTMLElement,scroller as unknown as HTMLElement);
 const touch=(type:string,target:object,y:number)=>{
  let prevented=false;
  listeners.get(type)!({target,touches:[{clientY:y}],cancelable:true,preventDefault:()=>{prevented=true;}} as unknown as TouchEvent);
  return prevented;
 };
 assert.ok(classes.has('compendium-open'));
 assert.equal(styles.get('--compendium-page-top'),'-92px');
 // Swiping on the backdrop cannot move the page.
 touch('touchstart',outside,200);
 assert.equal(touch('touchmove',outside,150),true);
 // A fresh swipe inside scrolls normally, even after the backdrop gesture.
 touch('touchstart',inside,200);
 assert.equal(touch('touchmove',inside,150),false);
 scroller.scrollTop=100;
 assert.equal(touch('touchmove',inside,170),false);
 // Outward gestures at both ends are contained.
 scroller.scrollTop=0;
 assert.equal(touch('touchmove',inside,190),true);
 scroller.scrollTop=750;
 assert.equal(touch('touchmove',inside,170),true);
 // The inner scroller remains usable in the opposite direction.
 assert.equal(touch('touchmove',inside,190),false);
 unlock();
 assert.equal(classes.size,0);
 assert.equal(styles.size,0);
 assert.equal(listeners.size,0);
 assert.deepEqual(restored,[{left:0,top:92,behavior:'instant'}]);
});
