export type Direction = 'down'|'up'|'left'|'right';
export type Point = readonly [x:number,y:number];
export const vectors:Record<Direction,Point>={down:[0,1],up:[0,-1],left:[-1,0],right:[1,0]};
export const opposite:Record<Direction,Direction>={down:'up',up:'down',left:'right',right:'left'};
export const directions:Direction[]=['up','right','down','left'];
export const columns=14, rows=8, tile=64;
export const width=columns*tile,height=rows*tile;
export interface Circuit {plates:Point[];doors:Point[]}
export const worlds=['Laboratory','Foundry','Rift','Frozen Dimension','The Void','Gravity Core'] as const;
export type World=(typeof worlds)[number];
export interface Level {
 id:string;name:string;sector:World;mechanic:string;hints:[string,string];
 start:Point;exit:Point;partner?:{start:Point;exit:Point};
 walls:Point[];cores:Point[];bonuses?:Point[];hazards?:Point[];
 cubes?:Point[];anchor?:number;circuits?:Circuit[];
 keyDoors?:{key:Point;door:Point;symbol:'circle'|'triangle'}[];
 portals?:[Point,Point];budget?:number;batteries?:Point[];
 reverse?:Point[];oneWay?:{at:Point;dir:Direction}[];
 fragile?:Point[];pulse?:Point[][];
 echo?:{plate:Point;doors:Point[]};
 cooldown?:number;par:number;solution:string;
}
export interface State {
 actors:Point[];gravity:Direction|null;cores:number;bonuses:number;keys:number;
 cells:number;circuits:number;energy:number;anchored:boolean;moves:number;fractured:number;
 route?:Point[];echoArmed?:boolean;echoAt?:Point;echoActivated?:boolean;
 outcome:'playing'|'complete'|'hazard'|'spent';
}
export type Action=Direction|'anchor'|'echo';
export const isTilt=(action:Action)=>action!=='anchor'&&action!=='echo';
export const keyActions:Record<string,Action>={U:'up',R:'right',D:'down',L:'left',A:'anchor',E:'echo'};
export const same=(a:Point,b:Point)=>a[0]===b[0]&&a[1]===b[1];
const has=(points:Point[]|undefined,at:Point)=>points?.some(p=>same(p,at))??false;
export const full=(n:number)=>(1<<n)-1;
export const count=(mask:number)=>mask.toString(2).replaceAll('0','').length;
export function initialState(level:Level):State{
 return {actors:[level.start,...(level.partner?[level.partner.start]:[]),...level.cubes??[]],
 gravity:null,cores:0,bonuses:0,keys:0,cells:0,circuits:0,energy:level.budget??-1,anchored:false,moves:0,fractured:0,outcome:'playing'};
}
export const activePulse=(level:Level,moves:number)=>level.pulse?.[moves%level.pulse.length];
function collected(mask:number,points:Point[]|undefined,robots:Point[]){
 return points?.reduce((next,p,i)=>robots.some(a=>same(a,p))?next|(1<<i):next,mask)??mask;
}
export function tilt(level:Level,before:State,action:Action){
 if(before.outcome!=='playing')return null;
 const state:State={...before,actors:[...before.actors]};
 if(action==='echo'){
  if(!level.echo||!state.route?.length)return null;
  state.echoArmed=!state.echoArmed;
  return {state,shots:[] as State[],jumped:[] as number[][]};
 }
 if(action==='anchor'){
  if(level.anchor===undefined)return null;
  state.anchored=!state.anchored;
  return {state,shots:[] as State[],jumped:[] as number[][]};
 }
 if(state.energy===0||state.gravity===action)return null;
 const robots=level.partner?2:1;
 const anchor=level.anchor===undefined?-1:robots+level.anchor;
 const stateAt=(i:number)=>state.actors[i];
 const actors=state.actors.map((p,i)=>({
  index:i,velocity:(i===1&&Boolean(level.partner))!==has(level.reverse,p)?opposite[action]:action,
  sent:false
 }));
 const shots:State[]=[];
 const jumped:number[][]=[];
 const beam=activePulse(level,before.moves);
 const replay=state.echoArmed?state.route:undefined;
 const route=level.echo?[state.actors[0]]:undefined;
 state.echoArmed=false;
 let breaking=0;
 const blocked=(at:Point,dir:Direction)=>{
  const [x,y]=at;
  return x<0||x>=columns||y<0||y>=rows||has(level.walls,at)
   ||Boolean(level.circuits?.some((c,i)=>!(state.circuits&(1<<i))&&has(c.doors,at)))
   ||Boolean(level.keyDoors?.some((entry,i)=>!(state.keys&(1<<i))&&same(entry.door,at)))
   ||Boolean(level.echo&&has(level.echo.doors,at)&&(!state.echoAt||!same(level.echo.plate,state.echoAt)))
   ||Boolean(level.oneWay?.some(entry=>same(entry.at,at)&&dir!==entry.dir));
 };
 state.gravity=action;
 state.moves++;
 if(state.energy>0)state.energy--;
 for(let step=0;step<columns*rows;step++){
  state.echoAt=replay?.[Math.min(step,replay.length-1)];
  if(state.echoAt&&level.echo&&same(state.echoAt,level.echo.plate))state.echoActivated=true;
  const claims=new Map<number,Point>();
  const targets=new Map<number,Point>();
  for(const actor of actors){
   const {index,velocity}=actor;
   if(index===anchor&&state.anchored)continue;
   const [x,y]=stateAt(index),[dx,dy]=vectors[velocity];
   const dest:Point=[x+dx,y+dy];
   const fragile=level.fragile?.findIndex(p=>same(p,dest))??-1;
   if(fragile>=0&&!(state.fractured&(1<<fragile))){breaking|=1<<fragile;continue}
   if(!blocked(dest,velocity))targets.set(index,dest);
  }
  for(const [index,dest] of targets){
   if([...targets.values()].filter(p=>same(p,dest)).length===1)claims.set(index,dest);
  }
  // A chain moves together when its foremost actor can advance. Opposing cycles stop.
  function canMove(index:number,seen:Set<number>):boolean{
   const next=claims.get(index);
   if(!next||seen.has(index))return false;
   const occupant=state.actors.findIndex(p=>same(p,next));
   if(occupant<0)return true;
   seen.add(index);
   return canMove(occupant,seen);
  }
  const moving=[...claims.keys()].filter(i=>canMove(i,new Set()));
  if(!moving.length&&step>=(replay?.length??0))break;
  for(const i of moving)state.actors[i]=claims.get(i)!;
  const J:number[]=[];
  if(level.portals){
   const [a,b]=level.portals;
   for(const i of moving){
    const p=stateAt(i),to=same(p,a)?b:same(p,b)?a:null;
    if(to&&!actors[i].sent&&!state.actors.some(other=>same(other,to))){
     state.actors[i]=to;
     actors[i].sent=true;
     J.push(i);
    }
   }
  }
  const crew=state.actors.slice(0,robots);
  route?.push(crew[0]);
  state.cores=collected(state.cores,level.cores,crew);
  state.bonuses=collected(state.bonuses,level.bonuses,crew);
  state.keys=collected(state.keys,level.keyDoors?.map(k=>k.key),crew);
  const oldCells=state.cells;
  state.cells=collected(state.cells,level.batteries,crew);
  if(state.energy>=0)state.energy+=2*count(state.cells^oldCells);
  level.circuits?.forEach((c,i)=>{
   if(c.plates.every(p=>state.actors.slice(robots).some(box=>same(box,p))))state.circuits|=1<<i;
  });
  if(crew.some(p=>has(level.hazards,p)||has(beam,p)))state.outcome='hazard';
  shots.push({...state,actors:[...state.actors]});
  jumped.push(J);
  if(state.outcome==='hazard')break;
 }
 while(route&&route.length>1&&same(route[route.length-1],route[route.length-2]))route.pop();
 state.route=route&&route.length>1?route:undefined;
 state.echoAt=undefined;
 state.fractured|=breaking;
 if(state.actors.slice(0,robots).some(p=>has(beam,p)))state.outcome='hazard';
 if(state.outcome==='playing'){
  const charged=state.cores===full(level.cores.length);
  const latched=state.circuits===full(level.circuits?.length??0);
  const keyed=state.keys===full(level.keyDoors?.length??0);
  if(charged&&latched&&keyed&&(!level.echo||state.echoActivated)&&same(state.actors[0],level.exit)&&(!level.partner||same(state.actors[1],level.partner.exit)))state.outcome='complete';
  else if(state.energy===0)state.outcome='spent';
 }
 return {state,shots,jumped};
}
export function stars(state:{moves:number;bonus:number},level:Level){
 return 1+Number(state.moves<=level.par)+Number(state.bonus===(level.bonuses?.length??0));
}


