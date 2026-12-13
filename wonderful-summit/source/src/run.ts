import type {EnemyTipId} from './enemyIntroductions.ts';
import {BASE_PLAYER_HEALTH,healingPotionAmount,campHealingAmount,playerMaxHealth} from './playerHealth.ts';
import {MIN_CAST_QUALITY} from './quality.ts';
import {pickByRarity,type RelicRarity,type SpellRarity} from './rarity.ts';
import {rollTrailEvent,forgottenCampsiteOutcome,heartRockReward,type TrailEventId,type TrailEventState} from './events.ts';
import {worstDrawing,bestDrawing,type PlayerDrawing} from './drawings.ts';
import {SPELLS,PLAYER_SPELLS,isUpgradableSpell,type SpellId} from './magic.ts';
import {newBattle,scheduleGhostHand,COMMON_POTIONS,RARE_POTIONS,SHOP_POTIONS,potionPrice,rollRewardPotion,POTION_IDS,type BottledSpell,type PotionCounts,type Battle,type Potion,type Encounter} from './battle.ts';
export type RelicId='amber'|'moss'|'feather'|'bell'|'moon'|'sunAmulet'|'moonAmulet'|'twilightAmulet'|'twillyScarf'|'birkinStock'|'midnightStone'|'lotus'|'colorfulRock'|'impossibleShale'|'forgivingCalculus'|'blackStardust'|'sevenLeafClover'|'artisanRobes'|'filadoraRobes'|'perfectedSphere'|'coinpurse'|'untouchedBox'|'bookWorm'|'hazardousVials'|'ordinaryFern'|'blackFlash'|'mindRune'|'snaily'|'fireFriend'|'glitterPowder'|'ghostHand'|'magicMissile';
export const RELICS:Record<RelicId,{rarity:RelicRarity;name:string;icon:string;description:string}>={fireFriend:{rarity:'Uncommon',name:'Fire Friend',icon:'🔥',description:"Increase burn damage by 40%."},snaily:{rarity:'Uncommon',name:'Snaily',icon:'🐌',description:'Increases the slowing effects of spells'},blackFlash:{rarity:'Common',name:'Black Flash',icon:'ϟ',description:"Certain beautifully cast spells have a small chance to black flash, enhancing damage and knockback extraordinarily."},mindRune:{rarity:'Legendary',name:'Mind Rune',icon:'ᛗ',description:"Cast spells 12% faster."},ordinaryFern:{rarity:'Common',name:'Ordinary Fern',icon:'❧',description:'Gain 20% bonus spell damage. Each additional non-starter spell halves this bonus.'},bookWorm:{rarity:'Common',name:'Book Worm',icon:'▤',description:"Each new spell learned (besides starter spells) adds +3% spell damage."},hazardousVials:{rarity:'Common',name:'Hazardous Vials',icon:'⚗',description:"Whenever a potion is used, deal slight damage and knock back to all enemies."},coinpurse:{rarity:'Keepsake',name:'Theodora’s Coinpurse',icon:'◈',description:"Gain 60 gold upon collection. Thanks Theodora!"},untouchedBox:{rarity:'Keepsake',name:'Untouched Box',icon:'▣',description:'Upon collection, receive one random non-keepsake relic.'},perfectedSphere:{rarity:'Legendary',name:'Perfected Sphere',icon:'◉',description:"All spells deal 15% more damage... as long as you **never** fizzle."},filadoraRobes:{rarity:'Starter',name:'Filadora’s Robes',icon:'♜',description:"Filadora gains +2% spell damage whenever a spell is cast wonderfully for the first time. (Wonderful spell casts achieved with accuracy boosts do not count)"},forgivingCalculus:{rarity:'Legendary',name:'Forgiving Calculus',icon:'∫',description:"Adds 3% spell accuracy to all spells cast."},blackStardust:{rarity:'Legendary',name:'Perfected Spheredust',icon:'◌',description:"Your first fizzle each combat deals slight damage and knockback to all enemies."},sevenLeafClover:{rarity:'Uncommon',name:'7 Leaf Clover',icon:'☘',description:'If you cast 6 consecutive competent spells in a row, your 7th spell has +7% spell quality.'},artisanRobes:{rarity:'Legendary',name:'Artisan Robes',icon:'♜',description:"Replaces Filadora's Robes. The first time a spell is cast wonderfully, Filadora gains a permanent 4% spell damage boost, including spells already earned."},lotus:{rarity:'Uncommon',name:'Blooming Lotus',icon:'❀',description:'Your first offensive spell each combat deals 25% extra damage.'},colorfulRock:{rarity:'Uncommon',name:'Colorful Rock',icon:'◈',description:'Spells deal 15% more damage when their element differs from your last played spell.'},impossibleShale:{rarity:'Uncommon',name:'Impossible Shale',icon:'⬢',description:'Attackers are permanently cursed, taking 4 damage every second. Breaks after 3 contacts.'},midnightStone:{rarity:'Common',name:'Midnight Stone',icon:'⬟',description:'This dark stone reacts to ink, giving spells more power the more ink used.'},amber:{rarity:'Keepsake',name:"Madora’s Earring",icon:'◆',description:'All spells deal 5% more damage.'},moss:{rarity:'Keepsake',name:'Moss Locket',icon:'❧',description:'Recover 4 health after every victory.'},feather:{rarity:'Keepsake',name:'Giant Inkwell',icon:'⌁',description:"Gain 20 ink capacity."},bell:{rarity:'Common',name:'Glass Bell',icon:'♧',description:"Once per combat, the first enemy to hit you gets pushed back extra far."},moon:{rarity:'Common',name:'Gravity Needle',icon:'☾',description:"All spells deal an extra 10% knockback."},sunAmulet:{rarity:'Common',name:'Sun Amulet',icon:'☀',description:'Fire spells cast at Steady or better deal 10% more damage. Hearthspark also deals 30% of hit damage as burn over 3 seconds. Fire enemies cannot be burned.'},moonAmulet:{rarity:'Common',name:'Moon Amulet',icon:'☽',description:'Water spells cast at Steady or better deal 10% more damage. Dewdrop also gains 15% knockback.'},twilightAmulet:{rarity:'Common',name:'Twilight Amulet',icon:'✺',description:"Nature spells cast at Steady or better deal 10% more damage. Little Sprout also has a 50% chance to briefly root enemies. Nature enemies escape roots twice as fast."},twillyScarf:{rarity:'Uncommon',name:"Belladora's Twilly Scarf",icon:'⋈',description:"Every combat victory guarantees a potion reward."},birkinStock:{rarity:'Common',name:'Birkin-Stock',icon:'▣',description:'Belladora holds 2 additional potions. Who\'s a good purse!'},glitterPowder:{rarity:'Common',name:'Glitter Powder',icon:'✨',description:"Upon collection, upgrade a random spell in your Spellbook."},ghostHand:{rarity:'Legendary',name:'Ghost Hand',icon:'👻',description:"At the start of each combat, wonderfully casts a random spell from the full spell catalog, excluding starter spells and Ender."},magicMissile:{rarity:'Common',name:'Magic Missile',icon:'✷',description:"Once per combat, a magic missle will home in on an approaching enemy to deal moderate damage and knockback."}};
export const BEGINNER_SPELLS:SpellId[]=['water','fire','nature'];
const GHOST_HAND_SPELLS=PLAYER_SPELLS.map(spell=>spell.id).filter(id=>id!=='ender'&&!BEGINNER_SPELLS.includes(id));
const CAMP_REST_PHRASES=['Cozy!','Phew!','Ahh... needed that',':)'] as const;
export const STARTER_RELICS:RelicId[]=['amber','moss','feather','coinpurse','untouchedBox'];
export const ROUTE=[{kind:'battle',name:'Meadow crossing',icon:'sword',encounter:'slime'},{kind:'battle',name:'Twin thicket',icon:'sword',encounter:'pack'},{kind:'shop',name:'Sea Merchant',icon:'$'},{kind:'battle',name:'Goblin lookout',icon:'♜',elite:true,encounter:'elite'},{kind:'camp',name:'Firefly campsite',icon:'campfire'},{kind:'battle',name:'The upper meadow',icon:'sword',encounter:'upperMeadow'},{kind:'battle',name:'Rocky clearing',icon:'♜',elite:true,encounter:'rock'},{kind:'event',name:'Random event',icon:'?'},{kind:'battle',name:'Woodland barricade',icon:'sword',encounter:'shieldPack'},{kind:'shop',name:'Sea Merchant',icon:'$'},{kind:'camp',name:'Mossy grove campsite',icon:'campfire'},{kind:'battle',name:'Slime Mother',icon:'♛',encounter:'mother'},{kind:'battle',name:'Rock and web',icon:'sword',encounter:'rockSpider'},{kind:'battle',name:'Rockweb nest',icon:'sword',encounter:'rockWebNest'},{kind:'battle',name:'Webbed ambush',icon:'♜',elite:true,encounter:'spiderGoblinElite'}] as const;
export const ACT_ONE_BOSS=ROUTE.findIndex(node=>node.kind==='battle'&&node.encounter==='mother');
export function isEliteNode(node:number){const entry=ROUTE[node];return !!entry&&'elite' in entry&&entry.elite;}
export function encounterGold(node:number,random:()=>number=Math.random){
 const encounter=ROUTE[node];if(!encounter||encounter.kind!=='battle')return 0;
 if(encounter.encounter==='mother')return 54;
 const minimum=isEliteNode(node)?37:27;
 return Math.round((minimum+Math.max(0,Math.min(5,Math.floor(random()*6))))*.9);
}
export type RunScreen='opening'|'menu'|'tutorial'|'sister'|'map'|'battle'|'rewards'|'shop'|'camp'|'event'|'complete'|'defeat';
export type Stock={id:string;kind:'spell'|'potion'|'relic'|'randomSpell';item:SpellId|Potion|RelicId|'randomSpell';price:number;sold:boolean};
export type Reward={spellSkipped?:boolean;gold:number;potion:Potion|null;offers:SpellId[];relic:RelicId|null;goldClaimed:boolean;potionStatus:'pending'|'collected'|'skipped';relicClaimed:boolean;learned:SpellId|null};
export type Run={seenEnemyTips?:EnemyTipId[];actOneOnly:boolean;glitterUpgradedSpell?:SpellId;maxHealth?:number;playMode?:'apprentice'|'expert';bossEncounter?:'mother'|'goblinKing';trailEventId?:TrailEventId;pendingSpellOffers?:SpellId[];reviewedSpells:SpellId[];keepsakeOffers:RelicId[];wonderfulSpells:SpellId[];stellarReady:boolean;developerTrailUnlocked:boolean;event:TrailEventState|null;bestDrawing:PlayerDrawing|null;worstDrawing:PlayerDrawing|null;shaleContacts:number;screen:RunScreen;node:number;health:number;gold:number;combats:number;spells:SpellId[];upgrades:Partial<Record<SpellId,number>>;relics:RelicId[];potions:PotionCounts;bottledSpells:BottledSpell[];pendingBottle:boolean;furyReady:boolean;reward:Reward|null;stock:Stock[];campUsed:boolean;campRestMessage?:typeof CAMP_REST_PHRASES[number]};
export function newRun():Run{return{seenEnemyTips:[],actOneOnly:true,pendingSpellOffers:[],reviewedSpells:[...BEGINNER_SPELLS],keepsakeOffers:[],wonderfulSpells:[],stellarReady:false,developerTrailUnlocked:false,event:null,bestDrawing:null,worstDrawing:null,shaleContacts:0,screen:'opening',node:0,health:BASE_PLAYER_HEALTH,gold:50,combats:0,spells:[...BEGINNER_SPELLS],upgrades:{},relics:['filadoraRobes'],potions:{heal:0,freeze:0,ink:0},bottledSpells:[],pendingBottle:false,furyReady:false,reward:null,stock:[],campUsed:false};}
export function finishOpening(run:Run):Run{return run.screen==='opening'?{...run,screen:'menu'}:run;}
export function rollKeepsakeOffers(random:()=>number=Math.random):RelicId[]{
 const pool=[...STARTER_RELICS],offers:RelicId[]=[];
 while(offers.length<3&&pool.length){const index=Math.max(0,Math.min(pool.length-1,Math.floor(random()*pool.length)));offers.push(pool.splice(index,1)[0]);}
 return offers;
}
export function selectMode(run:Run,mode:'new'|'tutorial'|'apprentice'|'expert',random:()=>number=Math.random):Run{return run.screen==='menu'?{...newRun(),...(mode==='tutorial'?{gold:0}:{}),...(mode==='apprentice'?{potions:{theodoraHeal:1,heal:0,freeze:0,ink:0}}:{}),playMode:mode==='apprentice'?'apprentice':'expert',keepsakeOffers:mode!=='tutorial'?rollKeepsakeOffers(random):[],screen:mode!=='tutorial'?'sister':'tutorial'}:run;}
export function returnToMenu():Run{return{...newRun(),screen:'menu'};}
const pick=<T,>(list:readonly T[],random:()=>number)=>list[Math.min(list.length-1,Math.floor(random()*list.length))];
const SPELL_WEIGHTS:Record<SpellRarity,number>={Common:90,Uncommon:90,Legendary:10};
const RELIC_WEIGHTS:Record<RelicRarity,number>={Common:53,Uncommon:33,Legendary:14,Keepsake:0,Starter:0};
const spellRarity=(id:SpellId)=>SPELLS.find(s=>s.id===id)!.rarity;
const pickSpell=(items:SpellId[],random:()=>number)=>pickByRarity(items,spellRarity,SPELL_WEIGHTS,random);
const pickRelic=(items:RelicId[],random:()=>number)=>pickByRarity(items,id=>RELICS[id].rarity,RELIC_WEIGHTS,random);
export function spellPrice(id:SpellId){return spellRarity(id)==='Legendary'?150:spellRarity(id)==='Uncommon'?100:45;}
export function relicPrice(id:RelicId){return {Common:50,Uncommon:70,Legendary:85,Keepsake:45,Starter:0}[RELICS[id].rarity];}
export function rollActOneBoss(random:()=>number=Math.random){return random()<.5?'mother':'goblinKing';}
export function startRun(run:Run,relic:RelicId,random:()=>number=Math.random):Run{
 if(run.screen!=='sister'||!run.keepsakeOffers.includes(relic))return run;
 const next=acquireRelic({...run,bossEncounter:rollActOneBoss(random),screen:'map',spells:[...BEGINNER_SPELLS],relics:['filadoraRobes']},relic,random);
 return {...next,trailEventId:rollTrailEvent(random).id};
}
export function potionCapacity(run:Pick<Run,'relics'>){return run.relics.includes('birkinStock')?5:3;}
// Expand every bottle into a separate slot, including duplicate potion types.
export function potionSlots(potions:PotionCounts,capacity:number):(Potion|null)[]{const bottles=POTION_IDS.flatMap(id=>Array.from({length:potions[id]??0},()=>id));return [...bottles,...Array.from({length:Math.max(0,capacity-bottles.length)},()=>null)];}
export function potionCount(run:Run){return Object.values(run.potions).reduce((a,b)=>a+b,0);}
export function enterNode(run:Run,random:()=>number=Math.random):Run{
 if(run.pendingBottle||(run.pendingSpellOffers?.length??0)>0||run.screen!=='map'||run.node<0||run.node>(run.actOneOnly?ACT_ONE_BOSS:ROUTE.length-1))return run;
 const node=ROUTE[run.node];
 if(node.kind==='battle')return{...run,screen:'battle'};
 if(node.kind==='event'){
  const event:TrailEventState=run.trailEventId?{id:run.trailEventId,outcome:'pending'}:rollTrailEvent(random);
  return {...run,screen:'event',trailEventId:event.id,event,campUsed:false,campRestMessage:undefined};
 }
 if(node.kind==='camp')return{...run,screen:'camp',campUsed:false,campRestMessage:undefined};
 const allRelics=(Object.keys(RELICS) as RelicId[]).filter(id=>relicCanDrop(run,id)&&!(id==='impossibleShale'&&run.shaleContacts>=3));
 // Relics prefer unowned items; each merchant has one sealed spell offer.
 const chooseTwo=(all:RelicId[],unowned:RelicId[])=>{const result:RelicId[]=[];while(result.length<2){const preferred=unowned.filter(x=>!result.includes(x)),pool=preferred.length?preferred:all.filter(x=>!result.includes(x));result.push(pickRelic(pool,random));}return result;};
 const stock:Stock[]=[pick(COMMON_POTIONS,random),pick(RARE_POTIONS,random)].map(item=>({id:`potion-${item}`,kind:'potion',item,price:potionPrice(item),sold:false}));
 stock.push({id:'random-spell',kind:'randomSpell',item:'randomSpell',price:100,sold:false});
 for(const item of chooseTwo(allRelics,allRelics.filter(id=>!run.relics.includes(id))))stock.push({id:`relic-${item}`,kind:'relic',item,price:relicPrice(item),sold:false});
 return{...run,screen:'shop',stock};
}
export function battleForRun(run:Run,random:()=>number=Math.random):Battle{
 const node=ROUTE[run.node];const battle=newBattle('active',node.kind==='battle'?(node.encounter==='mother'?run.bossEncounter??'mother':node.encounter) as Encounter:'slime',random,true);
 const configured:Battle={...battle,apprenticeCrowdSlow:run.playMode==='apprentice',magicMissile:run.relics.includes('magicMissile')?{phase:'armed'}:undefined,fireFriend:run.relics.includes('fireFriend'),snaily:run.relics.includes('snaily'),blackFlash:{enabled:run.relics.includes('blackFlash'),chain:false},potionCapacity:potionCapacity(run),hazardousVials:run.relics.includes('hazardousVials'),stellarReady:run.stellarReady,robes:{enabled:run.relics.includes('filadoraRobes')||run.relics.includes('artisanRobes'),artisan:run.relics.includes('artisanRobes'),spells:[...run.wonderfulSpells]},castingRelics:{...battle.castingRelics,calculus:run.relics.includes('forgivingCalculus'),sphere:run.relics.includes('perfectedSphere'),stardust:run.relics.includes('blackStardust'),clover:run.relics.includes('sevenLeafClover')},bestDrawing:run.bestDrawing,worstDrawing:run.worstDrawing,lotus:run.relics.includes('lotus'),lotusReady:run.relics.includes('lotus'),colorful:run.relics.includes('colorfulRock'),shaleActive:run.relics.includes('impossibleShale')&&run.shaleContacts<3,shaleContacts:run.shaleContacts,furyReady:run.furyReady,midnightStone:run.relics.includes('midnightStone'),amulets:{sun:run.relics.includes('sunAmulet'),moon:run.relics.includes('moonAmulet'),twilight:run.relics.includes('twilightAmulet')},maxHealth:playerMaxHealth(run),playerHP:run.health,potions:{...run.potions},bottledSpells:run.bottledSpells.map(s=>({...s})),upgrades:{...run.upgrades},damageBonus:runDamageBonus(run),pushBonus:run.relics.includes('moon')?1.1:1,firstHitPush:run.relics.includes('bell')?80:0};
 return run.relics.includes('ghostHand')?scheduleGhostHand(configured,GHOST_HAND_SPELLS,random):configured;
}
export function finishBattle(run:Run,battle:Battle,random:()=>number=Math.random):Run{
 if(run.screen!=='battle'||!['victory','defeat'].includes(battle.phase))return run;
 const carried={...run,relics:combatRelicIds(run.relics,battle),worstDrawing:worstDrawing(run.worstDrawing,battle.worstDrawing),wonderfulSpells:[...battle.robes.spells],stellarReady:battle.stellarReady,bestDrawing:bestDrawing(run.bestDrawing,battle.bestDrawing),shaleContacts:battle.shaleContacts,furyReady:battle.furyReady,health:battle.playerHP,potions:{...battle.potions},bottledSpells:battle.bottledSpells.map(s=>({...s}))};
 if(battle.phase==='defeat')return{...carried,screen:'defeat'};
 const combats=run.combats+1;
 const potion=(run.relics.includes('twillyScarf')||random()<.35)?rollRewardPotion(random):null;
 const offers:SpellId[]=(combats-1)%4===0?rollSpellOffers(run,random):[];
 const boss=battle.encounter==='mother'||battle.encounter==='goblinKing';
 const relic=boss||isEliteNode(run.node)?rollUnownedRelic(carried,random):null;
 const gold=encounterGold(run.node,random);
 return{...carried,screen:'rewards',combats,health:Math.min(playerMaxHealth(run),battle.playerHP+(run.relics.includes('moss')?4:0)),reward:{gold,potion,offers,relic,goldClaimed:false,potionStatus:potion?'pending':'skipped',relicClaimed:!relic,learned:null}};
}
export function claimGold(run:Run):Run{
 const r=run.reward;if(run.screen!=='rewards'||!r||r.goldClaimed)return run;
 return{...run,gold:run.gold+r.gold,reward:{...r,goldClaimed:true}};
}
export function claimPotion(run:Run,replacement?:Potion):Run{
 const r=run.reward;if(run.pendingBottle||(run.pendingSpellOffers?.length??0)>0||run.screen!=='rewards'||!r||!r.potion||r.potionStatus!=='pending')return run;
 const potions={...run.potions},replacing=potionCount(run)>=potionCapacity(run);
 if(replacing){if(!replacement||!(potions[replacement]??0))return run;potions[replacement]=(potions[replacement]??0)-1;}
 potions[r.potion]=(potions[r.potion]??0)+1;
 return{...run,potions,bottledSpells:replacing&&replacement==='spellBottle'?run.bottledSpells.slice(1):run.bottledSpells,pendingBottle:r.potion==='spellBottle',reward:{...r,potionStatus:'collected'}};
}
export function claimRelic(run:Run,random:()=>number=Math.random):Run{
 const r=run.reward;if(run.screen!=='rewards'||!r||!r.relic||r.relicClaimed)return run;
 return{...acquireRelic(run,r.relic,random),reward:{...r,relicClaimed:true}};
}
export function skipRewardPotion(run:Run):Run{
 const r=run.reward;if(run.pendingBottle||(run.pendingSpellOffers?.length??0)>0||run.screen!=='rewards'||!r||!r.potion||r.potionStatus!=='pending')return run;
 return{...run,reward:{...r,potionStatus:'skipped'}};
}
export function rewardsComplete(r:Reward){return r.goldClaimed&&r.relicClaimed&&(r.offers.length===0||!!r.learned||!!r.spellSkipped);}
export function learnReward(run:Run,id:SpellId):Run{const r=run.reward;if(run.screen!=='rewards'||!r||r.learned||r.spellSkipped||!r.offers.includes(id)||run.spells.includes(id))return run;return{...run,spells:[...run.spells,id],reward:{...r,learned:id}};}
export function leaveNode(run:Run):Run{
 if(run.pendingBottle||(run.pendingSpellOffers?.length??0)>0)return run;
 if(run.screen==='rewards'&&(!run.reward||!rewardsComplete(run.reward)))return run;
 if(!['rewards','shop','camp','event'].includes(run.screen)||(run.screen==='camp'||run.screen==='event'&&run.event?.outcome==='lit')&&!run.campUsed)return run;
 if(run.actOneOnly&&run.node===ACT_ONE_BOSS)return{...run,screen:'complete',reward:null,event:null};
 return{...run,node:run.node+1,screen:run.node+1>=ROUTE.length?'complete':'map',reward:null,event:null};
}
export function buy(run:Run,id:string,random:()=>number=Math.random):Run{const item=run.stock.find(s=>s.id===id);if(run.pendingBottle||(run.pendingSpellOffers?.length??0)>0||run.screen!=='shop'||!item||item.sold||run.gold<item.price)return run;
 if(item.kind==='potion'&&potionCount(run)>=potionCapacity(run)||item.kind==='spell'&&run.spells.includes(item.item as SpellId)||item.kind==='relic'&&run.relics.includes(item.item as RelicId))return run;
 if(item.kind==='randomSpell'&&!PLAYER_SPELLS.some(s=>!run.spells.includes(s.id)))return run;
 const next={...run,gold:run.gold-item.price,stock:run.stock.map(s=>s.id===id?{...s,sold:true}:s)};
 if(item.kind==='randomSpell')return{...next,pendingSpellOffers:rollSpellOffers(run,random)};
 if(item.kind==='potion')return{...next,pendingBottle:item.item==='spellBottle',potions:{...run.potions,[item.item]:(run.potions[item.item as Potion]??0)+1}};
 if(item.kind==='spell')return{...next,spells:[...run.spells,item.item as SpellId]};return acquireRelic(next,item.item as RelicId,random);
}
export function discardPotion(run:Run,id:Potion,bottleIndex=0):Run{
 if(run.pendingBottle||(run.pendingSpellOffers?.length??0)>0||!['sister','map','rewards','shop','camp','event','complete','defeat'].includes(run.screen)||(run.potions[id]??0)<=0)return run;
 if(id==='spellBottle'&&(!Number.isInteger(bottleIndex)||bottleIndex<0||bottleIndex>=(run.potions[id]??0)))return run;
 return{...run,bottledSpells:id==='spellBottle'?run.bottledSpells.filter((_,index)=>index!==bottleIndex):run.bottledSpells,potions:{...run.potions,[id]:(run.potions[id]??0)-1}};
}
export function drinkTrailHealing(run:Run,id:Potion='heal'):Run{
 if(['opening','menu','battle','defeat'].includes(run.screen)||run.pendingBottle||(run.pendingSpellOffers?.length??0)>0||run.health<=0||run.health>=playerMaxHealth(run)||(id!=='heal'&&id!=='theodoraHeal')||(run.potions[id]??0)<1)return run;
 return{...run,health:Math.min(playerMaxHealth(run),run.health+healingPotionAmount(id)),potions:{...run.potions,[id]:(run.potions[id]??0)-1}};
}
export function camp(run:Run,spell?:SpellId,random:()=>number=Math.random):Run{if(run.pendingBottle||(run.pendingSpellOffers?.length??0)>0||!(run.screen==='camp'||run.screen==='event'&&run.event?.outcome==='lit')||run.campUsed||spell&&(!run.spells.includes(spell)||!isUpgradableSpell(spell)))return run;
 if(spell&&((run.upgrades[spell]??0)>=1))return run;
 return spell?{...run,campUsed:true,upgrades:{...run.upgrades,[spell]:(run.upgrades[spell]??0)+1}}:{...run,campUsed:true,campRestMessage:pick(CAMP_REST_PHRASES,random),health:Math.min(playerMaxHealth(run),run.health+campHealingAmount(run))};
}

export function sealBottle(run:Run,spell:BottledSpell):Run{
 if(!run.pendingBottle)return run;
 const valid=spell.spellId&&run.spells.includes(spell.spellId)&&Number.isFinite(spell.quality)&&spell.quality>=MIN_CAST_QUALITY;
 return{...(!valid?shatterTrailSphere(run):run),pendingBottle:false,worstDrawing:valid?worstDrawing(run.worstDrawing,spell.drawing):run.worstDrawing,bestDrawing:bestDrawing(run.bestDrawing,spell.drawing),bottledSpells:[...run.bottledSpells,{spellId:valid?spell.spellId:null,quality:Math.max(0,Math.min(100,Number.isFinite(spell.quality)?spell.quality:0)),...(spell.drawing?{drawing:spell.drawing}:{}),...(spell.inkUsed===undefined?{}:{inkUsed:Number.isFinite(spell.inkUsed)?Math.max(0,spell.inkUsed):0})}]};
}
export function merchantDialogue(node:number){return node>7?"I'm saving money to buy a cozy sweater for winter. How are you staying warm?":"The summit is glowing like a deep sea anglerfish today. I'm a sea urchin by the way. Oh! Did you need something?";}

export function castHeartRock(run:Run,quality:number):Run{
 if(run.pendingBottle||(run.pendingSpellOffers?.length??0)>0||run.screen!=='event'||run.event?.id!=='heartRock'||run.event.outcome!=='pending')return run;
 const score=Number.isFinite(quality)?Math.max(0,Math.min(100,quality)):0;
 const reward=heartRockReward(score);
 return {
  ...run,
  ...(reward?{maxHealth:playerMaxHealth(run)+reward,health:run.health+reward}:{}),
  event:{...run.event,outcome:reward?'blessed':'noEffect',quality:score},
 };
}

export function castTrailEvent(run:Run,spellId:SpellId|null,quality:number,drawing?:PlayerDrawing):Run{
 if(run.pendingBottle||(run.pendingSpellOffers?.length??0)>0||run.screen!=='event'||run.event?.id!=='forgottenCampsite'||run.event.outcome!=='pending')return run;
 const known=spellId&&run.spells.includes(spellId)?spellId:null;
 return{...(!known||quality<MIN_CAST_QUALITY?shatterTrailSphere(run):run),worstDrawing:known&&quality>=MIN_CAST_QUALITY?worstDrawing(run.worstDrawing,drawing):run.worstDrawing,event:{...run.event,outcome:forgottenCampsiteOutcome(known,quality),quality:Math.max(0,Math.min(100,Number.isFinite(quality)?quality:0))},bestDrawing:bestDrawing(run.bestDrawing,drawing)};
}

export function unlockDeveloperTrail(run:Run):Run{return run.screen==='map'&&!run.pendingBottle&&!run.developerTrailUnlocked?{...run,developerTrailUnlocked:true}:run;}
export function selectTrailNode(run:Run,node:number,random:()=>number=Math.random):Run{
 if(run.screen!=='map'||run.pendingBottle||(run.pendingSpellOffers?.length??0)>0||!Number.isInteger(node)||node<0||node>(run.actOneOnly?ACT_ONE_BOSS:ROUTE.length-1)||node!==run.node&&!run.developerTrailUnlocked)return run;
 return enterNode({...run,node},random);
}


export function acquireRelic(run:Run,id:RelicId,random:()=>number=Math.random):Run{
 if(run.relics.includes(id)||id==='perfectedSphere'&&run.relics.includes('blackStardust')||id==='filadoraRobes'&&run.relics.includes('artisanRobes'))return run;
 const next={...run,gold:run.gold+(id==='coinpurse'?60:0),relics:[...new Set([...run.relics.filter(old=>id!=='artisanRobes'||old!=='filadoraRobes'),id])]};
 if(id==='glitterPowder'){const eligible=run.spells.filter(spell=>isUpgradableSpell(spell)&&!(run.upgrades[spell]??0));if(!eligible.length)return next;const spell=pick(eligible,random);return{...next,glitterUpgradedSpell:spell,upgrades:{...next.upgrades,[spell]:1}};}
 if(id!=='untouchedBox')return next;
 const relic=rollUnownedRelic(next,random);
 return relic?acquireRelic(next,relic,random):next;
}
export function runRobesBonus(run:Run){return run.wonderfulSpells.length*(run.relics.includes('artisanRobes')?4:run.relics.includes('filadoraRobes')?2:0);}

// Black Stardust is a transformation only; never offer another sphere after it.
export function relicCanDrop(run:Pick<Run,'relics'>,id:RelicId){return !STARTER_RELICS.includes(id)&&RELICS[id].rarity!=='Starter'&&id!=='blackStardust'&&!(id==='perfectedSphere'&&run.relics.includes('blackStardust'));}
export function rollUnownedRelic(run:Pick<Run,'relics'|'shaleContacts'>,random:()=>number=Math.random):RelicId|null{
 const pool=(Object.keys(RELICS) as RelicId[]).filter(id=>relicCanDrop(run,id)&&!run.relics.includes(id)&&!(id==='impossibleShale'&&run.shaleContacts>=3));
 return pool.length?pickRelic(pool,random):null;
}
export function combatRelicIds(relics:RelicId[],battle:Pick<Battle,'sphereShatteredAt'>):RelicId[]{
 return [...new Set(relics.map(id=>id==='perfectedSphere'&&battle.sphereShatteredAt!==null?'blackStardust':id))];
}
export function shatterTrailSphere(run:Run):Run{
 if(!run.relics.includes('perfectedSphere'))return run;
 return {...run,relics:[...new Set(run.relics.map(id=>id==='perfectedSphere'?'blackStardust' as const:id))]};
}

export function markSpellsReviewed(run:Run,seenEnemyTips:readonly EnemyTipId[]=[]):Run{if(run.screen!=='battle')return run;return {...run,seenEnemyTips:[...new Set([...(run.seenEnemyTips??[]),...seenEnemyTips])],reviewedSpells:[...new Set([...run.reviewedSpells,...run.spells])]};}

export function rollSpellOffers(run:Pick<Run,'spells'>,random:()=>number=Math.random,count=2){
 const pool=PLAYER_SPELLS.filter(s=>!run.spells.includes(s.id)).map(s=>s.id),offers:SpellId[]=[];
 while(offers.length<count&&pool.length){const id=pickSpell(pool,random);offers.push(id);pool.splice(pool.indexOf(id),1);}return offers;
}
export function chooseShopSpell(run:Run,id:SpellId):Run{
 if(run.screen!=='shop'||!run.pendingSpellOffers?.includes(id)||run.spells.includes(id))return run;
 return{...run,spells:[...run.spells,id],pendingSpellOffers:[]};
}
export function skipShopSpell(run:Run):Run{return run.screen==='shop'&&run.pendingSpellOffers?.length?{...run,pendingSpellOffers:[]}:run;}
export function skipRewardSpell(run:Run):Run{const r=run.reward;if(run.screen!=='rewards'||!r||r.learned||r.spellSkipped||!r.offers.length)return run;return{...run,reward:{...r,spellSkipped:true}};}
export function fernBonus(run:Pick<Run,'spells'|'relics'>){return run.relics.includes('ordinaryFern')?20*Math.pow(.5,new Set(run.spells.filter(id=>!BEGINNER_SPELLS.includes(id))).size):0;}
export function bookWormBonus(run:Pick<Run,'spells'|'relics'>){return run.relics.includes('bookWorm')?new Set(run.spells.filter(id=>!BEGINNER_SPELLS.includes(id))).size*3:0;}
export function runDamageBonus(run:Pick<Run,'spells'|'relics'>){return(run.relics.includes('amber')?1.05:1)*(1+fernBonus(run)/100)*(1+bookWormBonus(run)/100);}

