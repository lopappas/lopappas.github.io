import type {Point,Strokes} from './magic.ts';

// A pointer-down is only a candidate stroke until it moves beyond tap jitter.
export const STROKE_START_DISTANCE=3;
/** Keep the opening samples separate from the drawing until the tap filter passes. */
export function bufferStrokePoint(pending:Point[],point:Point){
 const start=pending[0],last=pending.at(-1)!;
 if(point.x!==last.x||point.y!==last.y)pending.push(point);
 return Math.hypot(point.x-start.x,point.y-start.y)>=STROKE_START_DISTANCE;
}

export function drawableStrokes(strokes:Strokes):Strokes{
 return strokes.filter(stroke=>stroke.length>1&&stroke.some(point=>point.x!==stroke[0].x||point.y!==stroke[0].y));
}
