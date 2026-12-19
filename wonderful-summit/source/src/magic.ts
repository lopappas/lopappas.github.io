import {drawableStrokes} from './strokeInput.ts';
import {CARVE_UPGRADE_DAMAGE,carveStats} from './carve.ts';
import {balanceQuality,MIN_CAST_QUALITY,starterDamage} from './quality.ts';
import {ERUPTION_DAMAGE_MULTIPLIER,UPGRADED_ERUPTION_DAMAGE_MULTIPLIER} from './eruption.ts';
import {guardianStats,guardianUpgradeDamageBonus,isGuardianSpell,type GuardianSpell} from './guardian.ts';
import type {SpellRarity} from './rarity.ts';
export type Point = {x:number;y:number};
export type Strokes = Point[][];
export type Element = 'Water'|'Fire'|'Nature'|'Ancient';
export const ELEMENT_COLORS={Water:'#69c2d6',Fire:'#f0a068',Nature:'#9bbe72',Ancient:'#8b9099'} as const;
export type SpellId = GuardianSpell|'torrent'|'water'|'fire'|'nature'|'wave'|'bolt'|'leaf'|'chronos'|'ender'|'firestorm'|'eruption'|'tidalcrest'|'bog'|'flameBlade'|'puddleGuard'|'thistleBush'|'alchemize'|'sneakyVine'|'toxicTwig'|'constellation'|'carve';
export const SPELL_SHAPE_CATEGORIES={
 A:'Continuous, flowing shapes',
 B:'Single-stroke geometric shapes',
 C:'Connected or intersecting strokes',
 D:'Separate or nested components',
} as const;
export type SpellShapeCategory=keyof typeof SPELL_SHAPE_CATEGORIES;
export type Spell = {id:SpellId;category:SpellShapeCategory;rarity:SpellRarity;name:string;element:Element;color:string;description:string;path:string;strokes:Strokes;developerOnly?:boolean;upgradable?:boolean};
const curve = (start:Point, a:Point,b:Point,end:Point):Point[] => Array.from({length:25},(_,i)=>{const t=i/24,u=1-t;return{x:u*u*u*start.x+3*u*u*t*a.x+3*u*t*t*b.x+t*t*t*end.x,y:u*u*u*start.y+3*u*u*t*a.y+3*u*t*t*b.y+t*t*t*end.y}});
export function shape(start:number[],segments:number[][]):Point[]{let p={x:start[0],y:start[1]};const out=[p];for(const s of segments){const end={x:s[4],y:s[5]};out.push(...curve(p,{x:s[0],y:s[1]},{x:s[2],y:s[3]},end).slice(1));p=end;}return out;}
const snowmanStrokes:Strokes=[
 [{x:26,y:72},{x:26,y:13},{x:74,y:13},{x:74,y:72}],
 [{x:9,y:72},{x:91,y:72}],
];
const snowmanPath=snowmanStrokes.map(stroke=>stroke.map(({x,y},i)=>`${i?'L':'M'}${x} ${y}`).join(' ')).join(' ');
const circleStroke = (x:number,y:number,r:number)=>Array.from({length:97},(_,i)=>{
 const angle=i*Math.PI/48-Math.PI/2;
 return {x:x+r*Math.cos(angle),y:y+r*Math.sin(angle)};
});

const scorchyEye=(x:number,left:number,right:number):Point[]=>[{x,y:28.2},{x:right,y:45.8},{x:left,y:45.8},{x,y:28.2}];
const scorchyMouthTop=56.05,scorchyMouthRadiusX=26.4,scorchyMouthRadiusY=20.9;
const scorchyMouthLeft=50-scorchyMouthRadiusX,scorchyMouthRight=50+scorchyMouthRadiusX;
const scorchyEyes=[scorchyEye(35.7,scorchyMouthLeft,47.8),scorchyEye(64.3,52.2,scorchyMouthRight)];
const scorchyMouth:Point[]=[{x:scorchyMouthLeft,y:scorchyMouthTop},...Array.from({length:49},(_,i)=>{
 const angle=i*Math.PI/48;
 return {x:50+scorchyMouthRadiusX*Math.cos(angle),y:scorchyMouthTop+scorchyMouthRadiusY*Math.sin(angle)};
})];
const scorchyStrokes:Strokes=[circleStroke(50,50,43),...scorchyEyes,scorchyMouth];
const scorchyPath=[
 'M50 7 A43 43 0 1 1 50 93 A43 43 0 1 1 50 7 Z',
 ...scorchyEyes.map(eye=>eye.slice(0,-1).map(({x,y},i)=>`${i?'L':'M'}${x} ${y}`).join(' ')+' Z'),
 `M${scorchyMouthLeft} ${scorchyMouthTop} H${scorchyMouthRight} A${scorchyMouthRadiusX} ${scorchyMouthRadiusY} 0 0 1 ${scorchyMouthLeft} ${scorchyMouthTop} Z`,
].join(' ');

const shroomyCap=shape([15,53],[[10,53,8,50,9,45],[13,24,30,12,50,12],[70,12,87,24,91,45],[92,50,90,53,85,53]]);
const shroomyStem=shape([39,53],[[38,62,34,69,34,77],[34,86,41,91,50,91],[59,91,66,86,66,77],[66,69,62,62,61,53]]);
const shroomyStrokes:Strokes=[[...shroomyCap,{x:15,y:53}],shroomyStem];
const shroomyPath='M15 53 C10 53 8 50 9 45 C13 24 30 12 50 12 C70 12 87 24 91 45 C92 50 90 53 85 53 Z M39 53 C38 62 34 69 34 77 C34 86 41 91 50 91 C59 91 66 86 66 77 C66 69 62 62 61 53';

const eruptionSlope=shape([8,68],[[25,57,36,46,43,32]]);
const eruptionStrokes:Strokes=[[...eruptionSlope,...eruptionSlope.slice().reverse().map(({x,y})=>({x:100-x,y})),{x:8,y:68}]];
const eruptionPath='M8 68 C25 57 36 46 43 32 H57 C64 46 75 57 92 68 Z';

const flameBladeStrokes:Strokes=[
 [{x:50,y:8},{x:50,y:92}],
 [{x:21,y:68},{x:79,y:68}],
];
const flameBladePath=flameBladeStrokes.map(stroke=>stroke.map(({x,y},i)=>`${i?'L':'M'}${x} ${y}`).join(' ')).join(' ');

const carveStrokes:Strokes=[
 [{x:34,y:10},{x:34,y:90}],
 [{x:66,y:10},{x:66,y:90}],
 [{x:10,y:34},{x:90,y:34}],
 [{x:10,y:66},{x:90,y:66}],
];
const carvePath=carveStrokes.map(stroke=>stroke.map(({x,y},i)=>`${i?'L':'M'}${x} ${y}`).join(' ')).join(' ');

const constellationStrokes:Strokes=[
 [{x:50,y:10},{x:50,y:90}],
 [{x:10,y:50},{x:90,y:50}],
];
const constellationPath=constellationStrokes.map(stroke=>stroke.map(({x,y},i)=>`${i?'L':'M'}${x} ${y}`).join(' ')).join(' ');
const cursedTwigStroke:Point[]=[{x:39.4,y:90},{x:39.4,y:40.4},{x:60.6,y:20.8},{x:49.7,y:10}];
const cursedTwigPath=cursedTwigStroke.map(({x,y},i)=>`${i?'L':'M'}${x} ${y}`).join(' ');
const alchemizeOutline:Point[]=[
 {x:38,y:9},
 ...Array.from({length:49},(_,i)=>{
  const angle=i*Math.PI/48;
  return {x:50-12*Math.cos(angle),y:79+12*Math.sin(angle)};
 }),
 {x:62,y:9},
];
const alchemizePath='M38 9 V79 A12 12 0 0 0 62 79 V9 Z';

export const SPELLS:Spell[]=[

 {id:'water',category:'A',rarity:'Common',name:'Dewdrop',element:'Water',color:ELEMENT_COLORS.Water,description:'A sturdy splash of water magic.',path:'M50 8 C54 23 82 49 80 64 C78 94 22 94 20 64 C18 49 46 23 50 8 Z',strokes:[shape([50,8],[[54,23,82,49,80,64],[78,94,22,94,20,64],[18,49,46,23,50,8]])]},
 {id:'fire',category:'B',rarity:'Common',name:'Hearthspark',element:'Fire',color:ELEMENT_COLORS.Fire,description:'An eager spark of fire magic',path:'M50 12 L85 82 L15 82 Z',strokes:[[{x:50,y:12},{x:85,y:82},{x:15,y:82},{x:50,y:12}]]},
 {id:'nature',category:'C',rarity:'Common',name:'Little Sprout',element:'Nature',color:ELEMENT_COLORS.Nature,description:'A resilient ball of nature magic.',path:'M20 20 L50 50 L80 20 M50 50 L50 88',strokes:[[{x:20,y:20},{x:50,y:50},{x:80,y:20}],[{x:50,y:50},{x:50,y:88}]]},
 {id:'wave',category:'D',rarity:'Uncommon',name:'Aquaspout',element:'Water',color:ELEMENT_COLORS.Water,description:'A fast spurt of water, excellent for clearing space.',path:'M36 18 L50 6 L64 18 M50 32 C53.04 43.4 74.32 63.16 72.8 74.56 C71.28 97.36 28.72 97.36 27.2 74.56 C25.68 63.16 46.96 43.4 50 32 Z',strokes:[[{x:36,y:18},{x:50,y:6},{x:64,y:18}],shape([50,32],[[53.04,43.4,74.32,63.16,72.8,74.56],[71.28,97.36,28.72,97.36,27.2,74.56],[25.68,63.16,46.96,43.4,50,32]])]},
 {id:'bolt',category:'B',rarity:'Uncommon',name:'Flare Bolt',element:'Fire',color:ELEMENT_COLORS.Fire,description:'A scorching hot ray of fire. High damage and burning, but with low knocking force.',path:'M53 10 L25 50 L55 50 L35 90',strokes:[[{x:53,y:10},{x:25,y:50},{x:55,y:50},{x:35,y:90}]]},
 {id:'leaf',category:'B',rarity:'Uncommon',name:'Bramble Leaf',element:'Nature',color:ELEMENT_COLORS.Nature,description:'A burst of lush leaves that slows enemy encroachment. Deals lower damage.',path:'M50 10 L85 50 L50 90 L15 50 Z',strokes:[[{x:50,y:10},{x:85,y:50},{x:50,y:90},{x:15,y:50},{x:50,y:10}]]},
 {id:'chronos',category:'D',rarity:'Legendary',name:'Chronos Denalis',element:'Ancient',color:ELEMENT_COLORS.Ancient,description:'A lost spell that makes time stand still. Higher quality freezes enemies longer. 30s cooldown.',path:'M50 10 C72.091 10 90 27.909 90 50 C90 72.091 72.091 90 50 90 C27.909 90 10 72.091 10 50 C10 27.909 27.909 10 50 10 Z M50 50 L50 10',strokes:[shape([50,10],[[72.091,10,90,27.909,90,50],[90,72.091,72.091,90,50,90],[27.909,90,10,72.091,10,50],[10,27.909,27.909,10,50,10]]),[{x:50,y:50},{x:50,y:10}]]},
 {id:'ender',category:'C',rarity:'Legendary',name:'Ender',element:'Ancient',color:ELEMENT_COLORS.Ancient,description:'Draw a capital K. Deals 1,000 base damage to the nearest enemy. No knockback.',path:'M20 10 L20 90 M80 10 L20 50 L80 90',strokes:[[{x:20,y:10},{x:20,y:90}],[{x:80,y:10},{x:20,y:50},{x:80,y:90}]],developerOnly:true,upgradable:false},
 {id:'eruption',category:'A',rarity:'Uncommon',name:'Eruption',element:'Fire',color:ELEMENT_COLORS.Fire,description:'Inspire a minor volcanic eruption. Eruption damages, stuns, and knocks back the nearest enemy and leaves a pool of magma. 15s cooldown.',path:eruptionPath,strokes:eruptionStrokes},
 {id:'firestorm',category:'D',rarity:'Uncommon',name:'Firestorm',element:'Fire',color:ELEMENT_COLORS.Fire,description:'Bring about a relentless rain of fire. Damages all foes caught in its rain, with no knockback. Cooldown: 12 seconds.',path:'M12 34 L44 34 L28 66 Z M56 34 L88 34 L72 66 Z',strokes:[[{x:12,y:34},{x:44,y:34},{x:28,y:66},{x:12,y:34}],[{x:56,y:34},{x:88,y:34},{x:72,y:66},{x:56,y:34}]]},
 {id:'tidalcrest',category:'A',rarity:'Uncommon',name:'Tidalcrest',element:'Water',color:ELEMENT_COLORS.Water,description:'Channel a mighty wave to washout all opponents. Cooldown: 12 seconds.',path:'M15 85 C15 47 50 15 85 12 C61 36 61 60 88 85 L15 85 Z',strokes:[shape([15,85],[[15,47,50,15,85,12],[61,36,61,60,88,85],[64,85,39,85,15,85]])]},
 {id:'bog',category:'D',rarity:'Uncommon',name:'Drudge Bog',element:'Nature',color:ELEMENT_COLORS.Nature,description:'Raise a shallow, murky swamp that damages and slows all foes. Recasting extends its duration. 15s cooldown.',path:'M50 12 C70.98682 12 88 29.01318 88 50 C88 70.98682 70.98682 88 50 88 C29.01318 88 12 70.98682 12 50 C12 29.01318 29.01318 12 50 12 Z M50 30 L67.5 50 L50 70 L32.5 50 Z',strokes:[shape([50,12],[[70.98682,12,88,29.01318,88,50],[88,70.98682,70.98682,88,50,88],[29.01318,88,12,70.98682,12,50],[12,29.01318,29.01318,12,50,12]]),[{x:50,y:30},{x:67.5,y:50},{x:50,y:70},{x:32.5,y:50},{x:50,y:30}]]},
 {id:'flameBlade',category:'C',rarity:'Uncommon',name:'Flame Blade',element:'Fire',color:ELEMENT_COLORS.Fire,description:'Swing a fierce fiery blade that deals strong damage to all enemies in melee range. 8s cooldown.',path:flameBladePath,strokes:flameBladeStrokes},
 {id:'puddleGuard',category:'A',rarity:'Uncommon',name:'Puddle Guard',element:'Water',color:ELEMENT_COLORS.Water,description:'Place a bubbling puddle trap. The first enemy to step on it takes low damage and is launched back. 10s cooldown.',path:'M6 55 C12 53 14 44 25 44 C37 44 37 56 50 56 C63 56 63 44 75 44 C86 44 88 53 94 55',strokes:[shape([6,55],[[12,53,14,44,25,44],[37,44,37,56,50,56],[63,56,63,44,75,44],[86,44,88,53,94,55]])]},
 {id:'thistleBush',category:'B',rarity:'Uncommon',name:'Thistle Bush',element:'Nature',color:ELEMENT_COLORS.Nature,description:'Grow a nearby thicket of thorns that damage and slow all enemies that walk on it. The thicket remains until it is sufficently stepped on. 12s cooldown.',path:'M10 60 L23.333333 40 L36.666667 60 L50 40 L63.333333 60 L76.666667 40 L90 60',strokes:[[{x:10,y:60},{x:23.333333,y:40},{x:36.666667,y:60},{x:50,y:40},{x:63.333333,y:60},{x:76.666667,y:40},{x:90,y:60}]]},
 {id:'toxicTwig',category:'B',rarity:'Uncommon',name:'Cursed Twig',element:'Nature',color:ELEMENT_COLORS.Nature,description:'Place a powerful curse on the enemy with the highest HP. Subsequent casts curse the next uncursed enemy. Curse damage increases overtime for 15s total. Ignores elemental matchups.',path:cursedTwigPath,strokes:[cursedTwigStroke]},
 {id:'sneakyVine',category:'A',rarity:'Uncommon',name:'Sneaky Vine',element:'Nature',color:ELEMENT_COLORS.Nature,description:'Summon a vine to deal high damage and drag away a random enemy. 12s cooldown.',path:'M70 90 L70 30 C70 18.954 61.046 10 50 10 C38.954 10 30 18.954 30 30 L30 42',strokes:[[{x:70,y:90},{x:70,y:30},...shape([70,30],[[70,18.954,61.046,10,50,10],[38.954,10,30,18.954,30,30]]).slice(1),{x:30,y:42}]]},
 {id:'alchemize',category:'A',rarity:'Legendary',name:'Alchemize',element:'Ancient',color:ELEMENT_COLORS.Ancient,description:'Use expert conjuration to create a random potion once per battle. Better casts improve the odds to create rare potions.',path:alchemizePath,strokes:[[...alchemizeOutline,alchemizeOutline[0]]]},
 {id:'torrent',category:'C',rarity:'Uncommon',name:'Torrent',element:'Water',color:ELEMENT_COLORS.Water,description:'Rain water orbs all over the battlefield, dealing damage and knockback. 12s cooldown.',path:'M50 90 C39 40 23 32 10 48 M50 90 C61 40 77 32 90 48',strokes:[shape([50,90],[[39,40,23,32,10,48]]),shape([50,90],[[61,40,77,32,90,48]])]},
 {id:'snowman',category:'C',rarity:'Legendary',name:'Snowman',element:'Water',color:ELEMENT_COLORS.Water,description:'Summon a sturdy snowman to launch snowballs at foes. 30s cooldown.',path:snowmanPath,strokes:snowmanStrokes},
 {id:'scorchy',category:'D',rarity:'Legendary',name:'Scorchy',element:'Fire',color:ELEMENT_COLORS.Fire,description:'Summon Scorchy, a mischievous pumpkin spirit to battle enemies. If defeated, Scorchy gets the last laugh... 30s cooldown.',path:scorchyPath,strokes:scorchyStrokes},
 {id:'shroomy',category:'C',rarity:'Legendary',name:'Shroomy',element:'Nature',color:ELEMENT_COLORS.Nature,description:'Summon Shroomy, a fragile nature guardian that fires long range spores to damage and disrupt enemies. Spores stacks up to 2 times. Spore damage ignores elemental matchups and wooden shields. 30s cooldown.',path:shroomyPath,strokes:shroomyStrokes},
 {id:'constellation',category:'C',rarity:'Legendary',name:'Wish',element:'Ancient',color:ELEMENT_COLORS.Ancient,description:'Attune yourself to magic itself. Once per battle, grant yourself armor, bonus spell damage, and bonus knockback for the rest of combat.',path:constellationPath,strokes:constellationStrokes},
 {id:'carve',category:'C',rarity:'Legendary',name:'Carve',element:'Ancient',color:ELEMENT_COLORS.Ancient,description:'Uses pure magical force to obliterate reality. Believed to be the last ancient spell discovered... before ancient magic was buried in the past.',path:carvePath,strokes:carveStrokes},
];
export const PLAYER_SPELLS=SPELLS.filter(spell=>!spell.developerOnly);
function isStarterSpell(id:SpellId){return id==='water'||id==='fire'||id==='nature';}
const SNEAKY_VINE_DAMAGE_MULTIPLIER=1.9;
const UPGRADED_SNEAKY_VINE_DAMAGE_MULTIPLIER=2.25;
export function damageUpgradeBonus(id:SpellId){return id==='carve'?CARVE_UPGRADE_DAMAGE:isGuardianSpell(id)?guardianUpgradeDamageBonus(id):(id==='bolt'||id==='toxicTwig')?.15:isStarterSpell(id)||id==='torrent'||id==='wave'||id==='leaf'||id==='flameBlade'||id==='tidalcrest'?.2:id==='sneakyVine'?UPGRADED_SNEAKY_VINE_DAMAGE_MULTIPLIER/SNEAKY_VINE_DAMAGE_MULTIPLIER-1:id==='eruption'?UPGRADED_ERUPTION_DAMAGE_MULTIPLIER/ERUPTION_DAMAGE_MULTIPLIER-1:.25;}
export function isUpgradableSpell(id:SpellId){const spell=SPELLS.find(s=>s.id===id);return !!spell&&spell.upgradable!==false;}

// Alternate scoring strokes. Spellbook art and perfect traces use SPELLS.
export const SPELL_VARIATIONS:Partial<Record<SpellId,Strokes[]>>={
 bog:[SPELLS.find(s=>s.id==='bog')!.strokes.map((stroke,i)=>stroke.map(p=>i===1?{x:50+(p.x-50)*.8,y:50+(p.y-50)*.8}:{...p}))],
 bolt:[[[{x:65,y:10},{x:25,y:50},{x:55,y:50},{x:35,y:90}]]],
 fire:[[[{x:50,y:12},{x:85,y:12+35*Math.sqrt(3)},{x:15,y:12+35*Math.sqrt(3)},{x:50,y:12}]]],
 nature:[[[{x:25,y:15},{x:50,y:50},{x:75,y:15}],[{x:50,y:50},{x:50,y:88}]]],
 tidalcrest:[.8,1.2].map(width=>SPELLS.find(s=>s.id==='tidalcrest')!.strokes.map(stroke=>stroke.map(p=>({x:50+(p.x-50)*width,y:p.y}))))
};

function startClosedStrokeAt(stroke:Point[],x:number,y:number){
 const points=stroke.slice(0,-1);
 let start=0;
 for(let i=1;i<points.length;i++){
  if(Math.hypot(points[i].x-x,points[i].y-y)<Math.hypot(points[start].x-x,points[start].y-y))start=i;
 }
 return [...points.slice(start),...points.slice(0,start),{...points[start]}];
}

function practiceScoringVariant(spell:Spell):Strokes|undefined{
 const [first,second]=spell.strokes;
 switch(spell.id){
  case 'torrent': return [[...first.slice().reverse(),...second.slice(1)]];
  case 'leaf': return [startClosedStrokeAt(first,15,50)];
  case 'chronos': return [first.slice().reverse(),second.slice().reverse()];
  case 'bog': return [first.slice().reverse(),startClosedStrokeAt(second,32.5,50)];
 }
}

export const PRACTICE_SCORING_VARIANTS:Partial<Record<SpellId,Strokes>>={};
for(const spell of SPELLS){
 const variant=practiceScoringVariant(spell);
 if(!variant)continue;
 PRACTICE_SCORING_VARIANTS[spell.id]=variant;
 (SPELL_VARIATIONS[spell.id]??=[]).push(variant);
}

export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
export function strokeLength(strokes:Strokes){let sum=0;for(const stroke of strokes){let length=0;for(let i=1;i<stroke.length;i++)length+=distance(stroke[i-1],stroke[i]);sum+=length;}return sum;}
export function inkCost(a:Point,b:Point,shortSide:number){return distance(a,b)/Math.max(1,shortSide)*(22/1.25/1.4);}
function normalize(strokes:Strokes){
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,count=0;
 for(const stroke of strokes)for(const p of stroke){count++;minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y);}
 if(!count)return {strokes:[],left:0,top:0,width:0,height:0,scale:1};
 const width=maxX-minX,height=maxY-minY,scale=Math.max(width,height,0.001);
 return {
  strokes:strokes.map(st=>st.map(p=>({x:(p.x-minX-width/2)/scale,y:(p.y-minY-height/2)/scale}))),
  left:minX,top:minY,width,height,scale,
 };
}
// A multiple of three keeps the sampling grid aligned when a triangle is drawn edge by edge.
const SAMPLE_COUNT=141;

function comparePoints(a:Point,b:Point){return a.x-b.x||a.y-b.y;}

function canonicalStroke(stroke:Point[]){
 for(let i=0,j=stroke.length-1;i<j;i++,j--){
  const order=comparePoints(stroke[i],stroke[j]);
  if(order)return order>0?stroke.slice().reverse():stroke;
 }
 return stroke;
}

function compareStrokes(a:Point[],b:Point[]){
 for(let i=0;i<Math.min(a.length,b.length);i++){
  const order=comparePoints(a[i],b[i]);
  if(order)return order;
 }
 return a.length-b.length;
}

function sampleStroke(points:Point[],stroke:Point[],length:number,count:number){
 if(!count)return;
 const step=length/count;
 let end=1,travel=0,segmentLength=distance(stroke[0],stroke[1]);
 for(let i=0;i<count;i++){
  const offset=(i+.5)*step;
  while(offset>travel+segmentLength&&end<stroke.length-1){
   travel+=segmentLength;
   end++;
   segmentLength=distance(stroke[end-1],stroke[end]);
  }
  const a=stroke[end-1],b=stroke[end],t=(offset-travel)/segmentLength;
  points.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
 }
}

function prepareShape(strokes:Strokes){
 const normalized=normalize(drawableStrokes(strokes));
 // Canonical order and direction make both the sample allocation and sums deterministic.
 const ordered=normalized.strokes.filter(stroke=>stroke.length>=2).map(canonicalStroke).sort(compareStrokes);
 const lengths=ordered.map(stroke=>strokeLength([stroke]));
 const length=lengths.reduce((sum,value)=>sum+value,0);
 const points:Point[]=[];
 if(length>=.001){
  let travel=0;
  for(let i=0;i<ordered.length;i++){
   travel+=lengths[i];
   // Round cumulative quotas to keep the total fixed and weight strokes by their ink length.
   const quota=Math.round(SAMPLE_COUNT*travel/length)-points.length;
   sampleStroke(points,ordered[i],lengths[i],quota);
  }
 }
 return {points,length,normalized,segments:scoringSegments(ordered)};
}

type ScoringSegment={start:Point;dx:number;dy:number;lengthSquared:number};
function scoringSegments(strokes:Strokes){
 const segments:ScoringSegment[]=[];
 for(const stroke of strokes)for(let i=1;i<stroke.length;i++){
  const start=stroke[i-1],end=stroke[i];
  const dx=end.x-start.x,dy=end.y-start.y,lengthSquared=dx*dx+dy*dy;
  if(lengthSquared>0)segments.push({start,dx,dy,lengthSquared});
 }
 return segments;
}
function nearestLineDistance(point:Point,segments:ScoringSegment[],onNearest?:(point:Point)=>void){
 let nearestSquared=Infinity,nearestX=0,nearestY=0;
 for(const {start,dx,dy,lengthSquared} of segments){
  const t=Math.max(0,Math.min(1,((point.x-start.x)*dx+(point.y-start.y)*dy)/lengthSquared));
  const x=start.x+t*dx,y=start.y+t*dy;
  const offsetX=point.x-x,offsetY=point.y-y;
  const gapSquared=offsetX*offsetX+offsetY*offsetY;
  if(gapSquared<nearestSquared){nearestSquared=gapSquared;nearestX=x;nearestY=y;}
 }
 onNearest?.({x:nearestX,y:nearestY});
 return Math.sqrt(nearestSquared);
}
export const CLOSE_OFFSET_LIMIT=.015;
export const SLIGHT_OFFSET_LIMIT=.045;

function meanNearestLine(points:Point[],segments:ScoringSegment[]){
 let rawSum=0,weightedSum=0;
 for(const point of points){
  const gap=nearestLineDistance(point,segments);
  const close=Math.min(gap,CLOSE_OFFSET_LIMIT);
  const slight=Math.min(gap,SLIGHT_OFFSET_LIMIT)-close;
  const large=Math.max(0,gap-SLIGHT_OFFSET_LIMIT);
  rawSum+=gap;
  // Apply each rate to its distance band so the penalty grows smoothly.
  weightedSum+=close+.7*slight+.8*large;
 }
 return {raw:rawSum/points.length,weighted:weightedSum/points.length};
}
function compareShapes(drawing:ReturnType<typeof prepareShape>,template:ReturnType<typeof prepareShape>,penalty=1){
 const ink=meanNearestLine(drawing.points,template.segments);
 const reference=meanNearestLine(template.points,drawing.segments);
 const error=(ink.raw+reference.raw)/2;
 const weightedError=(ink.weighted+reference.weighted)/2;
 const ratio=drawing.length/template.length;
 const lengthPenalty=Math.exp(-Math.abs(Math.log(Math.max(.001,ratio)))*1.8);
 const shapeFactor=Math.exp(-error*13);
 const quality=Math.round(100*shapeFactor*lengthPenalty*penalty);
 const offsetAdjustedQuality=Math.round(100*Math.exp(-weightedError*13)*lengthPenalty*penalty);
 return {quality,error,shapeFactor,lengthPenalty,lengthRatio:ratio,specialFactor:penalty,offsetBonus:offsetAdjustedQuality-quality};
}

export function scoreDrawingAgainst(strokes:Strokes,reference:Strokes){
 const drawing=prepareShape(strokes),template=prepareShape(reference);
 return drawing.points.length<5||template.points.length<5?0:compareShapes(drawing,template).quality;
}

// Logical components use the reference strokes, not the player's number of pen lifts.
const STROKE_WEIGHT=.35;
const MAX_STROKE_BOOST=15;
type LogicalComponent={local:ReturnType<typeof prepareShape>;segments:ScoringSegment[];weight:number;length:number};
function logicalComponents(template:ReturnType<typeof prepareShape>):LogicalComponent[]{
 return template.normalized.strokes.map(stroke=>{
  const length=strokeLength([stroke]);
  return {local:prepareShape([stroke]),segments:scoringSegments([stroke]),weight:length/template.length,length};
 }).filter(component=>component.length>=.001);
}
export type IndividualStrokeScoring={
 components:{shapeFactor:number;weight:number}[];
 shapeFactor:number;
 quality:number;
 boost:number;
};

// The normal two-stroke case matches whole strokes in either order. For joined
// or split paths, distribute actual line segments to the closest component in
// the whole drawing's coordinate system, retaining gaps rather than inventing ink.
// At intersections, favor a segment pointing along the reference rather
// than a nearby perpendicular stroke. This only assigns ink to components;
// the quality calculation still uses the ordinary nearest-line scorer.
function componentAssignmentDistance(point:Point,dx:number,dy:number,segments:ScoringSegment[]){
 let minimum=Infinity;
 for(const segment of segments){
  const {start,lengthSquared}=segment;
  const t=Math.max(0,Math.min(1,((point.x-start.x)*segment.dx+(point.y-start.y)*segment.dy)/lengthSquared));
  const gap=Math.hypot(point.x-start.x-t*segment.dx,point.y-start.y-t*segment.dy);
  const alignment=Math.min(1,Math.abs(dx*segment.dx+dy*segment.dy)/Math.sqrt(lengthSquared));
  minimum=Math.min(minimum,gap+.05*(1-alignment));
 }
 return minimum;
}
function partitionComponents(strokes:Strokes,references:LogicalComponent[]):Strokes[]{
 const groups:Strokes[]=references.map(()=>[]);
 for(const stroke of strokes){
  let active=-1,run:Point[]=[];
  for(let i=1;i<stroke.length;i++){
   const a=stroke[i-1],b=stroke[i],length=distance(a,b);
   if(length===0)continue;
   const steps=Math.ceil(length/.02),dx=(b.x-a.x)/length,dy=(b.y-a.y)/length;
   for(let j=0;j<steps;j++){
    const point=(t:number)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
    const mid=point((j+.5)/steps);
    let nearest=-1,gap=Infinity;
    for(let k=0;k<references.length;k++){
     const d=componentAssignmentDistance(mid,dx,dy,references[k].segments);
     if(d<gap){gap=d;nearest=k;}
    }
    if(nearest!==active){run=[point(j/steps)];groups[nearest].push(run);active=nearest;}
    run.push(point((j+1)/steps));
   }
  }
 }
 return groups;
}

function individualStrokeScoring(drawing:ReturnType<typeof prepareShape>,references:LogicalComponent[],score:ReturnType<typeof compareShapes>):IndividualStrokeScoring|undefined{
 if(references.length<2)return;
 const ordered=drawing.normalized.strokes.filter(stroke=>strokeLength([stroke])>=.001).map(canonicalStroke).sort(compareStrokes);
 const factorsFor=(groups:Strokes[])=>{
  const factors:number[]=[];
  for(let i=0;i<references.length;i++){
   const length=strokeLength(groups[i]),ref=references[i];
   // A tiny dash is not a complete component, even if locally it is a perfect line.
   if(length<ref.length*.35||length>ref.length*3)return;
   const local=prepareShape(groups[i]);
   if(local.points.length<5)return;
   factors.push(compareShapes(local,ref.local).shapeFactor);
  }
  return factors;
 };
 const weighted=(factors:number[])=>factors.reduce((sum,factor,i)=>sum+factor*references[i].weight,0);
 let best:number[]|undefined;
 if(references.length===2&&ordered.length===2){
  for(const groups of [[[ordered[0]],[ordered[1]]],[[ordered[1]],[ordered[0]]]]){
   const factors=factorsFor(groups);
   if(factors&&(!best||weighted(factors)>weighted(best)))best=factors;
  }
 }
 // Also handle a continuous Torrent, multiple pen lifts and unusual component
 // groupings. If whole-stroke matching is poor, try a geometry-based partition.
 if(!best||best.some(factor=>factor<.5)){
  const factors=factorsFor(partitionComponents(ordered,references));
  if(factors&&(!best||weighted(factors)>weighted(best)))best=factors;
 }
 if(!best)return;
 const round=(n:number)=>Math.round(n*1e6)/1e6;
 const shapeFactor=round(weighted(best));
 const quality=Math.max(score.quality,Math.min(score.quality+MAX_STROKE_BOOST,Math.round(100*((1-STROKE_WEIGHT)*score.shapeFactor+STROKE_WEIGHT*shapeFactor)*score.lengthPenalty*score.specialFactor)));
 return {components:best.map((factor,i)=>({shapeFactor:round(factor),weight:round(references[i].weight)})),shapeFactor,quality,boost:quality-score.quality};
}

// Catalog geometry is constant. Prepare references, variants and logical components once.
const RECOGNITION_TEMPLATES=SPELLS.map(spell=>{
 const variants=[spell.strokes,...(SPELL_VARIATIONS[spell.id]??[])].map(prepareShape);
 const components=spell.category==='C'&&!spell.developerOnly?variants.map(template=>logicalComponents(template.normalized.strokes.length>=2?template:variants[0])):[];
 return {spell,variants,components};
});
export type RecognitionResult={spell:Spell|null;quality:number;candidates:{spell:Spell;quality:number;error:number}[];reason:string;strokeScoring?:IndividualStrokeScoring;offsetBonus?:number};
type ScoringMatch={spell:Spell;variant:number;template:(typeof RECOGNITION_TEMPLATES)[number]['variants'][number];score:ReturnType<typeof compareShapes>;strokeScoring?:IndividualStrokeScoring};
export type SpellScoringAnalysis={drawing:ReturnType<typeof prepareShape>;matches:ScoringMatch[]};
const RECOGNITION_MARGIN=7;

export function ambiguousSpells(result:RecognitionResult):Spell[]{
 const {spell,candidates}=result;
 if(spell||candidates.length<2||candidates[0].quality-candidates[1].quality>=RECOGNITION_MARGIN)return [];
 const topQuality=candidates[0].quality;
 return candidates.filter(candidate=>topQuality-candidate.quality<RECOGNITION_MARGIN)
  .sort((a,b)=>b.quality-a.quality||a.error-b.error).map(candidate=>candidate.spell);
}

export function recognize(strokes:Strokes,known:SpellId[]=SPELLS.map(s=>s.id),accuracyBonus=0,onScored?:(analysis:SpellScoringAnalysis)=>void):RecognitionResult{
 const drawing=prepareShape(strokes),{points}=drawing;
 if(points.length<5){
  onScored?.({drawing,matches:[]});
  return {spell:null,quality:0,candidates:[],reason:'Draw a complete sigil first.'};
 }
 const candidates:RecognitionResult['candidates']=[];
 const scoringMatches:ScoringMatch[]=[];
 for(const prepared of RECOGNITION_TEMPLATES){
  const {spell}=prepared;if(!known.includes(spell.id))continue;
  let handPenalty=1;
  if(spell.id==='chronos'){let radius=Infinity;for(const p of points)radius=Math.min(radius,Math.hypot(p.x,p.y));handPenalty=Math.exp(-Math.max(0,radius-.1)*9);}
  let best:RecognitionResult['candidates'][number]|undefined;
  // Collapse variations before ambiguity checks, retaining the original tie order.
  let scoringMatch:ScoringMatch|undefined;
  for(let variant=0;variant<prepared.variants.length;variant++){
   const template=prepared.variants[variant];
   const score=compareShapes(drawing,template,handPenalty);
   if(!best||score.quality>best.quality){
    best={spell,quality:score.quality,error:score.error};
    scoringMatch={spell,variant,template,score};
   }
  }
  if(best)candidates.push(best);
  if(scoringMatch)scoringMatches.push(scoringMatch);
 }
 candidates.sort((a,b)=>b.quality-a.quality);
 scoringMatches.sort((a,b)=>b.score.quality-a.score.quality);
 const top=candidates[0],match=scoringMatches[0];
 // Only strictly recognized casts qualify; recognition rankings and margins
 // remain entirely based on the original whole-shape score.
 if(top&&match&&top.quality>=MIN_CAST_QUALITY&&top.quality-(candidates[1]?.quality??0)>=RECOGNITION_MARGIN){
  const components=RECOGNITION_TEMPLATES.find(prepared=>prepared.spell.id===top.spell.id)?.components[match.variant];
  if(components){const strokeScoring=individualStrokeScoring(drawing,components,match.score);if(strokeScoring)match.strokeScoring=strokeScoring;}
 }
 onScored?.({drawing,matches:scoringMatches});
 if(!top)return{spell:null,quality:0,candidates,reason:'No spells learned yet.'};
 return applyRecognitionBonus({spell:null,quality:0,candidates,reason:'',...(match.score.offsetBonus?{offsetBonus:match.score.offsetBonus}:{}),...(match.strokeScoring?{strokeScoring:match.strokeScoring}:{})},accuracyBonus);
}

export function spellScoringOverlay({drawing,matches}:SpellScoringAnalysis,spellId?:SpellId){
 const match=(spellId&&matches.find(candidate=>candidate.spell.id===spellId))||matches[0];
 if(!match)return null;
 const {left,top,width,height,scale}=drawing.normalized;
 const project=(point:Point):Point=>({x:point.x*scale+width/2+left,y:point.y*scale+height/2+top});
 const samples=(points:Point[],segments:ScoringSegment[])=>points.map(point=>{
  let nearest=point;
  const capture=(sample:Point)=>{nearest=sample;};
  const distance=nearestLineDistance(point,segments,capture);
  return {point:project(point),nearest:project(nearest),distance};
 });
 return {
  ink:samples(drawing.points,match.template.segments),
  reference:samples(match.template.points,drawing.segments),
  trace:match.template.normalized.strokes.map(stroke=>stroke.map(project)),
 };
}
/** Reuse geometric scores: bonuses affect acceptance and accuracy, never shape identity or margin. */
export function applyRecognitionBonus(raw:RecognitionResult,accuracyBonus=0):RecognitionResult{
 const {candidates}=raw;if(!candidates.length)return raw;
 const top=candidates[0],margin=top.quality-(candidates[1]?.quality??0);
 const recognitionQuality=Math.min(100,top.quality+Math.max(0,accuracyBonus));
 const accepted=recognitionQuality>=MIN_CAST_QUALITY&&margin>=RECOGNITION_MARGIN;
 const strokeScoring=accepted&&top.quality>=MIN_CAST_QUALITY?raw.strokeScoring:undefined;
 const quality=Math.min(100,(strokeScoring?.quality??top.quality)+Math.max(0,accuracyBonus));
 return{spell:accepted?top.spell:null,quality,candidates,reason:accepted?'':margin<RECOGNITION_MARGIN?'The shape is between two sigils. Make its defining details clearer.':'The sigil is incomplete or its shape needs more care.',...(strokeScoring?{strokeScoring}:{}),...(raw.offsetBonus?{offsetBonus:raw.offsetBonus}:{})};
}

export const BOOSTED_SPELL_IDS:readonly SpellId[]=['bog','scorchy'];

export function gradeDrawnCast(match:RecognitionResult,{allSpells=false,difficultSpells=false,scriptedDrawing=false}={}):RecognitionResult{
 if(!match.spell||scriptedDrawing)return match;
 const quality=Math.min(100,match.quality+(match.offsetBonus??0));
 const boosted=allSpells||(difficultSpells&&BOOSTED_SPELL_IDS.includes(match.spell.id));
 const bonus=boosted?Math.min(5,Math.round((100-quality)*.15)):0;
 return quality+bonus===match.quality?match:{...match,quality:quality+bonus};
}

export function grade(quality:number){return quality>=80?'Wonderful':quality>=70?'Beautiful':quality>=60?'Steady':'Faint';}
// Exponential growth between valid scores, plus explicit rewards at grade thresholds.
// Faint stays weak; every Steady-or-better score improves on the old curve.
function accuracyStrength(quality:number){
 if(!Number.isFinite(quality)||quality<MIN_CAST_QUALITY)return{damage:0,knockback:0};
 const q=balanceQuality(quality),tier=q>=80?3:q>=70?2:q>=60?1:0;
 const growth=Math.expm1(Math.log(6)*(q-48)/52)/5;
 return{damage:Math.round(8+40*growth+[0,7,10,16][tier]),knockback:Math.round(18+82*growth+[0,32,44,60][tier])};
}
export function power(quality:number){return accuracyStrength(quality).damage;}
export function spellPower(id:SpellId,quality:number):number{
 if(id==='carve')return carveStats(quality).baseDamage;
 if(id==='eruption')return ERUPTION_DAMAGE_MULTIPLIER*spellPower('fire',quality);
 if(id==='constellation'||id==='toxicTwig')return 0;
 if(isGuardianSpell(id))return guardianStats(id,quality).baseDamage;
 if(id==='sneakyVine')return SNEAKY_VINE_DAMAGE_MULTIPLIER*starterDamage(quality);
 if(id==='tidalcrest')return 1.5*starterDamage(quality);
 if(id==='flameBlade')return 2.2*starterDamage(quality);
 if(!isStarterSpell(id))return power(quality);
 return starterDamage(quality);
}
export function roundKnockback(distance:number){return Math.round(distance*2+1e-9)/2;}
export function knockback(quality:number){return accuracyStrength(quality).knockback;}
export const RANGED_SPELL_KNOCKBACK_MULTIPLIER=.65;
export function starterKnockback(quality:number){
 if(!Number.isFinite(quality)||quality<60)return knockback(quality);
 const q=Math.min(100,quality);
 const [lo,hi,min,max]=q<70?[60,69,38,46]:q<80?[70,79,58,66]:q<90?[80,89,78,90]:[90,100,104,120];
 return Math.round(min+(max-min)*(q-lo)/(hi-lo));
}
const CAST_HOLD_MS={veryFast:450,fast:650,normal:850,slow:1050,verySlow:1250};
const SPELL_CAST_SPEED:Record<SpellId,keyof typeof CAST_HOLD_MS>={
 toxicTwig:'veryFast',shroomy:'veryFast',puddleGuard:'veryFast',flameBlade:'veryFast',
 water:'fast',fire:'fast',nature:'fast',sneakyVine:'fast',scorchy:'fast',ender:'fast',
 bolt:'normal',firestorm:'normal',leaf:'normal',wave:'normal',eruption:'normal',alchemize:'normal',thistleBush:'normal',
 snowman:'slow',torrent:'slow',
 chronos:'verySlow',tidalcrest:'verySlow',bog:'verySlow',constellation:'verySlow',carve:'verySlow',
};
const FIZZLE_HOLD_MS=550;
export function castHoldMs(spellId:SpellId|null|undefined,mindRune=false){
 const hold=spellId==null?FIZZLE_HOLD_MS:CAST_HOLD_MS[SPELL_CAST_SPEED[spellId]];
 return hold*(mindRune?.88:1);
}
export function castChargeProgress(start:number,now:number,holdMs:number){return Math.max(0,Math.min(1,(now-start)/holdMs));}
export function spellInkColor(progress:number,elementColor?:string){
 const blend=Math.max(0,Math.min(1,(progress-.4)/.5));
 if(!elementColor||blend===0)return '#000000';
 if(blend===1)return elementColor;
 return '#'+elementColor.slice(1).match(/.{2}/g)!.map(channel=>Math.round(parseInt(channel,16)*blend).toString(16).padStart(2,'0')).join('');
}
export function chargeColor(progress:number,elementColor?:string){return progress>=.5&&elementColor?elementColor:'#d9b9ff';}
export const REFILL_MS=1000;
export const BASE_INK_CAPACITY=100;
export function inkCapacity(giantInkwell=false){return BASE_INK_CAPACITY+(giantInkwell?20:0);}
export function refillDurationMs(ink:number,capacity=BASE_INK_CAPACITY){return (capacity-Math.max(0,Math.min(capacity,ink)))/capacity*REFILL_MS;}
export function refillInk(ink:number,elapsedMs:number,capacity=BASE_INK_CAPACITY){return Math.min(capacity,Math.max(0,ink)+Math.max(0,elapsedMs)*capacity/REFILL_MS);}
export function isCheckmark(strokes:Strokes){
 if(strokes.length!==1||strokes[0].length<3)return false;
 let points=strokes[0];if(points[0].x>points.at(-1)!.x)points=[...points].reverse();
 const first=points[0],last=points.at(-1)!,corner=points.reduce((a,p)=>p.y>a.y?p:a);
 const span=Math.max(...points.map(p=>p.x))-Math.min(...points.map(p=>p.x));
 if(span<1||corner.x<=first.x||last.x<=corner.x||corner.y-first.y<span*.12||corner.y-last.y<span*.38)return false;
 const lineError=(p:Point,a:Point,b:Point)=>Math.abs((b.x-a.x)*(a.y-p.y)-(a.x-p.x)*(b.y-a.y))/Math.max(.001,distance(a,b));
 const pivot=points.indexOf(corner);
 for(let i=1;i<points.length;i++){if(points[i].x<points[i-1].x-span*.06)return false;if(i<=pivot&&points[i].y<points[i-1].y-span*.06)return false;if(i>pivot&&points[i].y>points[i-1].y+span*.06)return false;}
 const error=points.reduce((sum,p,i)=>sum+lineError(p,i<=pivot?first:corner,i<=pivot?corner:last),0)/points.length;
 return error/span<.12&&distance(corner,last)>distance(first,corner)*1.15;
}
