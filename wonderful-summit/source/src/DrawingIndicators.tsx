import React,{memo,useSyncExternalStore,type ReactNode} from 'react';
import {chargeColor} from './magic';
import type {DrawingPresentation} from './drawingPresentation';
export const InkMeter=memo(function InkMeter({signals,unlimited,capacity=100}:{signals:DrawingPresentation;unlimited:boolean;capacity?:number}){
 const ink=useSyncExternalStore(signals.subscribeInk,signals.getInk),percent=Math.max(0,Math.min(100,ink/capacity*100));
 return <><div className={`ink-track${percent<=25&&!unlimited?' ink-low':''}`} role="meter" aria-label="Brush ink" aria-valuemin={0} aria-valuemax={capacity} aria-valuenow={Math.round(ink)}><i style={{width:`${unlimited?100:percent}%`}}/></div><strong>{unlimited?'∞':Math.ceil(ink)}<small>/{capacity}</small></strong></>;
});
export function DrawingFrame({signals,color,className,children}:{signals:DrawingPresentation;color?:string;className:string;children:ReactNode}){
 const charge=useSyncExternalStore(signals.subscribeCharge,signals.getCharge),tint=chargeColor(charge,color);
 return <div className={`${className}${charge?' charging':''}`} style={{'--charge-color':tint,'--charge-glow':`${tint}66`} as React.CSSProperties}>{children}</div>;
}
export function ChargeTrack({signals,color}:{signals:DrawingPresentation;color?:string}){
 const charge=useSyncExternalStore(signals.subscribeCharge,signals.getCharge),tint=chargeColor(charge,color);
 return <div className="charge-track" style={{background:`conic-gradient(from -90deg, ${tint} ${charge*360}deg, transparent ${charge*360}deg)`}}/>;
}
