import {it,expect} from 'vitest';
import {blankDraft,draftLevel,importDraft,packDraft,unpackDraft} from './custom-level';
import {challengeLevel,challengeWitness} from './challenge-gen';
import {dailyEpoch,dailyRoom,dailyVariants} from './expedition';
import {achievements,dailyStreak,skins} from './expedition';
import {blank,importSave} from './save';
import {directionFor} from './controls';
import {replay} from './action-rules';
import {solve} from './solver';

it('validates and round-trips a bounded custom chamber',async()=>{
 expect(solve(draftLevel(blankDraft))?.moves).toBe(1);
 expect(await unpackDraft(await packDraft(blankDraft))).toEqual(blankDraft);
 expect(()=>importDraft('x'.repeat(10001))).toThrow(/large/);
 expect(()=>importDraft(JSON.stringify({...blankDraft,tiles:{'112':'wall'}}))).toThrow(/outside/);
 expect(()=>draftLevel({...blankDraft,tiles:{...blankDraft.tiles,3:'portal'}})).toThrow(/two endpoints/);
 expect(()=>draftLevel({...blankDraft,tiles:{...blankDraft.tiles,3:'door'}})).toThrow(/circuit/);
 await expect(unpackDraft('!!!!')).rejects.toThrow(/Invalid/);
});
it('validates seeded runs across mechanics tiers, reflections, and budgets',()=>{
 for(const kind of ['endless','limited','hardcore'] as const){
  for(let round=0;round<12;round++)for(let seed=0;seed<16;seed++){
   expect(challengeWitness(challengeLevel(kind,round,seed)),kind+' '+round+' '+seed).toBe(true);
  }
 }
});
it('certifies every new daily route and preserves the legacy pool for older dates',()=>{
 const first=Date.parse(dailyEpoch+'T00:00:00Z');
 const layouts=new Set<string>();
 for(let i=0;i<dailyVariants;i++){
  const stamp=new Date(first+i*86400000).toISOString().slice(0,10),room=dailyRoom(stamp);
  layouts.add(JSON.stringify([room.name,room.start,room.exit]));
  expect(replay(room).outcome,stamp).toBe('complete');
 }
 expect(layouts.size).toBe(28);
 expect(dailyRoom('2026-10-01').name).toBe('Daily · Crosstalk');
});
it('retains migrated records while validating accessibility, audio and input in imported saves',()=>{
 const original={...blank,reduceMotion:true,contrast:true,bindings:{...blank.bindings,up:'i'},mix:{master:.2,music:.7,effects:.9},records:{signal:{ms:950,moves:1,stars:3}}};
 const restored=importSave(JSON.stringify(original));
 expect(restored).toEqual(original);
 expect(directionFor('i',restored.bindings)).toBe('up');
 expect(directionFor('ArrowUp',restored.bindings)).toBe('up');
 expect(()=>importSave('{"version":4,"records":{}}')).toThrow(/Unsupported/);
 expect(()=>importSave('{"version":2,"records":[]}')).toThrow(/records/);
});
it('derives a daily streak and exposes 25 achievements and 15 skins',()=>{
 const entry={ms:500,moves:2,stars:3};
 const save={...blank,records:{'daily-2026-11-27':entry,'daily-2026-11-28':entry,'daily-2026-11-29':entry}};
 expect(dailyStreak(save,new Date('2026-11-29T06:00:00Z'))).toBe(3);
 expect(dailyStreak(save,new Date('2026-12-01T06:00:00Z'))).toBe(0);
 expect(new Set(achievements.map(item=>item.name)).size).toBe(25);
 expect(new Set(skins.map(item=>item.id)).size).toBe(15);
});
