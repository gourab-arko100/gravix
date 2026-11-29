import {actionRooms} from './action-levels';
import {levels} from './levels';
import {outerAction} from './outer-action';
import {outerLogic} from './outer-logic';
import {riftLogic} from './rift-logic';
import type {Save} from './save';

export const campaignLogic=[...levels,...riftLogic,...outerLogic];
export const campaignAction=[...actionRooms,...outerAction];
export const missions=[
 {world:'Frozen Dimension',slug:'frozen',rooms:['calving','rime-drift','ice-lock','brine','skate-gate','cold-startup','glacial-vault','icefall','ice-lens','cryo-sentinel']},
 {world:'The Void',slug:'void',rooms:['redshift','freefall','aperture','negative-space','wormhole-coil','umbra','penumbra','slingshot','umbilical','singularity']},
 {world:'Gravity Core',slug:'gravity-core',rooms:['sequencer','counterflow','capacitor','arbitration','fuse-train','crosstalk-relay','lockstep','evacuation','return-signal','gravity-core']}
] as const;
export const outerOrder=missions.flatMap(zone=>[...zone.rooms]);
export function nextOuter(id:string):string|undefined{
 const index=outerOrder.findIndex(room=>room===id);
 return index<0?undefined:outerOrder[index+1];
}
export function canEnterOuter(id:string,save:Save){
 const index=outerOrder.findIndex(room=>room===id);
 return index<0||outerOrder.slice(0,index).every(room=>Boolean(save.records[room]));
}
export function worldTheme(world:string){
 switch(world){
  case 'Frozen Dimension':return 'frozen';
  case 'The Void':return 'void';
  case 'Gravity Core':return 'gravity-core';
  default:return world.toLowerCase();
 }
}
