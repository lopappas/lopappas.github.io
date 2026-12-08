import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {RELIC_ATLAS_URL,RELIC_ATLAS_CELLS,RELIC_ATLAS_COLUMNS,RELIC_ATLAS_ROWS,RELIC_ATLAS_CELL_SIZE} from '../src/relicAtlasManifest.ts';
import {relicAtlasStyle} from '../src/relicAtlas.ts';
import type {RelicId} from '../src/run.ts';
import {fileURLToPath} from 'node:url';
import {renderToStaticMarkup} from 'react-dom/server';
import {loadArt} from './helpers/loadArt.ts';
import {decorativeTime} from '../src/visualCadence.ts';
import {launchSpell,newBattle} from '../src/battle.ts';
import {CONSTELLATION_SILHOUETTE_SECONDS} from '../src/constellation.ts';
import {TargetCaret} from '../src/TargetCaret.ts';
const art=(name:string)=>loadArt(fileURLToPath(new URL('../src/'+name+'.tsx',import.meta.url)));
const ui=art('EnemyUI'),fire=art('FirestormArt'),bog=art('BogArt'),burn=art('EnemyEffects'),torrent=art('TorrentArt');
const markup=(component:any,props:any)=>renderToStaticMarkup(React.createElement(component,props));
const equalProps=(a:any,b:any)=>Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.is(a[k],b[k]));
test('enemy labels with Spell Details preserve prior SVG across enemy types, health, status and crown loss',()=>{
 const fixtures=JSON.parse(readFileSync(new URL('./fixtures/enemy-ui-0.2.93.json',import.meta.url),'utf8'));
 for(const {props,markup:expected} of fixtures){const {e,color,kingUIOffset,enemyEntrance,status}=props;
  const labels=markup(ui.EnemyNameplate,{kind:e.kind,element:e.element,goblinKing:e.goblinKing,rocky:e.rocky,hp:e.hp,maxHP:e.maxHP,color,kingUIOffset,enemyEntrance,showDetails:true});
  const indicators=markup(ui.EnemyIndicators,{attacking:e.attackAt!==null,status,statusY:e.goblinKing?-195+kingUIOffset:e.kind==='mother'?-145:-97});
  assert.equal(labels+indicators,expected);
 }
 for(const component of [ui.EnemyNameplate,ui.EnemyIndicators,TargetCaret])assert.equal(component.$$typeof,Symbol.for('react.memo'));
});
test('cached labels still reflect actual health, element, status and target changes',()=>{
 const props={kind:'mother',element:'Fire',hp:40,maxHP:100,color:'#abc',kingUIOffset:0,showDetails:true};
 for(const change of [{hp:39.9},{element:'Water'},{color:'#def'},{kingUIOffset:48}])assert.notEqual(markup(ui.EnemyNameplate,props),markup(ui.EnemyNameplate,{...props,...change}));
 assert.notEqual(markup(ui.EnemyIndicators,{attacking:false,status:null,statusY:-97}),markup(ui.EnemyIndicators,{attacking:true,status:'Burn',statusY:-97}));
 assert.notEqual(markup(TargetCaret,{element:'Fire'}),markup(TargetCaret,{element:'Water'}));
});
test('health bars and attack cues are visible with Spell Details off',()=>{
 const props={kind:'spider',element:'Neutral',hp:62,maxHP:100,color:'#abc',kingUIOffset:0,attacking:true};
 for(const grouped of [false,true]){
  const hidden=markup(ui.EnemyNameplate,{...props,grouped});
  assert.doesNotMatch(hidden,/Spider 62/);
  assert.match(hidden,/fill="#d68c88"/);
  assert.match(markup(ui.EnemyNameplate,{...props,grouped,showDetails:true}),/Spider 62/);
  if(grouped)assert.match(hidden,/>!</);
 }
});
test('prepared storm, bog and burn geometry matches pre-change snapshots at sampled timestamps',()=>{
 const fixtures=JSON.parse(readFileSync(new URL('./fixtures/spell-art-0.2.93.json',import.meta.url),'utf8'));
 for(const fixture of fixtures)assert.equal(markup(fixture.name==='FirestormArt'?fire.FirestormArt:fixture.name==='BogArt'?bog.BogArt:burn.EnemyEffects,fixture.props),fixture.markup);
});
test('fire rain updates at 60 Hz while other sampled effects reuse alternating frames',()=>{
 const count=(frame:(time:number)=>any)=>{let changes=0,previous:any;for(let i=0;i<120;i++){const next=frame(3+i/60);assert.equal(next.type.$$typeof,Symbol.for('react.memo'));if(!previous||!equalProps(previous,next.props))changes++;previous=next.props;}return changes;};
 const storm={started:0,rainAt:2,portions:[{until:20}]};
 assert.equal(count(time=>fire.FirestormArt({storm,time,gray:0})),120);
 assert.equal(count(time=>fire.FirestormFrame.type(fire.FirestormArt({storm,time,gray:0}).props).props.children[0]),120);
 assert.equal(count(time=>bog.BogArt({bog:{started:0,portions:[{until:20,hitIds:[]}]},time,gray:0})),60);
 assert.equal(count(time=>burn.EnemyEffects({enemy:{rootUntil:0,curseTick:null,burn:{ticks:3}},time})),60);
 assert.equal(count(time=>burn.EnemyEffects({enemy:{rootUntil:0,curseTick:5,burn:null},time})),1);
});
test('battle-clock sampling pauses without drift and cannot advance effect time into the future',()=>{
 for(let i=0;i<1000;i++){const time=i/127,frame=decorativeTime(time);assert.ok(frame<=time+1e-10);assert.ok(time-frame<1/30+1e-10);assert.equal(decorativeTime(time),frame);}
 assert.equal(decorativeTime(3),3);assert.equal(decorativeTime(3+1/60),3);assert.equal(decorativeTime(3+1/30),3+1/30);
});
test('activation, rain onset, extensions and status removal invalidate decoration within the same bucket',()=>{
 const storm={started:1.011,rainAt:3.011,portions:[{until:10}]};
 assert.equal(fire.FirestormArt({storm:null,time:3.012}),null);
 const before=fire.FirestormArt({storm,time:3.010}),after=fire.FirestormArt({storm,time:3.012});assert.notEqual(before.props.time,after.props.time);assert.equal(fire.FirestormFrame.type(before.props).props.children[0].props.time,fire.FirestormFrame.type(after.props).props.children[0].props.time);assert.equal(before.props.raining,false);assert.equal(after.props.raining,true);
 assert.notEqual(fire.FirestormArt({storm:{...storm,portions:[{until:14}]},time:3.012}).props.end,after.props.end);
 assert.ok(fire.FirestormArt({storm,time:1.012}).props.time>=storm.started);
 assert.equal(bog.BogArt({bog:null,time:3.012}),null);
 const e={rootUntil:3.011,curseTick:null,burn:{ticks:1}};
 assert.equal(burn.EnemyEffects({enemy:e,time:3.010}).props.rooted,true);const removed=burn.EnemyEffects({enemy:{...e,burn:null},time:3.012});assert.equal(removed.props.rooted,false);assert.equal(removed.props.burning,false);
});
test('Torrent falling orbs retain full-rate motion, splash sampling preserves immediate impact and expiry',()=>{
 const landsAt=3.011,state={orbs:[{x:400,y:420,landsAt}]};
 const child=(time:number)=>torrent.TorrentArt({torrent:state,time}).props.children[0];
 const a=child(2.99),b=child(3.005);assert.equal(a.props.time,2.99);assert.equal(b.props.time,3.005);assert.equal(a.props.falling,true);
 const impact=child(landsAt);assert.equal(impact.props.falling,false);assert.equal(impact.props.time,landsAt);
 assert.equal(child(3.012).props.time,landsAt);assert.equal(child(landsAt+1),null);assert.equal(torrent.TorrentArt({torrent:null,time:4}),null);
});

test('guardian shots paint over enemies while guardian bodies keep their layer',()=>{
 let battle=newBattle('active');
 battle=launchSpell(battle,80,'#fff','snowman');
 battle=launchSpell(battle,80,'#fff','scorchy');
 battle=launchSpell(battle,80,'#fff','shroomy');
 for(const guardian of [battle.snowman!,battle.scorchy!,battle.shroomy!]){
  guardian.shot={x:guardian.x,targetId:battle.enemies[0].id,started:0};
 }
 const rendered=markup(art('World').World,{battle,color:'#fff',burst:0});
 assert.doesNotMatch(rendered,/aria-label="Shroomy health"/);
 assert.match(rendered,/transform="translate\(300 475\) scale\(1\.1\)" pointer-events="none" aria-label="Shroomy guardian"/);
 const enemy=rendered.indexOf('aria-label="Enemy"');
 assert.ok(enemy>=0);
 for(const name of ['Snowman guardian','Scorchy guardian','Shroomy guardian']){
  const position=rendered.indexOf(`aria-label="${name}"`);
  assert.ok(position>=0&&position<enemy);
 }
 for(const name of ['Snowball','Scorchy fireball','Shroomy spore shot']){
  assert.ok(rendered.indexOf(`aria-label="${name}"`)>enemy);
 }
});

test('two spore stacks double the visible particles around an enemy',()=>{
 const shroomy=art('ShroomyArt');
 const enemy=newBattle('active').enemies[0], spore={quality:80,damage:5,nextTick:2,ticks:10};
 const counts=[0,1,2].map(count=>(markup(shroomy.ShroomySporesArt,{enemy:{...enemy,spores:Array(count).fill(spore)},time:1}).match(/<circle/g)??[]).length);
 assert.deepEqual(counts,[0,6,12]);
});

test('Carve renders only the blackout behind characters and health bars, without attack hashtags',()=>{
 const {CarveDarkness}=art('CarveArt');
 const World=art('World').World;
 for(const quality of [45,60,70,80]){
  const battle=launchSpell(newBattle('active','pack',()=>0),quality,'#888','carve');
  const world=markup(World,{battle,color:'#fff',burst:0});
  const backdrop=world.indexOf('aria-label="Carve blackout backdrop"');
  assert.ok(backdrop>=0);assert.ok(world.indexOf('aria-label="Fila, a little pixel witch holding a paintbrush"')>backdrop);
  assert.ok(world.indexOf('aria-label="Enemy"')>backdrop);
  assert.ok(world.indexOf('fill="#d68c88"')>backdrop);
  assert.doesNotMatch(world,/Carve sigils|M-5-16V16 M5-16V16/);
 }
 assert.match(markup(CarveDarkness,{elapsed:0,viewTop:100,viewHeight:410}),/fill="#000"/);
 assert.match(markup(CarveDarkness,{elapsed:1.19,viewTop:100,viewHeight:410}),/fill="#000"/);
 assert.equal(markup(CarveDarkness,{elapsed:1.2,viewTop:100,viewHeight:410}),'');
});

test('Ghost Hand renders a white hand and the spell trace, without a floating name banner',()=>{
 const GhostHandDrawing=art('GhostHandDrawing').GhostHandDrawing;
 const battle={...newBattle('active'),ghostHand:{spellId:'water',quality:80,castAt:.7,cast:false},time:.35};
 const presentation={subscribe:()=>()=>{},getSnapshot:()=>battle};
 const rendered=markup(GhostHandDrawing,{presentation});
 assert.match(rendered,/fill="#fff" fill-opacity="1" stroke="#888"/);
 assert.match(rendered,/<polyline/);assert.doesNotMatch(rendered,/<span/);
 const cast=markup(GhostHandDrawing,{presentation:{...presentation,getSnapshot:()=>({...battle,time:.7,ghostHand:{...battle.ghostHand,cast:true}})}});
 assert.doesNotMatch(cast,/<span/);assert.match(cast,/<polyline/);
});


test('all seven creator-drawn relics render the correct cell of one compact content-fingerprinted atlas',()=>{
 const {RelicIcon}=art('RelicIcon');
 const names={blackFlash:[0,0],bookWorm:[1,0],filadoraRobes:[2,0],hazardousVials:[3,0],midnightStone:[0,1],ordinaryFern:[1,1],sunAmulet:[2,1]};
 assert.deepEqual(RELIC_ATLAS_CELLS,names);
 assert.equal(RELIC_ATLAS_CELL_SIZE,192);assert.equal(RELIC_ATLAS_COLUMNS,4);assert.equal(RELIC_ATLAS_ROWS,2);
 for(const [relic,[col,row]] of Object.entries(names)){
  const rendered=markup(RelicIcon,{relic}),style=relicAtlasStyle(relic as RelicId)!;
  assert.match(rendered,/class="relic-custom-art"/);assert.doesNotMatch(rendered,/<img/);
  assert.match(rendered,/aria-hidden="true"/);
  assert.ok(style.backgroundImage.includes(RELIC_ATLAS_URL));
  assert.equal(style.backgroundSize,'400% 200%');
  assert.equal(style.backgroundPosition,`${col*100/3}% ${row*100}%`);
 }
 const dir=new URL('../web/public/relics/',import.meta.url),filename=RELIC_ATLAS_URL.split('/').at(-1)!;
 assert.deepEqual(readdirSync(dir),[filename]);
 const asset=readFileSync(new URL(filename,dir));
 assert.equal(asset.subarray(0,4).toString(),'RIFF');assert.equal(asset.subarray(8,12).toString(),'WEBP');
 assert.equal(filename,`atlas-${createHash('sha256').update(asset).digest('hex').slice(0,16)}.webp`);
 assert.ok(asset.length<50000);
 assert.equal(relicAtlasStyle('moonAmulet'),undefined);
 assert.doesNotMatch(markup(RelicIcon,{relic:'moonAmulet'}),/relic-custom-art/);
 assert.match(markup(RelicIcon,{relic:'blackStardust'}),/<svg/);
});


test('Wish shows the same rising stat cards as the Goblin King over Filadora, once each, then disappears',()=>{
 const {World}=art('World');
 const cast=launchSpell(newBattle('active'),80,'#888','constellation');
 assert.ok(cast.constellation);
 // Armor may already have been spent by the time the notice appears: report the grant.
 const battle={...cast,constellation:{...cast.constellation!,armor:0}};
 const render=(age:number)=>markup(World,{battle:{...battle,time:battle.constellation.castAt+CONSTELLATION_SILHOUETTE_SECONDS+age},color:'#fff',burst:0});
 assert.doesNotMatch(render(-.01),/goblin-king-buff-notice/);
 const labels=['Bonus Armor +11','Dmg+22%','Knockback+15%'];
 for(const [i,label] of labels.entries()){
  const html=render(i*.8+.1);
  assert.ok(html.includes(label));assert.match(html,/goblin-king-buff-rise/);assert.match(html,/goblin-king-buff-notice/);
  assert.match(html,/<foreignObject x="143" y="270" width="204" height="36">/);
  for(const other of labels.filter(x=>x!==label))assert.ok(!html.includes(other));
 }
 assert.doesNotMatch(render(2.41),/goblin-king-buff-notice/);
});
