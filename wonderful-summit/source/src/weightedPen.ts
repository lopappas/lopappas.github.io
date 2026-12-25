import type {Point,Strokes} from './magic.ts';
import {createBooleanSetting,getLocalStorage} from './booleanSetting.ts';

export const DEFAULT_WEIGHTED_PEN=true;
export const weightedPen=createBooleanSetting('witch-of-wonder-weighted-pen',DEFAULT_WEIGHTED_PEN,getLocalStorage());
export const PEN_MAX_LAG=2.5;
export const PEN_BASE_WIDTH=3.45;
const timestamps=new WeakMap<Point,number>();
const releaseTimes=new WeakMap<Point,number>();
/** Store visual timing out of band so recognition, ink cost and saved strokes are unchanged. */
export function penSample(point:Point,time:number):Point{
 if(Number.isFinite(time))timestamps.set(point,time);
 return point;
}
export function finishPenStroke(stroke:Point[]|undefined,time:number){
 const last=stroke?.at(-1);
 if(last&&Number.isFinite(time))releaseTimes.set(last,time);
}
export function preservePenTiming(source:Point,point:Point){
 const time=timestamps.get(source),release=releaseTimes.get(source);
 if(release!==undefined)releaseTimes.set(point,release);
 return time===undefined?point:penSample(point,time);
}
export type PenPoint=Point&{width:number};
const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
const widthAt=(speed:number)=>speed<=100?4:speed<=300?4-.55*(speed-100)/200:3.45-.65*clamp((speed-300)/350,0,1);
const timeStep=(a:Point,b:Point)=>{const start=timestamps.get(a),end=timestamps.get(b);return clamp(start===undefined||end===undefined?16:end-start,4,64)/1000;};

/** A critically damped virtual pen, with a tightly bounded lag and corner protection. */
export function modelPenStroke(stroke:Point[],active=false,baseWidth=PEN_BASE_WIDTH):PenPoint[]{
 if(!stroke.length)return [];
 if(!stroke.some(p=>timestamps.has(p)))return stroke.map(p=>({...p,width:baseWidth}));
 const scale=baseWidth/PEN_BASE_WIDTH;
 const out:PenPoint[]=[{...stroke[0],width:baseWidth}];
 let vx=0,vy=0,speed=0,width=baseWidth;
 for(let i=1;i<stroke.length;i++){
  const p=stroke[i],last=stroke[i-1],prev=out[i-1],dt=timeStep(last,p),d=distance(last,p);
  if(d===0){out.push({...prev,width});continue;}
  const instant=d/dt;
  speed=i===1?instant:speed+(instant-speed)*(1-Math.exp(-dt/.024));
  width+=(widthAt(speed)*scale-width)*(1-Math.exp(-dt/.018));
  // Corner detection anchors the previous vertex instead of rounding off a sigil.
  if(i>=2){
   const before=stroke[i-2],ax=last.x-before.x,ay=last.y-before.y,bx=p.x-last.x,by=p.y-last.y;
   const denom=Math.hypot(ax,ay)*Math.hypot(bx,by);
   if(denom>0&&(ax*bx+ay*by)/denom<.5){prev.x=last.x;prev.y=last.y;vx=0;vy=0;}
  }
  // Exact critically damped spring step (no integration instability at low frame rates).
  const omega=95,decay=Math.exp(-omega*dt);
  const dx=prev.x-p.x,dy=prev.y-p.y,cx=vx+omega*dx,cy=vy+omega*dy;
  let x=p.x+(dx+cx*dt)*decay,y=p.y+(dy+cy*dt)*decay;
  vx=(vx-omega*cx*dt)*decay;vy=(vy-omega*cy*dt)*decay;
  const lag=Math.hypot(x-p.x,y-p.y);
  if(lag>PEN_MAX_LAG){x=p.x+(x-p.x)*PEN_MAX_LAG/lag;y=p.y+(y-p.y)*PEN_MAX_LAG/lag;}
  // Never extrapolate past the actual input; prevents a rubber-band end or overshoot.
  const forward=(x-p.x)*(p.x-last.x)+(y-p.y)*(p.y-last.y);
  if(forward>0){x=p.x;y=p.y;vx=0;vy=0;}
  out.push({x,y,width});
 }
 if(!active&&out.length>1){
  const last=out.at(-1)!,end=stroke.at(-1)!;
  // Finish at the exact recorded endpoint, with a short, rounded flick taper.
  last.x=end.x;last.y=end.y;
  const lastRaw=stroke.at(-2)!;
  const endSpeed=distance(lastRaw,end)/timeStep(lastRaw,end);
  const releasedAt=releaseTimes.get(end),lastTime=timestamps.get(end);
  const dwell=releasedAt===undefined||lastTime===undefined?0:releasedAt-lastTime;
  const duplicateDwell=distance(lastRaw,end)===0?timeStep(lastRaw,end)*1000:0;
  if(Math.max(dwell,duplicateDwell)<50&&Math.max(speed,endSpeed)>450&&(endSpeed>220||distance(lastRaw,end)===0)){
   let remaining=0;
   for(let i=out.length-1;i>=0;i--){
    if(i<out.length-1)remaining+=distance(out[i],out[i+1]);
    if(remaining>=4)break;
    out[i].width*=1-.15*(1-remaining/4);
   }
  }
 }
 return out;
}

type PenPath=Pick<Path2D,'moveTo'|'lineTo'|'closePath'|'arc'>;
/** A union of rounded discs and tapered segments, filled once to avoid dark seams. */
function outline(path:PenPath,points:PenPoint[],widthScale:number){
 if(points.length<2)return;
 for(let i=0;i<points.length;i++){
  const p=points[i],r=p.width*widthScale/2;
  path.moveTo(p.x+r,p.y);path.arc(p.x,p.y,r,0,Math.PI*2);path.closePath();
  if(i===0)continue;
  const a=points[i-1],length=distance(a,p);
  if(!length)continue;
  const ra=a.width*widthScale/2,nx=-(p.y-a.y)/length,ny=(p.x-a.x)/length;
  // Consistent winding with the discs.
  path.moveTo(a.x-nx*ra,a.y-ny*ra);
  path.lineTo(p.x-nx*r,p.y-ny*r);
  path.lineTo(p.x+nx*r,p.y+ny*r);
  path.lineTo(a.x+nx*ra,a.y+ny*ra);path.closePath();
 }
}
type Entry={length:number;last:Point|undefined;releaseTime?:number;active:boolean;baseWidth:number;points:PenPoint[];scale?:number;path?:Path2D};
/** Reuse completed stroke models and native paths between paint frames. */
export class WeightedPenCache{
 private entries=new WeakMap<Point[],Entry>();
 paint(ctx:CanvasRenderingContext2D,strokes:Strokes,active:Point[]|undefined,widthScale=1,baseWidth=PEN_BASE_WIDTH){
  for(const stroke of strokes){
   let entry=this.entries.get(stroke);
   const isActive=stroke===active,last=stroke.at(-1),releaseTime=last?releaseTimes.get(last):undefined;
   if(!entry||entry.length!==stroke.length||entry.last!==last||entry.releaseTime!==releaseTime||entry.active!==isActive||entry.baseWidth!==baseWidth){
    entry={length:stroke.length,last,releaseTime,active:isActive,baseWidth,points:modelPenStroke(stroke,isActive,baseWidth)};
    this.entries.set(stroke,entry);
   }
   if(entry.points.length<2)continue;
   if(typeof Path2D!=='undefined'){
    if(!entry.path||entry.scale!==widthScale){entry.path=new Path2D();outline(entry.path,entry.points,widthScale);entry.scale=widthScale;}
    ctx.fill(entry.path);
   }else{ctx.beginPath();outline(ctx,entry.points,widthScale);ctx.fill();}
  }
 }
}
