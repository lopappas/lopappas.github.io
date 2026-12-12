import test from 'node:test';
import assert from 'node:assert/strict';
import {PLAYER_SPELLS} from '../src/magic.ts';
import {spellUpgradeLines,spellUpgradePreview} from '../src/spellbook.ts';
import {createBooleanSetting} from '../src/booleanSetting.ts';
import {UPGRADE_DETAILS_KEY,upgradeDetails} from '../src/upgradeDetails.ts';

test('upgrade details defaults off and persists across new settings instances',()=>{
 assert.equal(upgradeDetails.getSnapshot(),false);
 const saved=new Map<string,string>();
 const storage={getItem:(key:string)=>saved.get(key)??null,setItem:(key:string,value:string)=>{saved.set(key,value);}};
 const setting=createBooleanSetting(UPGRADE_DETAILS_KEY,false,storage);
 setting.setEnabled(true);
 assert.equal(createBooleanSetting(UPGRADE_DETAILS_KEY,false,storage).getSnapshot(),true);
 setting.setEnabled(false);
 assert.equal(createBooleanSetting(UPGRADE_DETAILS_KEY,false,storage).getSnapshot(),false);
});
test('compact upgrade summaries hide steady damage and complex spell figures; expanded mode restores details',()=>{
 for(const spell of PLAYER_SPELLS){
  const preview=spellUpgradePreview(spell.id);
  if(!preview)continue;
  const compact=spellUpgradeLines(spell.id,preview),expanded=spellUpgradeLines(spell.id,preview,true);
  assert.ok(compact.length>0);
  assert.ok(compact.every(line=>!/^Steady \(60%\).*damage/i.test(line)));
  assert.ok([...compact,...expanded].every(line=>!line.includes('Before elemental advantage')&&!/Direct damage bonus|Snowball damage bonus|Poison damage bonus|Rain damage/.test(line)));
 }
 for(const [id,summary] of [['snowman','Increases Snowman health, damage, range, and knockback'],['scorchy','Increases Scorchy health, damage, range, and fire rate'],['shroomy','Shroomy fires spores faster, farther, and stacks up to 3 times'],['eruption','Increases eruption damage. Increases magma damage, duration, slowness, and size.'],['bog','Increase slowness, damage, and duration'],['thistleBush','Increase Thistle Bush damage, slowness, and longevity'],['constellation','Increase spell damage boost, armor boost, and knockback boost'],['carve','Increase damage and stun duration']] as const){
  const preview=spellUpgradePreview(id)!;
  assert.deepEqual(spellUpgradeLines(id,preview),[summary]);
  assert.ok(spellUpgradeLines(id,preview,true).length>1);
 }
 assert.deepEqual(spellUpgradeLines('leaf',spellUpgradePreview('leaf')!),['Damage bonus: +0% → +20%','Increased slowing strength']);
 assert.deepEqual(spellUpgradeLines('firestorm',spellUpgradePreview('firestorm')!),['Damage bonus: +0% → +25%','Increased duration']);
 assert.ok(spellUpgradeLines('toxicTwig',spellUpgradePreview('toxicTwig')!).includes('Damage bonus: +0% → +15%'));
 assert.ok(spellUpgradeLines('torrent',spellUpgradePreview('torrent')!,true).includes('Steady (60%) damage: 13 → 15.6'));
});
