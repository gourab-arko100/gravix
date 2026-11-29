import * as Phaser from 'phaser';
import {activePulse,count,full,height,initialState,isTilt,opposite,same,tile,tilt,vectors,width,type Action,type Direction,type Level,type Point,type State} from './rules';
import type {Sound} from './audio';

export interface Frame {
 gravity:Direction|null;moves:number;ms:number;collected:number;bonus:number;
 keys:number;circuits:number;energy:number;anchored:boolean;busy:boolean;
 echoArmed:boolean;echoAvailable:boolean;echoActivated:boolean
}
export interface Session {change:(direction:Action)=>void;pause:(paused:boolean)=>void;destroy:()=>void}
interface Events {frame:(frame:Frame)=>void;finish:(frame:Frame)=>void;death:(reason:'hazard'|'spent')=>void;sound:(type:Sound)=>void}
type Turn=NonNullable<ReturnType<typeof tilt>>;
interface Spark {x:number;y:number;vx:number;vy:number;life:number;color:number}
const cyan=0x42efe7, violet=0xe19aff, gold=0xffbd60, red=0xff6272;
const facing:Record<Direction,number>={down:0,left:Math.PI/2,up:Math.PI,right:-Math.PI/2};
const center=([x,y]:Point)=>({x:(x+.5)*tile,y:(y+.5)*tile});

class Chamber extends Phaser.Scene {
 private art!:Phaser.GameObjects.Graphics;
 private marks!:Phaser.GameObjects.Graphics;
 private state:State;
 private turn:Turn|null=null;
 private queue:Action|null=null;
 private ix=0;
 private travel=0;
 private cooldown=0;
 private clock=0;
 private elapsed=0;
 private facing:number[]=[];
 private sparks:Spark[]=[];
 private frozen=false;
 private shake=0;
 private readonly motionPreference=window.matchMedia('(prefers-reduced-motion: reduce)');
 private get reduced(){return this.motionPreference.matches||document.documentElement.dataset.gravixMotion==='reduce'}
 private reportAt=0;

 constructor(private level:Level,private callbacks:Events,private tint?:string,private trail?:string|null){
  super('chamber');this.state=initialState(level);
 }

 create(){
  this.drawBackdrop();
  this.marks=this.add.graphics();
  this.art=this.add.graphics();
  this.level.circuits?.forEach((c,i)=>{
   const color=this.circuitColor(i);
   for(const p of [...c.plates,...c.doors]){
    const {x,y}=center(p);
    this.add.text(x+18,y-20,String(i+1),{fontFamily:'monospace',fontSize:'13px',color:Phaser.Display.Color.IntegerToColor(color).rgba}).setDepth(3);
   }
  });
  this.report();
 }
 change(action:Action){
  if(!this.art||this.frozen||this.state.outcome!=='playing')return;
  if(this.turn||this.cooldown>0){this.queue=action===(this.turn?.state.gravity??this.state.gravity)?null:action;return}
  const result=tilt(this.level,this.state,action);
  if(!result)return;
  if(!isTilt(action)){
   this.state=result.state;this.callbacks.sound('relay');this.report();return;
  }
  this.turn=result;this.ix=0;this.travel=0;
  this.callbacks.sound('switch');this.report();
 }
 pause(paused:boolean){this.frozen=paused;if(paused)this.queue=null}
 private frame():Frame{
  const s=this.state;
  return {
   gravity:this.turn?.state.gravity??s.gravity,moves:this.turn?.state.moves??s.moves,
   ms:this.elapsed,collected:count(s.cores),bonus:count(s.bonuses),keys:count(s.keys),
   circuits:count(s.circuits),energy:this.turn&&s.energy>=0&&this.ix===0?s.energy-1:s.energy<0?-1:s.energy,
   anchored:s.anchored,busy:Boolean(this.turn)||this.cooldown>0,
   echoArmed:Boolean(s.echoArmed),echoAvailable:Boolean(s.route?.length),echoActivated:Boolean(s.echoActivated)
  };
 }
 private report(){this.callbacks.frame(this.frame())}
 private circuitColor(i:number){return [gold,0xf49be2,0x9fe47d][i%3]}
 private accent(){
  return ({Laboratory:cyan,Foundry:0xf5a560,Rift:0xe29aff,'Frozen Dimension':0x9de5ff,'The Void':0xa99aff,'Gravity Core':0xffa780})[this.level.sector];
 }

 update(_time:number,delta:number){
  if(!this.art)return;
  if(!this.frozen){
   const dt=Math.min(delta,60);
   this.clock+=dt;
   if((this.turn||this.state.moves)&&this.state.outcome==='playing')this.elapsed+=dt;
   this.shake=Math.max(0,this.shake-dt/85);
   for(const p of this.sparks){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt/360}
   this.sparks=this.sparks.filter(p=>p.life>0);
   if(this.turn)this.advance(dt);
   else if(this.cooldown>0){
    this.cooldown=Math.max(0,this.cooldown-dt);
    if(!this.cooldown){this.report();this.useQueue()}
   }
   if(this.clock>=this.reportAt&&this.state.outcome==='playing'){this.reportAt=this.clock+100;this.report()}
  }
  this.draw();
 }
 private useQueue(){
  const queued=this.queue;
  this.queue=null;
  if(queued)this.change(queued);
 }
 private segment(){return Math.max(23,58-this.ix*9)}
 private advance(dt:number){
  const turn=this.turn!;
  this.travel+=dt;
  while(this.ix<turn.shots.length&&this.travel>=this.segment()){
   this.travel-=this.segment();
   const next=turn.shots[this.ix++];
   this.onStep(next);
   if(turn.jumped[this.ix-1]?.length)this.callbacks.sound('portal');
   this.state=next;
  }
  if(this.ix<turn.shots.length)return;
  if(!turn.shots.length&&this.travel<82)return;
  this.turn=null;this.state=turn.state;
  if(!this.reduced)this.shake=.9;
  this.burst(this.state.actors[0],this.accent(),5);
  if(this.state.outcome==='complete'){
   this.callbacks.sound('exit');this.callbacks.finish(this.frame());return;
  }
  if(this.state.outcome==='hazard'||this.state.outcome==='spent'){
   this.report();this.callbacks.sound('death');this.callbacks.death(this.state.outcome);return;
  }
  this.cooldown=this.level.cooldown??0;
  this.report();
  if(!this.cooldown)this.useQueue();
 }
 private onStep(next:State){
  if(!this.reduced&&this.trail!==null){
   const {x,y}=center(this.state.actors[0]),destination=center(next.actors[0]);
   if(this.sparks.length<160&&(x!==destination.x||y!==destination.y))this.sparks.push({x,y,vx:0,vy:0,life:.4,color:this.trail?parseInt(this.trail.slice(1),16):this.accent()});
  }
  if(next.cores!==this.state.cores||next.bonuses!==this.state.bonuses){
   const gained=(points:Point[]|undefined,diff:number,color:number)=>points?.forEach((p,i)=>{if(diff&(1<<i))this.burst(p,color,14)});
   gained(this.level.cores,next.cores^this.state.cores,cyan);
   gained(this.level.bonuses,next.bonuses^this.state.bonuses,gold);
   this.callbacks.sound('crystal');
  }
  if(next.keys!==this.state.keys||next.circuits!==this.state.circuits||next.cells!==this.state.cells||next.echoActivated!==this.state.echoActivated)this.callbacks.sound('relay');
 }
 private burst(p:Point,color:number,n:number){
  if(this.reduced)return;
  if(this.sparks.length+n>160)this.sparks.splice(0,this.sparks.length+n-160);
  const {x,y}=center(p);
  for(let i=0;i<n;i++){
   const a=i/n*Math.PI*2,s=.05+Math.random()*.17;
   this.sparks.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:1,color});
  }
 }
 private drawBackdrop(){
  const g=this.add.graphics().setDepth(-1),accent=this.accent();
  g.fillStyle(({Laboratory:0x081018,Foundry:0x17121a,Rift:0x1c112d,'Frozen Dimension':0x10283a,'The Void':0x120c26,'Gravity Core':0x2c1419})[this.level.sector]).fillRect(0,0,width,height);
  for(let i=0;i<12;i++)g.fillStyle(accent,.012).fillEllipse(width*.48,height*.52,width*(1-i*.058),height*(1-i*.057));
  g.lineStyle(1,accent,.08);
  for(let x=0;x<=width;x+=tile)g.lineBetween(x,0,x,height);
  for(let y=0;y<=height;y+=tile)g.lineBetween(0,y,width,y);
  for(let x=tile/2;x<width;x+=tile)for(let y=tile/2;y<height;y+=tile)g.fillStyle(accent,.14).fillCircle(x,y,1.4);
  g.lineStyle(2,accent,.36).strokeRect(1,1,width-2,height-2);
  for(const p of this.level.walls)this.wall(g,p,accent,true);
  for(const p of this.level.hazards??[]){
   const {x,y}=center(p);
   g.fillStyle(0x2c1a24).fillRect(x-30,y-30,60,60).lineStyle(1,red,.55).strokeRect(x-30,y-30,60,60);
   for(const dx of [-16,0,16])g.fillStyle(red).fillTriangle(x+dx-7,y+9,x+dx+7,y+9,x+dx,y-11);
  }
 }
 private wall(g:Phaser.GameObjects.Graphics,p:Point,color:number,closed:boolean){
  const {x,y}=center(p);
  g.fillStyle(closed?0x212937:0x172029,closed?1:.35).fillRect(x-30,y-30,60,60);
  g.lineStyle(1,color,closed?.52:.27).strokeRect(x-30,y-30,60,60);
  if(closed){
   g.fillStyle(color,.7).fillRect(x-25,y-25,26,2);
   for(let dx=-22;dx<25;dx+=8)g.lineStyle(1,color,.27).lineBetween(x+dx,y+23,x+dx+5,y+17);
  }
 }
 private icon(g:Phaser.GameObjects.Graphics,p:Point,color:number,symbol:'circle'|'triangle'){
  const {x,y}=center(p);
  if(symbol==='triangle')g.lineStyle(3,color).strokeTriangle(x-9,y+7,x+9,y+7,x,y-9);
  else g.lineStyle(3,color).strokeCircle(x,y,8);
 }
 private dock(g:Phaser.GameObjects.Graphics,p:Point,color:number,active:boolean){
  const {x,y}=center(p);
  g.fillStyle(color,active?.14:.04).fillRoundedRect(x-24,y-24,48,48,8);
  g.lineStyle(2,color,active?1:.48).strokeRoundedRect(x-24,y-24,48,48,8);
  if(active)g.fillStyle(color).fillTriangle(x-4,y-7,x-4,y+7,x+8,y);
  else{
   g.lineStyle(2,color,.62).strokeRoundedRect(x-8,y-1,16,12,3);
   g.strokeCircle(x,y-3,5);
  }
 }
 private draw(){
  const g=this.art.clear(),m=this.marks.clear(),s=this.state,level=this.level;
  const pulse=this.reduced?0:Math.sin(this.clock/300);
  const open=s.cores===full(level.cores.length)&&s.circuits===full(level.circuits?.length??0)&&s.keys===full(level.keyDoors?.length??0)&&(!level.echo||Boolean(s.echoActivated));
  this.dock(m,level.exit,cyan,open);
  if(level.partner)this.dock(m,level.partner.exit,violet,open);
  if(level.echo){
   const echo=s.echoAt??this.turn?.shots[this.ix]?.echoAt;
   const on=Boolean(echo&&same(echo,level.echo.plate));
   const {x,y}=center(level.echo.plate);
   m.lineStyle(2,0x9abcff,on?1:.55).strokeCircle(x,y,20).strokeRect(x-9,y-9,18,18);
   for(const p of level.echo.doors)this.wall(m,p,0x9abcff,!on);
   if(echo){
    const ghost=center(echo);
    m.fillStyle(0x9abcff,.24).fillRoundedRect(ghost.x-16,ghost.y-15,32,30,7);
    m.lineStyle(2,0xa7ceff,.7).strokeRoundedRect(ghost.x-16,ghost.y-15,32,30,7);
   }
  }
  level.fragile?.forEach((p,i)=>{
   if(s.fractured&(1<<i))return;
   this.wall(m,p,0xa6ebd2,true);
   const {x,y}=center(p);
   m.lineStyle(2,0xa6ebd2,.8).lineBetween(x-17,y-23,x-4,y+3).lineBetween(x-4,y+3,x+11,y-5).lineBetween(x+11,y-5,x+20,y+20);
  });
  const beam=activePulse(level,this.turn?this.turn.state.moves-1:s.moves);
  const sockets=new Set(level.pulse?.flat().map(p=>p.join(',')));
  for(const id of sockets){
   const [x,y]=id.split(',').map(Number),p:Point=[x,y];
   const pos=center(p),live=beam?.some(b=>b[0]===x&&b[1]===y);
   m.fillStyle(red,live?.21:.04).fillRect(pos.x-30,pos.y-30,60,60);
   m.lineStyle(live?3:1,red,live?.95:.25).lineBetween(pos.x-26,pos.y,pos.x+26,pos.y);
  }
  level.circuits?.forEach((c,i)=>{
   const color=this.circuitColor(i),on=Boolean(s.circuits&(1<<i));
   for(const p of c.doors)this.wall(m,p,color,!on);
   for(const p of c.plates){
    const {x,y}=center(p);
    m.fillStyle(color,on?.38:.09).fillRoundedRect(x-22,y-22,44,44,5);
    m.lineStyle(2,color,.8).strokeRoundedRect(x-22,y-22,44,44,5).strokeRect(x-8,y-8,16,16);
   }
  });
  level.keyDoors?.forEach(({key,door,symbol},i)=>{
   const has=Boolean(s.keys&(1<<i)),color=symbol==='circle'?0xfa8abe:0xf5d47b;
   this.wall(m,door,color,!has);
   if(!has){
    this.icon(m,key,color,symbol);
    this.icon(m,door,color,symbol);
   }
  });
  level.portals?.forEach(p=>{
   const {x,y}=center(p);
   m.lineStyle(2,0x85a9ff,.8).strokeCircle(x,y,17+pulse*2).strokeCircle(x,y,12);
  });
  level.reverse?.forEach(p=>{
   const {x,y}=center(p);
   m.lineStyle(2,violet,.7).strokeRect(x-19,y-19,38,38);
   m.fillStyle(violet).fillTriangle(x-13,y-5,x-3,y-12,x-3,y+2).fillTriangle(x+13,y+5,x+3,y-2,x+3,y+12);
  });
  level.oneWay?.forEach(({at,dir})=>{
   const {x,y}=center(at),[dx,dy]=vectors[dir];
   m.fillStyle(0x99bfa9,.14).fillRect(x-27,y-27,54,54);
   m.fillStyle(0xaecdb8).fillTriangle(x+dx*9,y+dy*9,x-dx*7+dy*7,y-dy*7-dx*7,x-dx*7-dy*7,y-dy*7+dx*7);
  });
  level.cores.forEach((p,i)=>{if(!(s.cores&(1<<i)))this.diamond(m,p,cyan,true,pulse)});
  level.bonuses?.forEach((p,i)=>{if(!(s.bonuses&(1<<i)))this.diamond(m,p,gold,false,pulse)});
  level.batteries?.forEach((p,i)=>{
   if(s.cells&(1<<i))return;
   const {x,y}=center(p);
   m.lineStyle(2,0xb2eb7d).strokeRoundedRect(x-11,y-15,22,30,4);
   m.fillStyle(0xb2eb7d).fillRect(x-4,y-18,8,3).fillRect(x-5,y-7,10,14);
  });
  for(const p of this.sparks)g.fillStyle(p.color,p.life*.8).fillCircle(p.x,p.y,p.life*3+1);
  const robots=level.partner?2:1;
  const next=this.turn?.shots[this.ix];
  const fraction=Phaser.Math.Clamp(this.travel/this.segment(),0,1);
  for(const [i,p] of s.actors.entries()){
   const dest=next?.actors[i],from=center(p);
   const to=dest&&!this.turn?.jumped[this.ix]?.includes(i)?center(dest):from;
   const x=Phaser.Math.Linear(from.x,to.x,fraction),y=Phaser.Math.Linear(from.y,to.y,fraction);
   if(i>=robots){
    const marked=level.anchor===i-robots, color=marked?violet:gold;
    g.fillStyle(0x3a2c34).fillRoundedRect(x-19,y-19,38,38,5);
    g.lineStyle(2,color).strokeRoundedRect(x-19,y-19,38,38,5).strokeRect(x-7,y-7,14,14);
    if(marked)g.lineStyle(2,violet,s.anchored?1:.35).strokeCircle(x,y,25);
    continue;
   }
   const gravity=this.turn?.state.gravity??s.gravity??'down';
   const angle=facing[i===1?opposite[gravity]:gravity];
   this.facing[i]=this.reduced?angle:Phaser.Math.Angle.RotateTo(this.facing[i]??0,angle,this.frozen?0:.19);
   const color=i===1?violet:cyan;
   g.save();g.translateCanvas(x+Math.sin(this.clock)*this.shake,y);g.rotateCanvas(this.facing[i]);
   g.fillStyle(color,.1).fillCircle(0,0,26);
   g.fillStyle(this.tint&&i===0?parseInt(this.tint.slice(1),16):0xaec8ce).fillRoundedRect(-16,-15,32,31,8);
   g.fillStyle(0x182637).fillRoundedRect(-13,-11,26,21,6);
   const lid=s.outcome==='hazard'?2:6;
   g.fillStyle(color).fillRoundedRect(-9,-5,5,lid,1).fillRoundedRect(4,-5,5,lid,1);
   g.lineStyle(2,0xaec8ce).lineBetween(7,-13,10,-21);
   g.fillStyle(color).fillCircle(10,-21,3);g.restore();
  }
 }
 private diamond(g:Phaser.GameObjects.Graphics,p:Point,color:number,required:boolean,pulse:number){
  const {x,y}=center(p),dy=required?pulse*3:0,size=required?10:6;
  if(required)g.lineStyle(1,color,.54).strokeCircle(x,y,21);
  g.fillStyle(color).fillTriangle(x-size,y+dy,x+size,y+dy,x,y+dy+size*1.45);
  g.fillStyle(required?0xd8fffa:color,.9).fillTriangle(x-size,y+dy,x+size,y+dy,x,y+dy-size*1.45);
 }
}
export function mount(node:HTMLElement,level:Level,events:Events,tint?:string,trail?:string|null):Session{
 const scene=new Chamber(level,events,tint,trail);
 const game=new Phaser.Game({
  type:Phaser.CANVAS,parent:node,width,height,scene,banner:false,audio:{noAudio:true},
  scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},render:{antialias:true}
 });
 return {change:a=>scene.change(a),pause:p=>scene.pause(p),destroy:()=>game.destroy(true)};
}
