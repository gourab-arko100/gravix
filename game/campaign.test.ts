import {describe,expect,it} from 'vitest';
import {campaignAction,campaignLogic,canEnterOuter,outerOrder} from './campaign';
import {outerAction} from './outer-action';
import {outerLogic} from './outer-logic';
import {activePlatform,replay,startRun,step,type ActionRoom} from './action-rules';
import {count,initialState,keyActions,stars,tilt,worlds} from './rules';
import {solve} from './solver';
import {blank} from './save';

describe('expanded campaign',()=>{
 it('contains 60 unique rooms in six worlds and six named bosses',()=>{
  expect(new Set([...campaignLogic,...campaignAction].map(room=>room.id)).size).toBe(60);
  expect(new Set(campaignLogic.map(room=>room.sector))).toEqual(new Set(worlds));
  expect(campaignAction.filter(room=>room.intro)).toHaveLength(6);
  expect(outerOrder).toHaveLength(30);
  expect(canEnterOuter('calving',blank)).toBe(true);
  expect(canEnterOuter('rime-drift',blank)).toBe(false);
  expect(canEnterOuter('rime-drift',{...blank,records:{calving:{stars:3,ms:500,moves:10}}})).toBe(true);
 });
 for(const room of outerLogic)it('solves '+room.name,()=>{
  let state=initialState(room);
  for(const key of room.solution)state=tilt(room,state,keyActions[key])!.state;
  expect(state.outcome).toBe('complete');
  expect(stars({moves:state.moves,bonus:count(state.bonuses)},room)).toBe(3);
  expect(solve(room)?.moves).toBeLessThanOrEqual(room.par);
 },20000);
 for(const room of outerAction)it('replays '+room.name,()=>{
  const run=replay(room);
  expect(run.outcome).toBe('complete');
  expect(run.phase).toBe(room.stages?.length??0);
  expect(run.tick).toBeLessThanOrEqual(room.par);
  expect(run.bonus).toBe(true);
 });
});
const empty:ActionRoom={...outerAction[0],start:[420,240],exit:[828,12],cores:[],platforms:[],blades:[],fields:[],portals:undefined};
describe('advanced action mechanics',()=>{
 it('coasts across zero gravity and retains more cross-axis velocity on ice',()=>{
  const original=step(empty,startRun(empty),'right');
  const room={...empty,fields:[{at:[420,240] as const,radius:50,kind:'zero' as const}]};
  const coast=step(room,original,'up');
  expect(coast.player.vx).toBe(original.player.vx);
  expect(coast.player.vy).toBe(0);
  const ice={...room,fields:[{...room.fields[0],kind:'ice' as const}]};
  expect(step(ice,original,'up').player.vx).toBeGreaterThan(step(empty,original,'up').player.vx);
 });
 it('gives attraction, repulsion, and conveyor flow opposite physical effects',()=>{
  const run=startRun(empty),field={at:[450,240] as const,radius:50,strength:500};
  const pull=step({...empty,fields:[{...field,kind:'attract'}]},run,'up');
  const push=step({...empty,fields:[{...field,kind:'repel'}]},run,'up');
  const band=step({...empty,fields:[{...field,kind:'conveyor',direction:'right'}]},run,'up');
  expect(pull.player.vx).toBeGreaterThan(0);
  expect(push.player.vx).toBeLessThan(0);
  expect(band.player.vx).toBeGreaterThan(0);
  expect(step({...empty,fields:[{...field,at:[420,240],kind:'singularity'}]},run,'up').outcome).toBe('collision');
 });
 it('preserves velocity through a portal and prevents immediate teleport bounce',()=>{
  const room:ActionRoom={...empty,portals:[[420,240],[600,300]]};
  const once=step(room,startRun(room),'right');
  expect(once.player.x).toBe(600);
  expect(once.player.vx).toBeGreaterThan(0);
  expect(step(room,once).player.x).toBeGreaterThan(600);
 });
 it('changes solid geometry when a phase advances',()=>{
  const room=outerAction.find(room=>room.id==='cryo-sentinel')!;
  const first=startRun(room);
  const second={...first,phase:1};
  expect(activePlatform(room.platforms[0],first,0)).toBe(true);
  expect(activePlatform(room.platforms[0],second,0)).toBe(false);
  expect(activePlatform(room.platforms[1],second,1)).toBe(true);
 });
});
