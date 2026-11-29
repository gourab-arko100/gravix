import {activePlatform,bladeAt,beamAt,H,platformAt,roomArmed,surgeY,W,type ActionRoom,type Run} from './action-rules';
import type {Point} from './rules';

export interface Particle {x:number;y:number;dx:number;dy:number;age:number;color:string}
function line(ctx:CanvasRenderingContext2D,a:Point,b:Point,color:string,width:number){
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();
}
function ring(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,color:string,w=2){
 ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();
}
function diamond(ctx:CanvasRenderingContext2D,p:Point,r:number,color:string){
 const [x,y]=p;ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r*.7,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r*.7,y);ctx.closePath();ctx.fill();
}
export function drawAction(ctx:CanvasRenderingContext2D,room:ActionRoom,run:Run,tint:string,particles:Particle[],ambient:number,heading:number){
 const bg=ctx.createLinearGradient(0,0,W,H);
 const colors=room.world==='Frozen Dimension'?['#0a1d31','#16384e','#182c42','#76dcff']:
  room.world==='The Void'?['#080d1b','#1c1435','#0d192e','#a68cff']:
  room.world==='Gravity Core'?['#1e1013','#3b1b21','#17161e','#ffa56e']:['#101021','#211331','#10171d','#d784f3'];
 bg.addColorStop(0,colors[0]);bg.addColorStop(.53,colors[1]);bg.addColorStop(1,colors[2]);
 ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 for(let i=0;i<W;i+=28)line(ctx,[i,0],[i,H],colors[3]+'1e',1);
 for(let i=0;i<H;i+=28)line(ctx,[0,i],[W,i],colors[3]+'1c',1);
 for(let i=0;i<44;i++){
  const x=(i*113+ambient*(i%3)*.013)%W,y=(i*59)%H;
  ctx.fillStyle=i%4===0?'#e9bafa8c':'#aa7eba52';ctx.fillRect(x,y,2,2);
 }
 const stage=room.stages?.[run.phase];
 for(const field of [...room.fields??[],...stage?.fields??[]]){
  const color=field.kind==='singularity'?'#bd9dff':field.kind==='conveyor'?'#f5bd7d':'#96dcf1';
  const [x,y]=field.at;
  ring(ctx,x,y,field.radius,color+'80',1);
  ctx.textAlign='center';ctx.font='bold 12px monospace';ctx.fillStyle=color;
  const label={ice:'ICE',zero:'ZERO G',singularity:'EVENT HORIZON',attract:'PULL',repel:'PUSH',conveyor:'FLOW '+(field.direction??'right').toUpperCase()}[field.kind];
  ctx.fillText(label,x,Math.min(H-8,y+field.radius*.55));
  if(field.kind==='singularity'){ctx.fillStyle='#05030e';ctx.beginPath();ctx.arc(x,y,22,0,Math.PI*2);ctx.fill();ring(ctx,x,y,22,color,2)}
 }
 for(const p of room.portals??[]){ring(ctx,...p,18,'#cda8fa',3);ring(ctx,...p,11+Math.sin(ambient/180)*2,'#70f5fa',2)}
 if(room.stages){
  const cx=425,cy=224,r=96+Math.sin(ambient/300)*6;
  ring(ctx,cx,cy,138,'#c788f54f',2);ring(ctx,cx,cy,r,'#d885ef85',5);ring(ctx,cx,cy,r-26,'#a880ae66');
  const shell=stage?colors[3]:'#493954';
  if(room.id==='oracle'){
   ctx.fillStyle=shell;ctx.beginPath();ctx.ellipse(cx,cy,67,33,0,0,Math.PI*2);ctx.fill();
   ring(ctx,cx+Math.sin(ambient/420)*17,cy,20,'#efc3fc',4);
  }else if(room.id==='warden'){
   ctx.fillStyle=shell;ctx.fillRect(cx-41,cy-41,82,82);
   for(const dx of [-58,58])line(ctx,[cx+dx,cy-35],[cx+dx,cy+35],'#e2b1f4',6);
   ctx.strokeStyle='#f2bbfc';ctx.strokeRect(cx-20,cy-20,40,40);
  }else if(room.id==='cryo-sentinel'){
   for(let i=0;i<6;i++){
    const angle=i*Math.PI/3;
    line(ctx,[cx+Math.cos(angle)*26,cy+Math.sin(angle)*26],[cx+Math.cos(angle)*71,cy+Math.sin(angle)*71],shell,9);
   }
  }else if(room.id==='singularity'){
   ring(ctx,cx,cy,52,shell,7);ring(ctx,cx,cy,33,shell,2);diamond(ctx,[cx,cy],16,'#110b20');
  }else{
   for(let i=0;i<3;i++){
    const angle=ambient/420+i*2.094;
    diamond(ctx,[cx+Math.cos(angle)*37,cy+Math.sin(angle)*37],18,shell);
   }
   diamond(ctx,[cx,cy],24,stage?'#f4a2c3':shell);
  }
  ctx.textAlign='center';ctx.font='bold 14px monospace';ctx.fillStyle='#e8bdeb';
  ctx.fillText(stage?'CORE PHASE '+(run.phase+1):'CORE OFFLINE',cx,cy+138);
 }
 for(const [i,p] of room.platforms.entries()){
  if(!activePlatform(p,run,i))continue;
  const r=platformAt(p,run.tick),cracking=run.breakAt[i]>=0;
  ctx.fillStyle=p.crush?'#5a2444':cracking?'#71374b':'#30243f';
  ctx.fillRect(r.x,r.y,r.w,r.h);
  ctx.strokeStyle=p.crush?'#ff629e':p.motion?'#d39cff':'#8c698b';ctx.lineWidth=2;ctx.strokeRect(r.x+1,r.y+1,r.w-2,r.h-2);
  if(p.collapse||p.crush){for(let x=r.x+8;x<r.x+r.w-8;x+=14)line(ctx,[x,r.y+4],[x-5,r.y+11],cracking?'#ffd191':'#d088ac',2)}
  else if(p.motion)line(ctx,[r.x+9,r.y+r.h/2],[r.x+r.w-9,r.y+r.h/2],'#ad8ddd',2);
 }
 for(const blade of [...room.blades??[],...stage?.blades??[]]){
  const [a,b]=bladeAt(blade,run.tick);
  ring(ctx,...blade.at,blade.radius,'#ed669e4c',1);
  line(ctx,a,b,'#761843',13);line(ctx,a,b,'#ff91bd',4);
  ring(ctx,...blade.at,11,'#ff7eb0',4);
 }
 for(const beam of [...room.beams??[],...stage?.beams??[]]){
  const data=beamAt(beam,run.tick);
  line(ctx,data.a,data.b,data.active?'#e8478899':'#ef6a9646',data.active?14:2);
  if(data.active)line(ctx,data.a,data.b,'#ffe3e9',3);
 }
 const surface=surgeY(room,run.tick);
 if(surface<H){
  ctx.fillStyle='#b134696d';ctx.fillRect(0,surface,W,H-surface);
  line(ctx,[0,surface],[W,surface],'#ff80a6',4);
 }
 const [ex,ey]=room.exit;
 ring(ctx,ex,ey,23,roomArmed(room,run)?'#a0ffeb':'#b19cb0',4);
 if(stage){
  ring(ctx,...stage.goal,24,'#f9c778',3);ring(ctx,...stage.goal,12,'#f9c778');
  if(run.orb)diamond(ctx,[run.orb.x,run.orb.y],13,'#ffd58a');
 }
 room.cores?.forEach((p,i)=>{if(!(run.cores&(1<<i))){ring(ctx,...p,17,'#9defe4');diamond(ctx,p,10,'#a9fcf3')}});
 if(room.bonus&&!run.bonus)diamond(ctx,room.bonus,8,'#ffca82');
 for(const p of particles){
  ctx.globalAlpha=p.age;ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,4,4);
 }
 ctx.globalAlpha=1;
 const b=run.player;
 ctx.save();ctx.translate(b.x,b.y);ctx.rotate(heading);
 const speed=Math.min(1,Math.hypot(b.vx,b.vy)/445);
 ctx.scale(run.impact?1.15:1-speed*.1,run.impact?.86:1+speed*.19);
 ctx.fillStyle=tint;ctx.beginPath();ctx.roundRect(-11,-11,22,23,6);ctx.fill();
 ctx.fillStyle='#1c172a';ctx.beginPath();ctx.roundRect(-8,-7,16,12,3);ctx.fill();
 ctx.fillStyle='#f5f2ff';ctx.fillRect(-5,-4,3,4);ctx.fillRect(2,-4,3,4);
 ctx.restore();
 ctx.strokeStyle='#b386d996';ctx.lineWidth=2;ctx.strokeRect(1,1,W-2,H-2);
}
