'use client';

import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowDown,ArrowLeft,ArrowRight,ArrowUp,Clock,Diamond,Play,RotateCcw,Share2,Star,Trophy} from 'lucide-react';
import {campaignAction,nextOuter,worldTheme} from '../game/campaign';
import {H,remaining,roomArmed,startRun,STEP,step,W,type ActionRoom,type Run} from '../game/action-rules';
import {drawAction,type Particle} from '../game/action-draw';
import {achievements,campaignStats,challengeLink,dailyRoom,dailyStreak,nextMission,riftOrder,skins,trails,utcDate,validDate} from '../game/expedition';
import {riftLogic} from '../game/rift-logic';
import type {Direction} from '../game/rules';
import type {RecordEntry,Save} from '../game/save';
import {sound,atmosphere,unlockAudio} from '../game/audio';
import {directionInput} from '../game/direction-input';
import {downloadResult} from '../game/result-card';
import {directionFor,type Bindings} from '../game/controls';

const arrows={up:ArrowUp,left:ArrowLeft,down:ArrowDown,right:ArrowRight};
const format=(ticks:number)=>(ticks/60).toFixed(2)+'s';
const dismiss=(id:string)=>campaignAction.find(room=>room.id===id);
type Props={save:Save;onRecord:(id:string,record:RecordEntry)=>string[];onSkin:(id:string)=>void;onTrail:(id:string)=>void;onDeath:()=>void;onLogic:(index:number)=>void;onMission:(id:string)=>void;onCampaign:()=>void;onBack:()=>void;entry:string;blocked:boolean};

function Board({room,tint,trail,bindings,muted,blocked,onFinish,onDeath,onBack,onNext}:{room:ActionRoom;tint:string;trail?:string|null;bindings:Bindings;muted:boolean;blocked:boolean;onFinish:(record:RecordEntry)=>string[];onDeath:()=>void;onBack:()=>void;onNext?:()=>void}){
 const canvas=useRef<HTMLCanvasElement>(null),[input]=useState(directionInput);
 const panel=useRef<HTMLElement>(null);
 const pointer=useRef<{x:number;y:number}|null>(null),paused=useRef(false);
 const [hud,setHud]=useState(()=>startRun(room)),[stopped,setStopped]=useState(false),[attempt,setAttempt]=useState(0);
 const [shareText,setShareText]=useState(''),[notice,setNotice]=useState('');
 const [awards,setAwards]=useState<string[]>([]);
 const status=useRef({muted,blocked,onFinish,onDeath,bindings});
 useEffect(()=>{status.current={muted,blocked,onFinish,onDeath,bindings};if(blocked)input.clear()},[muted,blocked,onFinish,onDeath,input,bindings]);
 function send(d:Direction){if(!paused.current&&!blocked){if(!muted&&hud.outcome==='ready')unlockAudio();input.set(d)}}
 function restart(){input.clear();paused.current=false;setStopped(false);setShareText('');setNotice('');setAwards([]);setHud(startRun(room));setAttempt(i=>i+1)}
 function toggle(){paused.current=!paused.current;input.clear();setStopped(paused.current)}
 function fullscreen(){
  if(document.fullscreenElement){void document.exitFullscreen().catch(()=>{});return}
  void panel.current?.requestFullscreen?.().catch(()=>{});
 }
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{
   if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||status.current.blocked||(e.target instanceof Element&&e.target.matches('input,select,textarea')))return;
   if(e.key==='Escape'){e.preventDefault();toggle();return}
   if(e.key.toLowerCase()==='r'){e.preventDefault();restart();return}
   if(e.key.toLowerCase()==='f'){e.preventDefault();fullscreen();return}
   const d=directionFor(e.key,status.current.bindings);
   if(d&&!paused.current){e.preventDefault();if(!status.current.muted)unlockAudio();input.set(d)}
  };
  const hidden=()=>{if(document.hidden&&!paused.current)toggle()};
  window.addEventListener('keydown',key);document.addEventListener('visibilitychange',hidden);
  return ()=>{window.removeEventListener('keydown',key);document.removeEventListener('visibilitychange',hidden)};
 // A board is keyed by its room. These controls use refs for the running session.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[room]);
 const running=hud.outcome==='running';
 useEffect(()=>{
  if(muted||blocked||stopped||!running)return;
  return atmosphere(room.intro?'boss':room.world??'Rift');
 },[muted,blocked,stopped,room.intro,room.world,running]);
 useEffect(()=>{
  const el=canvas.current,ctx=el?.getContext('2d');
  if(!el||!ctx)return;
  let run=startRun(room),last=0,accumulator=0,raf=0,visual=0,heading=0,particles:Particle[]=[];
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduced=()=>preference.matches||document.documentElement.dataset.gravixMotion==='reduce';
  function burst(x:number,y:number,col:string,n:number){
   if(reduced())return;
   if(particles.length+n>160)particles.splice(0,particles.length+n-160);
   for(let i=0;i<n;i++){
    const angle=i/n*Math.PI*2,d=1.3+(i%5)*.52;
    particles.push({x,y,dx:Math.cos(angle)*d,dy:Math.sin(angle)*d,age:1,color:col});
   }
  }
  function emit(kind:Parameters<typeof sound>[0]){if(!status.current.muted)sound(kind)}
  function frame(now:number){
   const elapsed=last?Math.min(now-last,100):0;last=now;
   if(!paused.current&&!status.current.blocked){
    if(!reduced())visual+=elapsed;
    accumulator+=elapsed;
    while(accumulator>=STEP){
     accumulator-=STEP;
     const prior=run,d=input.take();
     run=step(room,prior,d);
     if(run===prior)continue;
     if(run.moves!==prior.moves){emit('switch');burst(run.player.x,run.player.y,'#d7a0ff',5)}
     if(run.cores!==prior.cores||run.bonus!==prior.bonus){emit('crystal');burst(run.player.x,run.player.y,'#9ff5e3',18)}
     if(run.phase!==prior.phase){emit('relay');burst(run.player.x,run.player.y,'#ffcc7d',27)}
     if(run.impact&&!prior.impact){emit('impact');burst(run.player.x,run.player.y,'#db9ace',5)}
     if(run.portalUntil!==prior.portalUntil){emit('portal');burst(run.player.x,run.player.y,'#9efaf7',14)}
     if(trail!==null&&!reduced()&&particles.length<160&&run.tick%3===0&&Math.hypot(run.player.vx,run.player.vy)>130)
      particles.push({x:prior.player.x,y:prior.player.y,dx:0,dy:0,age:.53,color:trail??'#b9b0eb'});
     let collapsed=false;
     room.platforms.forEach((p,i)=>{if(run.breakAt[i]===run.tick){burst(p.x+p.w/2,p.y+p.h/2,'#f4a172',17);collapsed=true}});
     if(collapsed)emit('collapse');
     if(run.phase===prior.phase&&remaining(room,prior)>2&&remaining(room,run)<=2)emit('warning');
     if(run.outcome==='complete'){
      emit('exit');burst(run.player.x,run.player.y,'#baffdf',40);
      const unlocked=status.current.onFinish({stars:1+Number(run.tick<=room.par)+Number(!room.bonus||run.bonus),ms:run.tick/60*1000,moves:run.moves});
      if(unlocked.length)setAwards(unlocked);
     }else if(run.outcome==='collision'||run.outcome==='timeout'){
      emit('death');burst(run.player.x,run.player.y,'#ff6695',35);status.current.onDeath();
     }
     if(run.tick%5===0||run.outcome!==prior.outcome||run.phase!==prior.phase||run.moves!==prior.moves)setHud(run);
    }
    particles=particles.filter(p=>p.age>0);
    for(const p of particles){p.x+=p.dx*elapsed/STEP;p.y+=p.dy*elapsed/STEP;p.age-=elapsed/390}
   }
   const target={down:0,left:Math.PI/2,up:Math.PI,right:-Math.PI/2}[run.gravity];
   const turn=Math.atan2(Math.sin(target-heading),Math.cos(target-heading));
   if(reduced())heading=target;
   else if(!paused.current&&!status.current.blocked)heading+=turn*Math.min(1,elapsed/52);
   drawAction(ctx!,room,run,tint,particles,visual,heading);
   el!.dataset.tick=String(run.tick);
   raf=requestAnimationFrame(frame);
  }
  raf=requestAnimationFrame(frame);
  return ()=>cancelAnimationFrame(raf);
 },[room,tint,trail,attempt,input]);
 async function share(){
  const link=challengeLink(location.origin,location.pathname,room.id);
  const result='GRAVIX · '+room.name+' · '+format(hud.tick)+' · '+(1+Number(hud.tick<=room.par)+Number(!room.bonus||hud.bonus))+'/3 stars · '+hud.moves+' shifts';
  const text=result+'\n'+link;
  try{
   if(navigator.share){await navigator.share({title:'GRAVIX challenge',text:result,url:link});return}
   await navigator.clipboard.writeText(text);setNotice('Result copied');
  }catch{setShareText(text)}
 }
 const active=hud.outcome==='ready'||hud.outcome==='running',seconds=remaining(room,hud),stage=room.stages?.[hud.phase];
 return <main className={'rift-main '+worldTheme(room.world??'Rift')}>
  <div className="main-heading"><div><div className="eyebrow"><span/> ACTION MODE · {(room.world??(room.intro?'Machine encounter':'The Rift')).toUpperCase()}</div><h1>{room.name}<span>.</span></h1></div><button className="rift-button" onClick={onBack}>{room.world?'Campaign map':'Rift map'}</button></div>
  <section className="action-panel" ref={panel}>
   <div className="action-status">
    <strong>{stage?.name??(roomArmed(room,hud)?'Dock open':'Recover the reactor cores')}</strong>
    {(() => {const Indicator=arrows[hud.gravity];return <span className="gravity-status" aria-label="Current gravity"><Indicator/>{hud.gravity}</span>})()}
    {room.stages&&<span>{hud.phase}/{room.stages.length} phases cleared</span>}
    {!room.stages&&<span>{hud.cores.toString(2).replaceAll('0','').length}/{room.cores?.length??0} cores</span>}
    <span className={seconds<=1.5?'urgent':''}><Clock size={16}/>{Number.isFinite(seconds)?Math.max(seconds,0).toFixed(1)+'s':format(hud.tick)}</span>
   </div>
   <div className="action-board" onPointerDown={e=>{if(e.pointerType==='touch'){e.currentTarget.setPointerCapture(e.pointerId);pointer.current={x:e.clientX,y:e.clientY}}}} onPointerCancel={()=>{pointer.current=null}} onPointerUp={e=>{
    if(!pointer.current)return;
    const x=e.clientX-pointer.current.x,y=e.clientY-pointer.current.y;pointer.current=null;
    if(Math.max(Math.abs(x),Math.abs(y))>17)send(Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'down':'up');
   }}>
    <canvas width={W} height={H} ref={canvas} aria-label="Real-time gravity arena"/>
    {room.intro&&hud.outcome==='ready'&&!stopped&&<div className="boss-intro" aria-hidden="true"><span>Machine encounter</span><strong>{room.intro}</strong></div>}
    {(!active||stopped)&&<div className="action-overlay" role="dialog" aria-modal="true" aria-label={active?'Paused':'Room result'}><div className="modal">
     <h2>{hud.outcome==='complete'?'Chamber cleared':hud.outcome==='timeout'?'Time expired':hud.outcome==='collision'?'Pilot lost':'Paused'}</h2>
     {hud.outcome==='complete'&&room.intro&&<p className="machine-offline">Machine offline</p>}
     {hud.outcome==='complete'&&<><p>{format(hud.tick)} · {hud.moves} shifts · {1+Number(hud.tick<=room.par)+Number(!room.bonus||hud.bonus)}/3 stars</p><button className="primary" onClick={()=>void share()}><Share2 size={17}/> Share result</button>{notice&&<p role="status">{notice}</p>}{shareText&&<textarea aria-label="Shareable challenge result" readOnly value={shareText} onFocus={e=>e.target.select()}/>}</>}
     {hud.outcome==='complete'&&<button onClick={()=>downloadResult({name:room.name,time:format(hud.tick),shifts:hud.moves,stars:1+Number(hud.tick<=room.par)+Number(!room.bonus||hud.bonus),challenge:room.id.startsWith('daily-')?'UTC DAILY '+room.id.slice(6):'CHAMBER '+room.id.toUpperCase()})}>Download result card</button>}
     {awards.length>0&&<p className="rift-award">Unlocked · {awards.join(' · ')}</p>}
     {active&&<button className="primary" onClick={toggle}>Resume</button>}
     {hud.outcome==='complete'&&onNext&&<button onClick={onNext}><Play size={16}/> Next mission</button>}
     <button onClick={restart}><RotateCcw size={16}/> Retry</button>
    </div></div>}
   </div>
   <div className="action-caption"><p>{room.brief}</p><div><button className="rift-button" onClick={toggle} disabled={!active}>{stopped?'Resume':'Pause'}</button><button className="rift-button" onClick={restart}>Restart</button><button className="rift-button" onClick={fullscreen}>Fullscreen</button></div></div>
   <div className="action-inputs">{(['left','up','down','right'] as const).map(d=>{const Icon=arrows[d];return <button className="rift-button" key={d} onClick={()=>send(d)} aria-label={'Shift '+d}><Icon size={22}/></button>})}</div>
  </section>
  <p className="rift-help">Shift in mid-air with WASD, arrows, or swipe. First shift starts the clock. R restarts.</p>
 </main>;
}

export default function Rift({save,onRecord,onSkin,onTrail,onDeath,onLogic,onMission,onCampaign,onBack,entry,blocked}:Props){
 const [id,setId]=useState(entry),[tab,setTab]=useState<'map'|'rewards'|'stats'>('map');
 const [today]=useState(()=>utcDate());
 const room=useMemo(()=>id.startsWith('daily-')&&validDate(id.slice(6))?dailyRoom(id.slice(6)):dismiss(id),[id]);
 const skin=skins.find(s=>s.id===save.skin&&s.unlocked(save))??skins[0];
 const trail=trails.find(t=>t.id===save.trail&&t.unlocked(save))??trails[0];
 const stats=campaignStats(save);
 const secret=achievements[2].earned(save);
 const secondSecret=Boolean(save.records.vault)&&skins[2].unlocked(save);
 if(room&&(!room.secret||(room.id==='vault'?secret:secondSecret))){
  const next=nextMission(room.id);
  const outer=nextOuter(room.id);
  return <Board key={room.id} room={room} tint={skin.color} trail={trail.color} bindings={save.bindings} muted={save.muted} blocked={blocked}
   onFinish={record=>onRecord(room.id,record)} onDeath={onDeath} onBack={room.world?onCampaign:()=>setId('')}
   onNext={outer?()=>onMission(outer):next===undefined?undefined:()=>typeof next==='number'?onLogic(next):setId(next)}/>;
 }
 return <main className="rift-main">
  <div className="main-heading"><div><div className="eyebrow"><span/> CAMPAIGN EXPANSION</div><h1>The Rift<span>.</span></h1></div><button className="rift-button" onClick={onBack}>Main menu</button></div>
  <nav className="rift-nav"><button className="rift-button" aria-pressed={tab==='map'} onClick={()=>setTab('map')}>Mission map</button><button className="rift-button" aria-pressed={tab==='rewards'} onClick={()=>setTab('rewards')}><Trophy size={17}/> Rewards</button><button className="rift-button" aria-pressed={tab==='stats'} onClick={()=>setTab('stats')}>Statistics</button></nav>
  {tab==='map'?<>
   <section className="rift-daily"><div><h2>Daily Challenge</h2><p>{today} UTC {save.records['daily-'+today]&&' · Best '+(save.records['daily-'+today].ms/1000).toFixed(2)+'s'}</p></div><button className="rift-button" onClick={()=>setId('daily-'+today)}><Play size={17}/> Play daily</button></section>
   <div className="rift-list">{riftOrder.map((id,i)=>{
    const logic=typeof id==='number'?riftLogic[id]:null,action=typeof id==='string'?dismiss(id):null,record=save.records[logic?.id??action!.id];
    return <button className="rift-entry" key={id} onClick={()=>typeof id==='number'?onLogic(id):setId(id)}>
     <span>{String(i+1).padStart(2,'0')}</span><strong>{logic?.name??action?.name}</strong><span>{logic?'Logic':action?.stages?'Machine':action?.limit?'Escape':'Action'}</span>
     {record?<span><Star size={15}/>{record.stars} · {(record.ms/1000).toFixed(2)}s · {record.moves} shifts</span>:<Play size={16}/>}
    </button>;
   })}
   {secret&&<button className="rift-entry" onClick={()=>setId('vault')}><Diamond size={17}/><strong>Residual Vault</strong><span>Secret</span><Play size={16}/></button>}
   {secondSecret&&<button className="rift-entry" onClick={()=>setId('dark-relay')}><Diamond size={17}/><strong>Dark Relay</strong><span>Secret</span><Play size={16}/></button>}</div>
  </>:tab==='stats'?<section className="stat-list"><h2>Local player statistics</h2>
   <dl><dt>Campaign clears</dt><dd>{stats.cleared} / 60</dd><dt>Campaign stars</dt><dd>{stats.stars} / 180</dd><dt>Three-star rooms</dt><dd>{stats.perfect}</dd><dt>Daily clears</dt><dd>{stats.dailies}</dd>
   <dt>UTC streak</dt><dd>{dailyStreak(save)} days</dd><dt>Failed attempts</dt><dd>{save.deaths}</dd>
   <dt>Recorded successful attempts</dt><dd>{save.lifetime.clears}</dd><dt>Shifts in successful attempts</dt><dd>{save.lifetime.shifts}</dd><dt>Time in successful attempts</dt><dd>{(save.lifetime.ms/1000).toFixed(1)}s</dd></dl>
   <p>Best records and streaks are stored on this browser. Attempt totals start with this update.</p>
  </section>:<div className="rift-rewards">
   <section><h2>Pilot skins</h2>{skins.map(item=><button className="rift-entry" key={item.id} disabled={!item.unlocked(save)} aria-pressed={skin.id===item.id} onClick={()=>onSkin(item.id)}><span style={{color:item.color}}>◆</span><strong>{item.name}</strong><span>{item.condition}</span></button>)}</section>
   <section><h2>Achievements</h2>{achievements.map(item=><div className="rift-entry" key={item.name}><Trophy size={17}/><strong>{item.name}</strong><span>{item.description}</span><span>{item.earned(save)?'Earned':'Locked'}</span></div>)}</section>
   <section><h2>Gravity trails</h2>{trails.map(item=><button className="rift-entry" key={item.id} disabled={!item.unlocked(save)} aria-pressed={trail.id===item.id} onClick={()=>onTrail(item.id)}><span style={{color:item.color??'#b9b0eb'}}>✦</span><strong>{item.name}</strong><span>{item.condition}</span></button>)}</section>
  </div>}
 </main>;
}
