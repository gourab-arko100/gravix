import {vectors,type Direction,type Point,type World} from './rules';

export const W=840,H=480,STEP=1000/60,RADIUS=12;
const SPEED=445,ACCEL=1150,TRANSVERSE_DRAG=.86,REVERSAL_DRAG=.97;
export interface Rect {x:number;y:number;w:number;h:number}
export interface Platform extends Rect {
 motion?:{axis:'x'|'y';range:number;period:number;phase?:number};
 collapse?:number;
 crush?:boolean;
 fromPhase?:number;untilPhase?:number;
}
export interface Blade {at:Point;radius:number;speed:number;phase?:number}
export interface Beam {x:number;y:number;length:number;range:number;period:number;duty:number;axis:'x'|'y';phase?:number}
export interface Field {at:Point;radius:number;kind:'ice'|'zero'|'attract'|'repel'|'singularity'|'conveyor';strength?:number;direction?:Direction}
export interface Stage {name:string;goal:Point;orb?:Point;beams?:Beam[];blades?:Blade[];fields?:Field[];limit?:number}
export interface ActionRoom {
 id:string;name:string;brief:string;start:Point;exit:Point;cores?:Point[];bonus?:Point;
 platforms:Platform[];blades?:Blade[];beams?:Beam[];stages?:Stage[];
 world?:World;intro?:string;fields?:Field[];portals?:[Point,Point];
 limit?:number;surge?:number;par:number;route:[number,Direction][];secret?:boolean
}
export interface Body {x:number;y:number;vx:number;vy:number}
export interface Run {
 player:Body;orb?:Body;gravity:Direction;tick:number;moves:number;cores:number;bonus:boolean;
 phase:number;phaseTick:number;breakAt:number[];outcome:'ready'|'running'|'complete'|'collision'|'timeout';impact:boolean
 portalUntil?:number;orbPortalUntil?:number;
}
const body=([x,y]:Point):Body=>({x,y,vx:0,vy:0});
const waves=(tick:number,period:number,phase=0)=>Math.sin((tick/60/period+phase)*Math.PI*2);
export const platformAt=(p:Platform,tick:number):Rect=>{
 const offset=p.motion?p.motion.range*waves(tick,p.motion.period,p.motion.phase):0;
 return {...p,x:p.x+(p.motion?.axis==='x'?offset:0),y:p.y+(p.motion?.axis==='y'?offset:0)};
};
export function beamAt(beam:Beam,tick:number){
 const {x,y,axis,range,period,length,duty,phase=0}=beam;
 const shift=range*waves(tick,period,phase);
 const active=((tick/60/period+phase)%1+1)%1<duty;
 return {a:[x+(axis==='x'?shift:0),y+(axis==='y'?shift:0)] as Point,
  b:[x+(axis==='x'?shift:length),y+(axis==='y'?shift:length)] as Point,active};
}
export function bladeAt(blade:Blade,tick:number):[Point,Point]{
 const angle=tick/60*blade.speed+(blade.phase??0),[x,y]=blade.at;
 const dx=Math.cos(angle)*blade.radius,dy=Math.sin(angle)*blade.radius;
 return [[x-dx,y-dy],[x+dx,y+dy]];
}
export function startRun(room:ActionRoom):Run{
 return {player:body(room.start),orb:room.stages?.[0].orb?body(room.stages[0].orb):undefined,gravity:'down',
  tick:0,moves:0,cores:0,bonus:false,phase:0,phaseTick:0,breakAt:room.platforms.map(()=>-1),outcome:'ready',impact:false};
}
export const livePlatform=(run:Run,index:number)=>run.breakAt[index]===-1||run.tick<run.breakAt[index];
export const activePlatform=(p:Platform,run:Run,index:number)=>livePlatform(run,index)&&run.phase>=(p.fromPhase??0)&&run.phase<(p.untilPhase??Infinity);
export const roomArmed=(room:ActionRoom,run:Run)=>run.cores===(1<<(room.cores?.length??0))-1&&run.phase===(room.stages?.length??0);
export const surgeY=(room:ActionRoom,tick:number)=>room.surge===undefined?H:H-Math.max(0,tick/60-room.surge)*33;
const between=(n:number,a:number,b:number)=>Math.max(a,Math.min(n,b));
const near=(b:Body,p:Point,d=25)=>Math.hypot(b.x-p[0],b.y-p[1])<=d;
const overlap=(b:Body,r:Rect,radius:number)=>b.x+radius>r.x&&b.x-radius<r.x+r.w&&b.y+radius>r.y&&b.y-radius<r.y+r.h;
const distance=(b:Body,a:Point,c:Point)=>{
 const dx=c[0]-a[0],dy=c[1]-a[1],t=between(((b.x-a[0])*dx+(b.y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);
 return Math.hypot(b.x-a[0]-dx*t,b.y-a[1]-dy*t);
};
interface Contact {rect:Rect;index:number}
function move(before:Body,dir:Direction,solids:Contact[],radius:number,fields:Field[]){
 const [dx,dy]=vectors[dir],hits=new Set<number>();
 const b={...before};
 const local=fields.filter(field=>near(before,field.at,field.radius));
 const zero=local.some(field=>field.kind==='zero'),ice=local.some(field=>field.kind==='ice');
 const drag=ice?.98:TRANSVERSE_DRAG;
 let ax=zero?0:dx*ACCEL,ay=zero?0:dy*ACCEL;
 for(const field of local){
  if(field.kind==='conveyor'){
   const [u,v]=vectors[field.direction??'right'];
   ax+=u*(field.strength??750);ay+=v*(field.strength??750);
  }else if(field.kind==='attract'||field.kind==='repel'||field.kind==='singularity'){
   const offsetX=field.at[0]-before.x,offsetY=field.at[1]-before.y,d=Math.hypot(offsetX,offsetY)||1;
   const strength=(field.strength??800)*(field.kind==='repel'?-1:1);
   ax+=offsetX/d*strength;ay+=offsetY/d*strength;
  }
 }
 b.vx=between(b.vx*(zero?1:dx?(b.vx*dx<0?REVERSAL_DRAG:1):drag)+ax/60,-SPEED,SPEED);
 b.vy=between(b.vy*(zero?1:dy?(b.vy*dy<0?REVERSAL_DRAG:1):drag)+ay/60,-SPEED,SPEED);
 for(const axis of ['x','y'] as const){
  const velocity=axis==='x'?'vx':'vy',size=axis==='x'?W:H;
  const target=b[axis]+b[velocity]/60;
  b[axis]=between(target,radius,size-radius);
  let impact=b[axis]!==target;
  for(const {rect:r,index} of solids){
   if(!overlap(b,r,radius))continue;
   const edge=r[axis],span=axis==='x'?r.w:r.h;
   if(before[axis]<=edge-radius+.001)b[axis]=edge-radius;
   else if(before[axis]>=edge+span+radius-.001)b[axis]=edge+span+radius;
   else if(axis==='x')continue;
   else b[axis]=b[axis]<edge+span/2?edge-radius:edge+span+radius;
   b[axis]=between(b[axis],radius,size-radius);
   impact=true;hits.add(index);
  }
  if(impact)b[velocity]=0;
 }
 return {body:b,hits,impact:hits.size>0||Math.hypot(before.vx-b.vx,before.vy-b.vy)>160};
}
export function remaining(room:ActionRoom,r:Run){
 const global=room.limit!==undefined?room.limit-r.tick/60:Infinity;
 const phase=room.stages?.[r.phase];
 return Math.min(global,phase?.limit!==undefined?phase.limit-(r.tick-r.phaseTick)/60:Infinity);
}
export function step(room:ActionRoom,previous:Run,input?:Direction):Run{
 if(previous.outcome!=='running'&&(previous.outcome!=='ready'||!input))return previous;
 const r={...previous,outcome:'running' as Run['outcome'],tick:previous.tick+1,breakAt:[...previous.breakAt]};
 if(input&&(input!==r.gravity||!r.moves)){r.gravity=input;r.moves++}
 const stage=room.stages?.[r.phase],fields=[...room.fields??[],...stage?.fields??[]];
 room.platforms.forEach((p,i)=>{if(platformAt(p,r.tick).y>=surgeY(room,r.tick)&&r.breakAt[i]===-1)r.breakAt[i]=r.tick});
 const solids=room.platforms.flatMap((p,i)=>activePlatform(p,r,i)?[{rect:platformAt(p,r.tick),index:i}]:[]);
 // The first contact with a moving surface carries the rider by the platform's displacement.
 let rider=previous.player;
 let crushing=false;
 for(const {rect,index} of solids){
  const p=room.platforms[index];
  if(!p.motion)continue;
  const old=platformAt(p,r.tick-1);
  if(p.crush&&overlap(rider,rect,RADIUS)){
   const axis=p.motion.axis,delta=rect[axis]-old[axis];
   if(delta){
    const size=axis==='x'?W:H,span=axis==='x'?rect.w:rect.h;
    const pushed={...rider,[axis]:rect[axis]+(delta>0?span+RADIUS:-RADIUS)};
    if(pushed[axis]<RADIUS||pushed[axis]>size-RADIUS||solids.some(s=>s.index!==index&&overlap(pushed,s.rect,RADIUS-.01)))crushing=true;
    else rider=pushed;
   }
   continue;
  }
  if(overlap(rider,old,RADIUS+.65)&&!overlap(rider,old,RADIUS-.65))rider={...rider,x:rider.x+rect.x-old.x,y:rider.y+rect.y-old.y};
 }
 const result=move(rider,r.gravity,solids,RADIUS,fields);
 r.player=result.body;r.impact=result.impact;
 if(r.orb)r.orb=move(r.orb,r.gravity,solids,8,fields).body;
 if(room.portals){
  const [entrance,exit]=room.portals;
  const teleport=(b:Body,radius:number)=>{
   const to=near(b,entrance,19)?exit:near(b,exit,19)?entrance:null;
   if(!to)return null;
   const destination={...b,x:to[0],y:to[1]};
   return solids.some(s=>overlap(destination,s.rect,radius))?null:destination;
  };
  if(r.tick>=(r.portalUntil??0)){
   const transported=teleport(r.player,RADIUS);
   if(transported){r.player=transported;r.portalUntil=r.tick+45}
  }
  if(r.orb&&r.tick>=(r.orbPortalUntil??0)){
   const transported=teleport(r.orb,8);
   if(transported){r.orb=transported;r.orbPortalUntil=r.tick+45}
  }
 }
 for(const i of result.hits){
  const lifetime=room.platforms[i].collapse;
  if(lifetime!==undefined&&r.breakAt[i]===-1)r.breakAt[i]=r.tick+lifetime;
 }
 const bladeHit=[...room.blades??[],...stage?.blades??[]].some(b=>distance(r.player,...bladeAt(b,r.tick))<RADIUS+5);
 const beamHit=[...room.beams??[],...stage?.beams??[]].some(b=>{
  const line=beamAt(b,r.tick);return line.active&&distance(r.player,line.a,line.b)<RADIUS+4;
 });
 const surge=r.player.y+RADIUS>surgeY(room,r.tick);
 const blackHole=fields.some(f=>f.kind==='singularity'&&near(r.player,f.at,22));
 if(bladeHit||beamHit||crushing||surge||blackHole){r.outcome='collision';return r}
 if(remaining(room,r)<=0){r.outcome='timeout';return r}
 room.cores?.forEach((p,i)=>{if(near(r.player,p))r.cores|=1<<i});
 if(room.bonus&&near(r.player,room.bonus))r.bonus=true;
 if(stage&&near(r.orb??r.player,stage.goal,r.orb?22:26)){
  r.phase++;r.phaseTick=r.tick;
  const next=room.stages?.[r.phase]?.orb;
  r.orb=next?body(next):undefined;
  r.orbPortalUntil=undefined;
 }
 if(roomArmed(room,r)&&near(r.player,room.exit))r.outcome='complete';
 return r;
}
export function replay(room:ActionRoom,ticks=3600){
 const commands=new Map(room.route);
 let run=startRun(room);
 for(let i=0;i<ticks;i++){
  run=step(room,run,commands.get(i));
  if(run.outcome!=='running'&&run.outcome!=='ready')break;
 }
 return run;
}
