import {rawSpellKnockback} from '../src/battle.ts';
import {roundKnockback} from '../src/magic.ts';
import {isGuardianSpell} from '../src/guardian.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRun,enterNode,RELICS,ROUTE,battleForRun,buy,type Run} from '../src/run.ts';
import {SPELLS,PLAYER_SPELLS,power,spellPower} from '../src/magic.ts';
import {newBattle,hitWithSpell,spellDamage,spellKnockback,stepBattle,burnDamage,ENEMY_BACK_X,CONTACT_X,drinkPotion,RARE_POTIONS,type Potion} from '../src/battle.ts';

test('merchant always rolls two distinct potions and relics plus one random spell offer, preferring unowned items',()=>{
 for(const roll of [0,.25,.5,.85,.999])for(const complete of [false,true]){
  const run:Run={...newRun(),screen:'map',node:2,relics:complete?Object.keys(RELICS) as Run['relics']:[],spells:complete?SPELLS.map(s=>s.id):['water','fire','nature']};
  const shop=enterNode(run,()=>roll);assert.equal(shop.stock.length,5);
  for(const kind of ['potion','randomSpell','relic']){const items=shop.stock.filter(s=>s.kind===kind);const expected=kind==='randomSpell'?1:2;assert.equal(items.length,expected);assert.equal(new Set(items.map(s=>s.item)).size,expected);}
  if(!complete)assert.ok(shop.stock.filter(s=>s.kind==='spell').every(s=>!run.spells.includes(s.item as any)));
  assert.equal(enterNode(shop,()=>0),shop); // purchases never reroll stock
  if(complete)for(const item of shop.stock.filter(s=>s.kind!=='potion')){const rich={...shop,gold:1000};assert.equal(buy(rich,item.id),rich);}
 }
});
test('both merchants charge rarity-based spell and relic prices, keep potion prices, and enforce exact purchase balances',()=>{
 for(const node of ROUTE.flatMap((entry,i)=>entry.kind==='shop'?[i]:[]))for(const roll of [0,.5,.99])for(const complete of [false,true]){
  const r=enterNode({...newRun(),screen:'map',node,gold:1000,potions:{heal:0,freeze:0,ink:0},spells:complete?SPELLS.map(s=>s.id):newRun().spells},()=>roll);
  for(const item of r.stock){
   if(complete&&item.kind==='randomSpell'){assert.equal(buy(r,item.id),r);continue;}
   const price=item.kind==='randomSpell'?100:item.kind==='spell'?(SPELLS.find(s=>s.id===item.item)!.rarity==='Legendary'?150:SPELLS.find(s=>s.id===item.item)!.rarity==='Uncommon'?100:45):item.kind==='relic'?{Common:50,Uncommon:70,Legendary:85,Keepsake:45}[RELICS[item.item as keyof typeof RELICS].rarity]:RARE_POTIONS.includes(item.item as Potion)?36:18;
   assert.equal(item.price,price);
   const paid=buy(r,item.id);assert.equal(paid.gold,1000-price);assert.equal(paid.stock.find(s=>s.id===item.id)?.sold,true);assert.equal(buy(paid,item.id),paid);
   const poor={...r,gold:price-1};assert.equal(buy(poor,item.id),poor);
  }
 }
});
test('new trail encounter spawns one neutral rocky slime with 165 HP and opening grace',()=>{
 const node=ROUTE.findIndex(n=>n.kind==='battle'&&n.encounter==='rock');assert.ok(node>=0);
 const b=battleForRun({...newRun(),node},()=>0);assert.equal(b.enemies.length,1);assert.equal(b.enemies[0].element,'Neutral');assert.equal(b.enemies[0].hp,165);assert.equal(b.enemies[0].maxHP,165);assert.equal(b.enemies[0].rocky,true);assert.equal(b.approachAt,2);
 for(const spell of SPELLS)assert.equal(spellDamage(b.enemies[0],80,spell.id),spellDamage({element:'Neutral'},80,spell.id));
});
test('rocky trait halves Faint direct damage and removes all Faint knockback, even with bonuses, except fixed Eruption push',()=>{
 for(const spell of PLAYER_SPELLS.filter(s=>!isGuardianSpell(s.id)&&s.id!=='torrent'&&s.id!=='alchemize'&&s.id!=='constellation'&&s.id!=='chronos'&&s.id!=='firestorm'&&s.id!=='bog'&&s.id!=='toxicTwig'&&s.id!=='carve'&&!['flameBlade','puddleGuard','thistleBush'].includes(s.id)))for(const quality of [48,59,60,69,70,79,80,100]){
  const b=newBattle('active','rock');b.enemies[0].x=350;
  let hit=hitWithSpell(b,quality,spell.id);
  if(spell.id==='eruption')for(let i=0;i<8;i++)hit=stepBattle(hit,.1);
  const rock=hit.enemies[0];const factor=spell.id==='bolt'?1.35:spell.id==='tidalcrest'?(1.265*.95):spell.id==='wave'||spell.id==='leaf'?1.1:1;
  const precision=['water','fire','nature','eruption','wave','leaf','bolt'].includes(spell.id)?1e6:1;assert.ok(Math.abs(b.enemies[0].hp-rock.hp-Math.round(precision*spellPower(spell.id==='wave'||spell.id==='leaf'?'water':spell.id==='bolt'?'fire':spell.id,quality)*factor*(quality<60?.5:quality<70?.75:1))/precision)<1e-8);
  if(spell.id==='eruption')assert.equal(rock.push?.to,360);
  else if(quality<60){assert.equal(rock.push,null);assert.equal(spellKnockback(quality,spell.id,9,'Neutral',true),0);}else assert.ok(rock.push&&rock.push.to>350);
 }
});
test('Faint casts cannot interrupt rocky attacks or restart existing push, but Steady casts can',()=>{
 const b=newBattle('active','rock');b.enemies[0]={...b.enemies[0],x:CONTACT_X,attackAt:.1};
 const faint=hitWithSpell(b,59,'water');assert.equal(faint.enemies[0].attackAt,.1);assert.equal(faint.enemies[0].push,null);
 const steady=hitWithSpell(b,60,'water');assert.equal(steady.enemies[0].attackAt,null);assert.ok(steady.enemies[0].push);
 const again=hitWithSpell(steady,59,'water');assert.deepEqual(again.enemies[0].push,steady.enemies[0].push);
});
test('any rocky enemy ignores Faint spell effects but still accepts potions',()=>{
 const b=newBattle('active','elite');b.enemies[0].rocky=true;
 const hit=hitWithSpell(b,59,'bolt');assert.equal(hit.enemies[0].burn,null);assert.equal(burnDamage(59,'Neutral',true),0);
 assert.equal(hitWithSpell(b,59,'leaf').enemies[0].slowUntil,0);
 const potion=drinkPotion(b,'freeze');let frozen=potion;for(let i=0;i<70;i++)frozen=stepBattle(frozen,.01);assert.ok(frozen.freezeUntil>frozen.time);
});

test('Steady rocky defense reduces damage and knockback by exactly 25 percent before rounding',()=>{
 for(const spell of PLAYER_SPELLS.filter(s=>!isGuardianSpell(s.id)&&s.id!=='torrent'&&s.id!=='alchemize'&&s.id!=='constellation'&&s.id!=='chronos'&&s.id!=='firestorm'&&s.id!=='bog'&&s.id!=='toxicTwig'&&s.id!=='carve'&&!['flameBlade','puddleGuard','thistleBush'].includes(s.id)))for(const q of [60,69,70,79,80,100]){
  const b=newBattle('active','rock'),e=b.enemies[0];e.x=350;
  let hit=hitWithSpell(b,q,spell.id);
  if(spell.id==='eruption')for(let i=0;i<8;i++)hit=stepBattle(hit,.1);
  const mult=q<70?.75:1;
  const expected=spell.id==='eruption'?10:roundKnockback(rawSpellKnockback(q,spell.id,1,'Neutral')*mult);
  assert.ok(Math.abs(hit.enemies[0].push!.to-Math.min(ENEMY_BACK_X,e.x+expected))<1e-8);
  const factor=spell.id==='bolt'?1.35:spell.id==='tidalcrest'?(1.265*.95):spell.id==='wave'||spell.id==='leaf'?1.1:1;
  const precision=['water','fire','nature','eruption','wave','leaf','bolt'].includes(spell.id)?1e6:1;assert.equal(spellDamage(e,q,spell.id,1.15,2),Math.round(precision*spellPower(spell.id==='wave'||spell.id==='leaf'?'water':spell.id==='bolt'?'fire':spell.id,q)*factor*1.15*(spell.id==='eruption'?1.136:spell.id==='bolt'?1.15:['water','fire','nature','wave','leaf','sneakyVine'].includes(spell.id)?1.2:spell.id==='tidalcrest'?1.2:1.25)*mult)/precision);
 }
});
test('rocky Faint immunity never applies or refreshes statuses, and does not cleanse earlier good casts',()=>{
 const b=newBattle('active','rock');b.amulets={sun:true,moon:true,twilight:true};
 for(const s of SPELLS){const hit=hitWithSpell(b,59,s.id,1,()=>0).enemies[0];assert.equal(hit.burn,null);assert.equal(hit.slowUntil,0);assert.equal(hit.rootUntil,0);}
 const strong=hitWithSpell(hitWithSpell(hitWithSpell(b,70,'bolt'),70,'nature',1,()=>0),70,'leaf',1,()=>0);
 strong.time=.1;
 for(const s of SPELLS){const e=hitWithSpell(strong,59,s.id,1,()=>0).enemies[0];assert.deepEqual(e.burn,strong.enemies[0].burn);assert.equal(e.slowUntil,strong.enemies[0].slowUntil);assert.equal(e.rootUntil,strong.enemies[0].rootUntil);}
 for(const q of [60,69,70]){assert.ok(hitWithSpell(b,q,'bolt').enemies[0].burn);assert.equal(hitWithSpell(b,q,'nature',1,()=>0).enemies[0].rootUntil,1.5);assert.equal(hitWithSpell(b,q,'leaf').enemies[0].slowUntil,q===60?4.1:q===69?5:5.1);}
 assert.equal(burnDamage(60,'Neutral',true),15*1.35*.75/12);
});
test('rock slimes have 20 base speed compared with elemental slime 23, including while slowed',()=>{
 for(const slow of [false,true])for(const difficulty of [1,1.2]){
  const rock=newBattle('active','rock'),regular=newBattle('active','slime',()=>0);
  for(const b of [rock,regular]){b.approachAt=0;b.difficulty=difficulty;if(slow)b.enemies[0].slowUntil=4;}
  const rockTravel=rock.enemies[0].x-stepBattle(rock,.1).enemies[0].x,regularTravel=regular.enemies[0].x-stepBattle(regular,.1).enemies[0].x;
  assert.ok(Math.abs(rockTravel-regularTravel*20/23)<1e-8);
 }
});

