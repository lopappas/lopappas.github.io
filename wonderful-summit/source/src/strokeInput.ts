import type {Point,Strokes} from './magic.ts';

// A pointer-down is only a candidate stroke until it moves beyond tap jitter.
export const STROKE_START_DISTANCE=3;
export function beginStroke(strokes:Strokes,start:Point,point:Point){
 if(Math.hypot(point.x-start.x,point.y-start.y)<STROKE_START_DISTANCE)return false;
 strokes.push([start]);
 return true;
}

export function drawableStrokes(strokes:Strokes):Strokes{
 return strokes.filter(stroke=>stroke.length>1&&stroke.some(point=>point.x!==stroke[0].x||point.y!==stroke[0].y));
}
