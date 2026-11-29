import {describe,expect,it} from 'vitest';
import {actionRooms} from './action-levels';
import {beamAt,bladeAt,livePlatform,platformAt,replay,startRun,step,type ActionRoom,type Run} from './action-rules';
import {achievements,challengeLink,dailyRoom,skins,validDate} from './expedition';
import {riftLogic} from './rift-logic';
import {count,initialState,keyActions,stars,tilt} from './rules';
import {solve} from './solver';
import {blank,decode} from './save';
import {directionInput} from './direction-input';

describe('Rift recorded routes',()=>{
 for(const room of actionRooms)it('clears '+room.name,()=>{
  const run=replay(room);
  expect(run.outcome).toBe('complete');
  expect(run.tick).toBeLessThanOrEqual(room.par);
  expect(run.phase).toBe(room.stages?.length??0);
  expect(run.cores).toBe((1<<(room.cores?.length??0))-1);
 });
 for(const [i,room] of riftLogic.entries())it('solves '+room.name,()=>{
  let state=initialState(room);
  for(const input of room.solution)state=tilt(room,state,keyActions[input])!.state;
  expect(state.outcome).toBe('complete');
  expect(stars({moves:state.moves,bonus:count(state.bonuses)},room)).toBe(3);
  expect(solve(room)?.moves).toBe([8,7,6,8,8,6,12][i]);
 });
});
const arena:ActionRoom={...actionRooms[0],cores:[],bonus:undefined,platforms:[],blades:[],beams:[],start:[320,300],exit:[800,40]};
function advance(room:ActionRoom,run:Run,n:number){for(let i=0;i<n;i++)run=step(room,run);return run}
describe('fixed-timestep action simulation',()=>{
 it('applies left then down and up then right before reaching a wall',()=>{
  for(const [first,second] of [['left','down'],['up','right']] as const){
   const a=step(arena,startRun(arena),first),b=step(arena,a,second);
   expect(b.gravity).toBe(second);
   expect(b.player.x).toBeGreaterThan(300);
   expect(b.player.y).toBeGreaterThan(280);
   expect(second==='down'?b.player.vy:b.player.vx).toBeGreaterThan(0);
   expect(first==='left'?b.player.vx:b.player.vy).toBeLessThan(0);
  }
 });
 it('accepts rapid alternating directions and keeps only the latest input per tick',()=>{
  const pending=directionInput();
  let run=startRun(arena);
  for(const direction of ['left','right','left','right'] as const){
   pending.set(direction==='left'?'right':'left');
   pending.set(direction);
   run=step(arena,run,pending.take());
   expect(run.gravity).toBe(direction);
   expect(pending.take()).toBeUndefined();
  }
  expect(run.moves).toBe(4);
  pending.set('down');pending.clear();run=startRun(arena);
  expect(step(arena,run,pending.take())).toBe(run);
 });
 it('collects a mid-air core and lands on a platform after redirecting down',()=>{
  const room={...arena,cores:[[322,306] as const],platforms:[{x:270,y:355,w:150,h:16}]};
  const sideways=advance(room,step(room,startRun(room),'right'),4);
  expect(sideways.cores).toBe(1);
  const landed=advance(room,step(room,sideways,'down'),35);
  expect(landed.player.y).toBe(343);
  expect(landed.player.vy).toBe(0);
  expect(landed.outcome).toBe('running');
 });
 it('waits for input and accepts a mid-flight reversal',()=>{
  const initial=startRun(arena);
  expect(step(arena,initial)).toBe(initial);
  const flying=advance(arena,step(arena,initial,'right'),11);
  const reversed=step(arena,flying,'left');
  expect(reversed.player.vx).toBeLessThan(flying.player.vx);
  expect(reversed.moves).toBe(2);
  expect(reversed.tick).toBe(13);
 });
 it('carries a pilot on a moving platform',()=>{
  const room={...arena,start:[320,288] as const,platforms:[{x:290,y:300,w:120,h:22,motion:{axis:'x' as const,range:70,period:2}}]};
  const next=step(room,startRun(room),'down');
  expect(platformAt(room.platforms[0],1).x).toBeGreaterThan(290);
  expect(next.player.x).toBeGreaterThan(320);
  expect(next.player.y).toBeCloseTo(288);
 });
 it('shatters a load-bearing platform after contact',()=>{
  const room={...arena,start:[320,288] as const,platforms:[{x:290,y:300,w:120,h:22,collapse:3}]};
  const next=step(room,startRun(room),'down');
  expect(next.breakAt[0]).toBe(4);
  const broken=advance(room,next,4);
  expect(livePlatform(broken,0)).toBe(false);
  expect(broken.player.y).toBeGreaterThan(288);
 });
 it('changes blade and beam geometry over time and detects contact',()=>{
  const blade={at:[320,300] as const,radius:40,speed:2};
  expect(bladeAt(blade,1)).not.toEqual(bladeAt(blade,40));
  expect(step({...arena,blades:[blade]},startRun(arena),'down').outcome).toBe('collision');
  const beam={x:320,y:250,length:100,range:20,period:1,duty:.5,axis:'x' as const};
  expect(beamAt(beam,1).active).toBe(true);
  expect(beamAt(beam,45).active).toBe(false);
  expect(step({...arena,beams:[beam]},startRun(arena),'down').outcome).toBe('collision');
 });
 it('fails when a closing press pins the pilot against a rail',()=>{
  const room={...arena,start:[828,300] as const,platforms:[{x:760,y:260,w:52,h:70,crush:true,motion:{axis:'x' as const,range:40,period:.85}}]};
  expect(advance(room,step(room,startRun(room),'down'),8).outcome).toBe('collision');
 });
 it('expires a countdown and destroys platforms overtaken by a surge',()=>{
  const short={...arena,limit:.05};
  expect(advance(short,step(short,startRun(short),'up'),5).outcome).toBe('timeout');
  const rising={...arena,start:[320,40] as const,surge:0,platforms:[{x:120,y:470,w:70,h:8}]};
  expect(livePlatform(advance(rising,step(rising,startRun(rising),'up'),25),0)).toBe(false);
 });
 it('requires boss phases before an overlapping dock can clear',()=>{
  const machine=actionRooms.find(room=>room.id==='oracle')!;
  expect(step(machine,startRun(machine),'up').outcome).toBe('running');
  expect(replay(machine).phase).toBe(2);
 });
});
describe('daily and progression',()=>{
 it('generates solvable daily rooms consistently across original and mirrored layouts',()=>{
  for(let i=1;i<=10;i++){
   const date='2026-10-'+String(i).padStart(2,'0'),room=dailyRoom(date);
   expect(dailyRoom(date)).toEqual(room);
   expect(replay(room).outcome).toBe('complete');
  }
  expect(validDate('2026-02-30')).toBe(false);
  expect(challengeLink('https://example.test','/','daily-2026-10-01')).toBe('https://example.test/?daily=2026-10-01');
 });
 it('retains migrated campaign data, daily results and skin selection',()=>{
  const best={stars:3,ms:500,moves:3};
  const saved={...blank,skin:'flare',records:{signal:best,transfer:best,glasswalk:best,crosstalk:best,'daily-2026-10-01':best}};
  expect(decode(JSON.stringify(saved))).toEqual(saved);
  expect(skins[1].unlocked(saved)).toBe(true);
  expect(achievements[2].earned(saved)).toBe(true);
  expect(skins[3].unlocked(saved)).toBe(false);
 });
});
