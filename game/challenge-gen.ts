import {campaignLogic} from './campaign';
import {columns,rows,initialState,isTilt,keyActions,opposite,same,tilt,type Direction,type Level,type Point} from './rules';

const tiers=[['relay','braid','fold','shear','reserve'],['counter','echo','bridge','diode','pulse','fault','ration'],['penumbra','umbilical','arbitration','lockstep','return-signal','crosstalk-relay']];
const codes:Record<Direction,string>={up:'U',down:'D',left:'L',right:'R'};
export type ChallengeKind='endless'|'limited'|'hardcore';

function mix(seed:number){
 let n=seed|0;n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return (n^(n>>>16))>>>0;
}
export function challengeLevel(kind:ChallengeKind,round:number,seed:number):Level{
 const tier=tiers[Math.min(2,kind==='hardcore'?1+Math.floor(round/2):Math.floor(round/3))];
 const random=mix(seed+round*31),source=campaignLogic.find(room=>room.id===tier[random%tier.length])!;
 const flipX=Boolean(random&16),flipY=Boolean(random&32);
 const point=([x,y]:Point):Point=>[flipX?columns-1-x:x,flipY?rows-1-y:y];
 const direction=(d:Direction)=>((d==='left'||d==='right')?flipX:flipY)?opposite[d]:d;
 const solution=[...source.solution].map(c=>isTilt(keyActions[c])?codes[direction(keyActions[c]) as Direction]:c).join('');
 const level:Level={...source,id:'challenge',name:source.name,solution,
  start:point(source.start),exit:point(source.exit),walls:source.walls.map(point),cores:source.cores.map(point),
  bonuses:source.bonuses?.map(point),hazards:source.hazards?.map(point),cubes:source.cubes?.map(point),
  fragile:source.fragile?.map(point),batteries:source.batteries?.map(point),reverse:source.reverse?.map(point),
  oneWay:source.oneWay?.map(r=>({at:point(r.at),dir:direction(r.dir)})),pulse:source.pulse?.map(beam=>beam.map(point)),
  partner:source.partner?{start:point(source.partner.start),exit:point(source.partner.exit)}:undefined,
  portals:source.portals?[point(source.portals[0]),point(source.portals[1])]:undefined,
  echo:source.echo?{plate:point(source.echo.plate),doors:source.echo.doors.map(point)}:undefined,
  keyDoors:source.keyDoors?.map(k=>({...k,key:point(k.key),door:point(k.door)})),
  circuits:source.circuits?.map(c=>({plates:c.plates.map(point),doors:c.doors.map(point)}))};
 if(kind==='limited'){level.batteries=[];level.budget=level.par}
 if(kind==='endless'){
  const candidates:Point[]=[];
  let state=initialState(level);
  for(const c of solution){
   const turn=tilt(level,state,keyActions[c])!;
   for(const shot of turn.shots)for(const p of shot.actors.slice(0,level.partner?2:1)){
    if(![...level.cores,...candidates,level.exit,level.start].some(other=>same(other,p)))candidates.push(p);
   }
   state=turn.state;
  }
  if(candidates.length)level.cores.push(candidates[(random>>>6)%candidates.length]);
 }
 return level;
}
export function challengeWitness(level:Level){
 let run=initialState(level);
 for(const c of level.solution){
  const next=tilt(level,run,keyActions[c]);
  if(!next)return false;
  run=next.state;
 }
 return run.outcome==='complete';
}
