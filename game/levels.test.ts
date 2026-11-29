import {describe,expect,it} from 'vitest';
import {levels} from './levels';
import {activePulse,count,full,initialState,keyActions,stars,tilt,type Level,type State} from './rules';
import {solve} from './solver';
import {blank,decode} from './save';

const rooms=Object.fromEntries(levels.map(room=>[room.id,room]));
const play=(l:Level,commands:string)=>{
 let state=initialState(l);
 for(const command of commands){
  const turn=tilt(l,state,keyActions[command]);
  expect(turn,command).not.toBeNull();
  state=turn!.state;
 }
 return state;
};
describe('campaign validation',()=>{
 const minimum=[1,2,3,7,6,7,7,9,6,8,10,10,15];
 for(const [i,room] of levels.entries())it(room.name,()=>{
  const state=play(room,room.solution);
  expect(state.outcome).toBe('complete');
  expect(state.cores).toBe(full(room.cores.length));
  expect(stars({moves:state.moves,bonus:count(state.bonuses)},room)).toBe(3);
  const clear=solve(room);
  expect(clear?.moves).toBe(minimum[i]);
  if(room.par===clear?.moves)return;
  expect(solve(room,{requireBonus:true})?.moves).toBe(room.par);
 },20000);
 it('requires the wormhole and the anchored cube in their introductory challenges',()=>{
  expect(solve({...rooms.fold,portals:undefined})).toBeNull();
  expect(solve({...rooms.bridge,anchor:undefined})).toBeNull();
 });
 it('allows a faster route with fewer stars and no bonus',()=>{
  const state=play(rooms.braid,'ULRURDU');
  expect(state.outcome).toBe('complete');
  expect(stars({moves:state.moves,bonus:count(state.bonuses)},rooms.braid)).toBe(2);
 });
});
describe('chamber rules',()=>{
 const bare:Level={...rooms.signal,walls:[],bonuses:[],cores:[[1,1]],start:[5,7],exit:[5,0]};
 it('keeps the dock locked when the robot arrives without the core',()=>{
  const state=play(bare,'U');
  expect(state.actors[0]).toEqual(bare.exit);
  expect(state.outcome).toBe('playing');
  expect(tilt(bare,state,'up')).toBeNull();
 });
 it('requires the matching key even if the robot can route around its door',()=>{
  const room={...bare,cores:[],keyDoors:[{key:[2,7] as const,door:[0,0] as const,symbol:'triangle' as const}]};
  expect(play(room,'U').outcome).toBe('playing');
  expect(play(rooms.key,'RU').keys).toBe(1);
 });
 it('latches a circuit from a crate and disallows robot-only activation',()=>{
  const room=rooms.relay;
  expect(play(room,'D').circuits).toBe(1);
  expect(play(room,'R').circuits).toBe(0);
  const withRobot={...room,start:[9,6] as const,cubes:[]};
  expect(play(withRobot,'D').circuits).toBe(0);
 });
 it('keeps an anchored box in place without charging a move',()=>{
  const room=rooms.bridge;
  const state=play(room,'DAL');
  expect(state.actors[1]).toEqual([5,7]);
  expect(state.actors[2]).not.toEqual(room.cubes?.[1]);
  expect(state.moves).toBe(2);
  expect(state.energy).toBe(7);
 });
 it('moves opposing pilots in opposite directions and requires both sockets',()=>{
  const room={...bare,cores:[],partner:{start:[9,0] as const,exit:[8,7] as const}};
  const state=play(room,'U');
  expect(state.actors).toEqual([[5,0],[9,7]]);
  expect(state.outcome).toBe('playing');
 });
 it('resolves head-on contacts without overlapping or crossing',()=>{
  const room={...bare,start:[3,2] as const,partner:{start:[5,2] as const,exit:[8,7] as const}};
  expect(play(room,'R').actors).toEqual([[3,2],[5,2]]);
 });
 it('pays for a tilt, grants a cell exactly once, and depletes at zero',()=>{
  const room={...bare,budget:1,batteries:[[5,4] as const]};
  expect(play(room,'U').energy).toBe(2);
  expect(play(room,'UD').energy).toBe(1);
  expect(play(room,'UDU').outcome).toBe('spent');
  expect(play({...room,cores:[],batteries:[]},'U').outcome).toBe('complete');
 });
 it('preserves direction through a wormhole and jumps at most once per actor',()=>{
  const room:Level={...bare,portals:[[5,5],[7,3]]};
  const turn=tilt(room,initialState(room),'up')!;
  expect(turn.state.actors[0]).toEqual([7,0]);
  expect(turn.jumped.flat()).toEqual([0]);
 });
 it('blocks the wrong rail entry and reverses a launch starting on an inverter',()=>{
  const room:Level={...bare,oneWay:[{at:[5,6],dir:'down'}]};
  expect(play(room,'U').actors[0]).toEqual([5,7]);
  expect(play({...room,start:[5,4]},'D').actors[0]).toEqual([5,7]);
  expect(play({...bare,start:[5,4],reverse:[[5,4]]},'U').actors[0]).toEqual([5,7]);
 });
 it('uses a fragile wall as a stop before removing it',()=>{
  const room:Level={...bare,fragile:[[5,3]]};
  const state=play(room,'U');
  expect(state.actors[0]).toEqual([5,4]);
  expect(state.fractured).toBe(1);
  expect(play(room,'UDU').actors[0]).toEqual([5,0]);
 });
 it('shows the current laser beat and advances it only after a tilt',()=>{
  const room:Level={...bare,pulse:[[[5,4]],[]]};
  expect(activePulse(room,0)).toEqual([[5,4]]);
  expect(play(room,'U').outcome).toBe('hazard');
  expect(play(room,'DU').outcome).toBe('playing');
 });
 it('replays a completed path concurrently and opens its gate only while the plate is occupied',()=>{
  const room=rooms.echo;
  expect(tilt(room,initialState(room),'echo')).toBeNull();
  const quiet=play(room,'UR'),active=play(room,'UER');
  expect(quiet.actors[0]).toEqual([6,4]);
  expect(active.actors[0]).toEqual([13,4]);
  expect(active.echoActivated).toBe(true);
  expect(active.echoAt).toBeUndefined();
  expect(active.moves).toBe(2);
 });
});
describe('saved progress',()=>{
 it('migrates old results into the archive without unlocking redesigned chambers',()=>{
  const r={stars:3,ms:815,moves:1};
  expect(decode(JSON.stringify({version:1,muted:true,records:{0:r},deaths:2}))).toEqual({...blank,legacy:{0:r},muted:true,deaths:2});
 });
 it('keeps valid stable IDs and recovers from corrupt data',()=>{
  const r={stars:3,ms:815,moves:1};
  expect(decode(JSON.stringify({...blank,touch:true,records:{signal:r,broken:{...r,ms:-1}}}))).toEqual({...blank,touch:true,records:{signal:r}});
  expect(decode('{broken')).toEqual(blank);
 });
});
