'use client';

import {useCallback,useEffect,useRef,useState} from 'react';
import {MotionConfig,motion} from 'framer-motion';
import {ArrowDown,ArrowLeft,ArrowRight,ArrowUp,AudioLines,Battery,Check,ChevronRight,CircleHelp,Diamond,Expand,Grid2X2,KeyRound,LockKeyhole,Pause,Play,RotateCcw,Settings2,Star,Timer,Volume2,VolumeX,X} from 'lucide-react';
import {levels as originalLevels} from '../game/levels';
import {campaignAction,campaignLogic as levels,canEnterOuter,missions,nextOuter,outerOrder,worldTheme} from '../game/campaign';
import {achievements,nextMission,skins,trails,validDate} from '../game/expedition';
import Rift from './rift';
import ChallengeLab from './challenge-lab';
import SaveTools from './save-tools';
import {defaults,directionFor,isBinding} from '../game/controls';
import {stars,type Action,type Direction,type Level} from '../game/rules';
import type {Frame,Session} from '../game/chamber';
import {blank,readSave,writeSave,type RecordEntry,type Save} from '../game/save';
import {atmosphere,configureAudio,sound,unlockAudio} from '../game/audio';

const arrows={up:ArrowUp,left:ArrowLeft,down:ArrowDown,right:ArrowRight};
const initial=(level:Level):Frame=>({gravity:null,moves:0,ms:0,collected:0,bonus:0,keys:0,circuits:0,energy:level.budget??-1,anchored:false,busy:false,echoArmed:false,echoAvailable:false,echoActivated:false});
const time=(ms:number)=>(ms/1000).toFixed(2)+'s';
const number=(index:number)=>String(index+1).padStart(2,'0');
type Overlay='pause'|'settings'|'help'|'complete'|'death'|'error'|null;
type Screen='menu'|'campaign'|'chamber'|'rift'|'lab';

export default function Game(){
 const [screen,setScreen]=useState<Screen>('menu'),[index,setIndex]=useState(0),[attempt,setAttempt]=useState(0);
 const [riftEntry,setRiftEntry]=useState('');
 const [sharedLevel,setSharedLevel]=useState('');
 const [immersive,setImmersive]=useState(false);
 const [menuAudio,setMenuAudio]=useState(false),[unlocks,setUnlocks]=useState<string[]>([]);
 const [bindingMessage,setBindingMessage]=useState('');
 const [frame,setFrame]=useState(()=>initial(levels[0])),[hint,setHint]=useState(0),[death,setDeath]=useState('hazard');
 const [overlay,setOverlay]=useState<Overlay>(null),[ready,setReady]=useState(false),[save,setSave]=useState<Save>(blank);
 const session=useRef<Session|null>(null),host=useRef<HTMLDivElement>(null),gameView=useRef<HTMLElement>(null);
 const previousSave=useRef(save),activeOverlay=useRef<Overlay>(null);
 const pointer=useRef<{x:number;y:number}|null>(null);
 const level=levels[index],Gravity=frame.gravity?arrows[frame.gravity]:Diamond,earned=stars(frame,level);
 const completed=levels.filter(room=>save.records[room.id]).length;
 const starCount=levels.reduce((total,room)=>total+(save.records[room.id]?.stars??0),0);
 const firstIncomplete=levels.findIndex(room=>room.sector!=='Frozen Dimension'&&room.sector!=='The Void'&&room.sector!=='Gravity Core'&&!save.records[room.id]);
 const continueAction=firstIncomplete<0?campaignAction.find(room=>!room.secret&&!room.world&&!save.records[room.id])?.id:undefined;
 const continueOuter=firstIncomplete<0&&!continueAction?outerOrder.find(id=>!save.records[id]):undefined;
 const canContinue=firstIncomplete>0||Boolean(continueAction||continueOuter);
 const unlocked=(entry:number)=>canEnterOuter(levels[entry].id,save)&&(entry===0||entry>=originalLevels.length||Boolean(save.records[levels[entry-1].id]));
 const selectedTint=skins.find(s=>s.id===save.skin&&s.unlocked(save))?.color;
 const trail=trails.find(effect=>effect.id===save.trail&&effect.unlocked(save))?.color;
 const nextRift=level.sector==='Rift'?nextMission(index-originalLevels.length):undefined;
 const followingOuter=nextOuter(level.id);
 const originalFinale=index===originalLevels.length-1;
 const openDock=frame.collected===level.cores.length&&frame.keys===(level.keyDoors?.length??0)&&frame.circuits===(level.circuits?.length??0)&&(!level.echo||frame.echoActivated);
 const commit=useCallback((next:Save)=>{previousSave.current=next;setSave(next);writeSave(next)},[]);
 const record=useCallback((id:string,next:RecordEntry)=>{
  const current=previousSave.current,old=current.records[id];
  const updated={...current,lifetime:{clears:current.lifetime.clears+1,shifts:current.lifetime.shifts+next.moves,ms:current.lifetime.ms+next.ms},
   records:{...current.records,[id]:{stars:Math.max(next.stars,old?.stars??0),ms:Math.min(next.ms,old?.ms??Infinity),moves:Math.min(next.moves,old?.moves??Infinity)}}};
  commit(updated);
  return [...achievements.filter(a=>!a.earned(current)&&a.earned(updated)).map(a=>a.name),
   ...skins.filter(s=>!s.unlocked(current)&&s.unlocked(updated)).map(s=>s.name+' skin')];
 },[commit]);
 const show=useCallback((next:Overlay)=>{
  activeOverlay.current=next;setOverlay(next);session.current?.pause(next!==null);
 },[]);
 const start=useCallback((next:number)=>{
  show(null);setScreen('chamber');setIndex(next);setAttempt(n=>n+1);setReady(false);setHint(0);setUnlocks([]);setFrame(initial(levels[next]));
 },[show]);
 function navigate(next:Screen){show(null);setScreen(next)}
 function enterMission(id:string){
  const target=levels.findIndex(room=>room.id===id);
  if(target>=0)start(target);
  else{setRiftEntry(id);navigate('rift')}
 }
 function resumeCampaign(){
  if(firstIncomplete>=0)start(firstIncomplete);
  else if(continueAction||continueOuter)enterMission(continueAction??continueOuter!);
 }
 function fullscreen(){
  if(document.fullscreenElement){void document.exitFullscreen().catch(()=>{});return}
  void (gameView.current??document.documentElement).requestFullscreen?.().catch(()=>{});
 }

 useEffect(()=>{
  const sync=()=>setImmersive(Boolean(document.fullscreenElement));
  document.addEventListener('fullscreenchange',sync);
  return ()=>document.removeEventListener('fullscreenchange',sync);
 },[]);
 useEffect(()=>{
  const refresh=()=>{const loaded=readSave();previousSave.current=loaded;setSave(loaded)};
  const timer=window.setTimeout(()=>{
   refresh();
   const params=new URLSearchParams(location.search),daily=params.get('daily'),rift=params.get('rift'),custom=params.get('level');
   if(custom){setSharedLevel(custom);setScreen('lab')}
   else if(daily&&validDate(daily)){setRiftEntry('daily-'+daily);setScreen('rift')}
   else if(rift&&/^[a-z-]{2,24}$/.test(rift)){setRiftEntry(rift);setScreen('rift')}
  },0);
  window.addEventListener('storage',refresh);
  return ()=>{window.clearTimeout(timer);window.removeEventListener('storage',refresh)};
 },[]);
 useEffect(()=>{
  configureAudio(save.mix);
 },[save.mix]);
 useEffect(()=>{
  document.documentElement.dataset.gravixMotion=save.reduceMotion?'reduce':'system';
  document.documentElement.dataset.gravixContrast=save.contrast?'high':'standard';
 },[save.reduceMotion,save.contrast]);
 useEffect(()=>{
  if(screen!=='menu'||menuAudio||save.muted)return;
  const enable=()=>{unlockAudio();setMenuAudio(true)};
  window.addEventListener('pointerdown',enable,{once:true});window.addEventListener('keydown',enable,{once:true});
  return ()=>{window.removeEventListener('pointerdown',enable);window.removeEventListener('keydown',enable)};
 },[screen,menuAudio,save.muted]);
 useEffect(()=>{
  if(save.muted||overlay)return;
  if(screen==='chamber')return atmosphere(level.sector);
  if(screen==='menu'&&menuAudio)return atmosphere('menu');
 },[screen,level.sector,save.muted,menuAudio,overlay]);
 useEffect(()=>{
  if(screen!=='chamber')return;
  const node=host.current;
  if(!node)return;
  let cancelled=false;
  void import('../game/chamber').then(({mount})=>{
   if(cancelled)return;
   session.current=mount(node,level,{
    frame:next=>{if(!cancelled){setReady(true);setFrame(next);if(activeOverlay.current)session.current?.pause(true)}},
    finish:next=>{
     if(cancelled)return;
     const rank=stars(next,level);
     setUnlocks(record(level.id,{stars:rank,ms:next.ms,moves:next.moves}));
     setFrame(next);show('complete');
    },
    death:reason=>{
     if(cancelled)return;
     const current=previousSave.current;
     commit({...current,deaths:current.deaths+1});setDeath(reason);show('death');
    },
    sound:kind=>{if(!previousSave.current.muted)sound(kind)}
   },selectedTint,trail);
  }).catch(()=>{if(!cancelled)show('error')});
  return ()=>{cancelled=true;session.current?.destroy();session.current=null};
 },[screen,level,attempt,show,selectedTint,trail,commit,record]);
 const change=(direction:Action)=>{if(!activeOverlay.current)session.current?.change(direction)};
 useEffect(()=>{
  const onKey=(event:KeyboardEvent)=>{
   if(event.altKey||event.ctrlKey||event.metaKey||event.repeat)return;
   const key=event.key.length===1?event.key.toLowerCase():event.key;
   const target=event.target instanceof Element?event.target:null;
   if(target?.matches('input,textarea,select'))return;
   const action=directionFor(key,previousSave.current.bindings)??(key===' '?'anchor':key==='e'?'echo':undefined);
   if(screen==='chamber'&&action&&!activeOverlay.current&&(key!==' '||!target?.closest('button'))){
    event.preventDefault();session.current?.change(action);return;
   }
   if(key==='Escape'){
    const state=activeOverlay.current;
    if(state==='pause'||state==='settings'||state==='help'||(!state&&screen==='chamber')){event.preventDefault();show(state?null:'pause')}
   }
   if(key==='r'&&screen==='chamber'&&(!activeOverlay.current||activeOverlay.current==='death')){event.preventDefault();start(index)}
   if(key==='m')commit({...previousSave.current,muted:!previousSave.current.muted});
   if(key==='f'&&(screen==='chamber'||screen==='menu')&&!activeOverlay.current)fullscreen();
  };
  const onVisibility=()=>{if(document.hidden&&!activeOverlay.current&&screen==='chamber')show('pause')};
  window.addEventListener('keydown',onKey);document.addEventListener('visibilitychange',onVisibility);
  return ()=>{window.removeEventListener('keydown',onKey);document.removeEventListener('visibilitychange',onVisibility)};
 },[screen,index,show,start,commit]);
 const modal=overlay&&<div className={'veil modal-layer'+(screen==='chamber'?'':' global')} role="dialog" aria-modal="true" aria-label={overlay}>
  <motion.div className="modal" initial={{opacity:0,y:8}} animate={{opacity:1,y:0}}>
   {(overlay==='pause'||overlay==='settings'||overlay==='help')&&<button className="close" aria-label="Close" onClick={()=>show(null)} autoFocus><X size={19}/></button>}
   {overlay==='pause'&&<><Pause size={24}/><h2>Game paused</h2><button className="primary" onClick={()=>show(null)}><Play size={16}/> Resume</button><button onClick={()=>start(index)}><RotateCcw size={16}/> Restart chamber</button><button onClick={()=>navigate('menu')}>Main menu</button></>}
   {overlay==='settings'&&<><Settings2 size={24}/><h2>Settings</h2><button onClick={()=>commit({...save,muted:!save.muted})}>{save.muted?<VolumeX size={18}/>:<Volume2 size={18}/>} Sound {save.muted?'off':'on'}</button>
    {(['master','music','effects'] as const).map(key=><label className="volume-control" key={key}>{key==='effects'?'Sound effects':key==='master'?'Master':'Music'} volume <input type="range" min={0} max={100} value={Math.round(save.mix[key]*100)} onChange={e=>commit({...save,mix:{...save.mix,[key]:Number(e.target.value)/100}})}/></label>)}
    <label><input type="checkbox" checked={save.touch} onChange={e=>commit({...save,touch:e.target.checked})}/> Always show direction buttons</label>{screen==='chamber'&&<button onClick={fullscreen}><Expand size={16}/> Toggle fullscreen</button>}
    <label><input type="checkbox" checked={save.reduceMotion} onChange={e=>commit({...save,reduceMotion:e.target.checked})}/> Reduce motion</label>
    <label><input type="checkbox" checked={save.contrast} onChange={e=>commit({...save,contrast:e.target.checked})}/> High-contrast controls</label>
    <details className="control-remap"><summary>Remap direction keys</summary>
     <p>Arrow keys stay active. Use distinct letters other than E, F, M, and R.</p>
     {(['up','left','down','right'] as const).map(dir=><label key={dir}>Gravity {dir}<input aria-label={dir+' letter'} readOnly value={save.bindings[dir].toUpperCase()} onKeyDown={e=>{
      if(e.key.length!==1)return;e.preventDefault();
      const key=e.key.toLowerCase();
      if(!isBinding(key)||Object.entries(save.bindings).some(([d,k])=>d!==dir&&k===key)){setBindingMessage('Choose an unused movement letter.');return}
      commit({...save,bindings:{...save.bindings,[dir]:key}});setBindingMessage('Direction key updated.');
     }}/></label>)}
     <button onClick={()=>{commit({...save,bindings:defaults});setBindingMessage('Default keys restored.')}}>Restore WASD</button>
     {bindingMessage&&<p role="status">{bindingMessage}</p>}
    </details>
    <SaveTools save={save} onChange={commit}/>{Object.keys(save.legacy).length>0&&<p>Previous edition: {Object.keys(save.legacy).length} chamber records archived.</p>}</>}
   {overlay==='help'&&<><CircleHelp size={24}/><h2>How to play</h2><p>Use WASD, arrow keys, a swipe or the direction buttons. In Logic Mode a tilt runs until the chamber settles. In Action Mode you can redirect gravity while moving.</p><p>Collect ringed cores and resolve chamber locks. Amber diamonds count toward a bonus star. In supported logic rooms, Space anchors the marked crate and E arms Echo.</p><p>R restarts. Escape pauses. M toggles sound. F enters fullscreen from the menu or a logic room.</p><details><summary>Credits</summary><p>GRAVIX is a game by Gourab Krishna Saha. Its visuals and soundtrack are procedural originals. Interface icons are from Lucide.</p></details><button className="primary" onClick={()=>show(null)}>Back</button></>}
   {overlay==='complete'&&<><div className="medals" aria-label={earned+' stars'}>{[1,2,3].map(n=><Star key={n} fill={n<=earned?'currentColor':'none'} opacity={n<=earned?1:.28}/>)}</div><h2>{originalFinale?'Campaign cleared':'Chamber cleared'}</h2>{unlocks.length>0&&<p className="rift-award">Unlocked · {unlocks.join(' · ')}</p>}<p>{time(frame.ms)} · {frame.moves} {frame.moves===1?'tilt':'tilts'} · {frame.bonus}/{level.bonuses?.length??0} bonuses</p>{followingOuter?<button className="primary" onClick={()=>enterMission(followingOuter)} autoFocus>Next mission <ChevronRight size={18}/></button>:typeof nextRift==='string'||originalFinale?<button className="primary" onClick={()=>{setRiftEntry(typeof nextRift==='string'?nextRift:'');navigate('rift')}} autoFocus>{originalFinale?'Enter the Rift':'Next mission'} <ChevronRight size={18}/></button>:<button className="primary" onClick={()=>index+1<levels.length?start(index+1):navigate('campaign')} autoFocus>{index+1<levels.length?'Next chamber':'Campaign'} <ChevronRight size={18}/></button>}<button onClick={()=>start(index)}><RotateCcw size={16}/> Replay chamber</button></>}
   {(overlay==='death'||overlay==='error')&&<><h2>{overlay==='error'?'Chamber unavailable':death==='spent'?'Gravity depleted':'Robot offline'}</h2><p>{overlay==='error'?'The game engine could not start.':death==='spent'?'The last charge was spent before docking.':'The robot hit a live hazard.'}</p><button className="primary" onClick={()=>start(index)} autoFocus><RotateCcw size={16}/> Retry chamber</button><button onClick={()=>navigate('campaign')}>Campaign</button></>}
  </motion.div></div>;

 return <MotionConfig reducedMotion={save.reduceMotion?'always':'user'}><div className={'shell screen-'+screen+(screen==='chamber'?' '+worldTheme(level.sector):'')}>
  {screen==='menu'&&<div className="reactor-art" aria-hidden="true"><div className="reactor-grid"/><div className="reactor-system">
   <div className="gravity-lens"/><div className="orbital orbit-a"/><div className="orbital orbit-b"/><div className="orbital orbit-c"/><div className="reactor-center"/>
   <div className="orbital particle-track track-inner"><i/><i/><i/></div><div className="orbital particle-track track-outer"><i/><i/><i/></div>
  </div></div>}
  <header className="topbar"><div className="header-inner">
   <button type="button" className="brand" aria-label="GRAVIX main menu" onClick={()=>navigate('menu')}>
    <span className="emblem"><svg width="25" height="25" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 22 8v8l-10 6-10-6V8z" fill="none" stroke="currentColor" strokeWidth="1.3"/><path d="m7 8 5 3 5-3v4l-5 3-5-3zm2 8 3 1.8 3-1.8v1.8l-3 1.8-3-1.8z" fill="currentColor"/></svg></span>
    <span><span className="wordmark">GRAV<span>IX</span></span><span className="subtitle">GRAVITY PROTOCOL</span></span>
   </button>
   <div className="header-actions">
    {screen==='chamber'&&<button aria-label="Campaign" onClick={()=>navigate('campaign')}><Grid2X2 size={17}/> <span>Campaign</span></button>}
    {screen==='chamber'&&level.sector==='Rift'&&<button aria-label="Rift map" onClick={()=>{setRiftEntry('');navigate('rift')}}><Diamond size={17}/> <span>Rift map</span></button>}
    <button onClick={()=>show('help')} aria-label="How to play"><CircleHelp size={17}/> <span>How to play</span></button>
    <button aria-label="Settings" title="Settings" onClick={()=>show('settings')}><Settings2 size={18}/></button>
    {screen==='menu'&&<button aria-label={immersive?'Exit fullscreen':'Enter fullscreen'} aria-pressed={immersive} onClick={fullscreen}><Expand size={18}/></button>}
   </div>
  </div></header>
  {screen==='menu'&&<main className="title-main">
   <motion.section className="title-copy" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}}>
    <div className="eyebrow"><span/> GRAVITY PROTOCOL</div><h1>GRAV<span>IX</span></h1>
    <p>Charge the cores. Rewrite the room. Get both pilots home.</p>
    <div className="title-actions">{canContinue&&<button className="launch" onClick={resumeCampaign}><Play size={19}/> Continue {firstIncomplete>=0&&<span>{number(firstIncomplete)}</span>}</button>}
    <button className={canContinue?'':'launch'} onClick={()=>start(0)}><Play size={19}/> Play</button>
    <button onClick={()=>navigate('campaign')}><Grid2X2 size={19}/> Campaign</button>
    <button onClick={()=>{setRiftEntry('');navigate('rift')}}><Diamond size={19}/> The Rift</button>
    <button onClick={()=>{setSharedLevel('');navigate('lab')}}><Settings2 size={19}/> Challenge Lab</button></div>
   </motion.section>
   <div className="title-progress"><Star size={16}/> {starCount} / {levels.length*3} stars <span>·</span> {completed} / {levels.length} logic chambers cleared</div>
  </main>}
  {screen==='campaign'&&<main className="campaign-main">
   <div className="main-heading"><div><div className="eyebrow"><span/> STORY MODE</div><h1>Campaign<span>.</span></h1></div><div className="progress"><Star size={17}/>{starCount} / {levels.length*3}</div></div>
   {(['Laboratory','Foundry','Rift'] as const).map(sector=><section className={'campaign-sector '+sector.toLowerCase()} key={sector}><h2>{sector}</h2><div className="campaign-list">
    {levels.map((room,i)=>room.sector===sector&&<button key={room.id} disabled={!unlocked(i)} onClick={()=>start(i)}>
     <span className="room-no">{number(i)}</span><strong>{room.name}</strong><span>{room.mechanic}</span><span className="room-record">{save.records[room.id]?<><Star size={15}/>{save.records[room.id].stars} · {time(save.records[room.id].ms)}</>:unlocked(i)?<Play size={16}/>:<LockKeyhole size={16}/>}</span>
    </button>)}
   </div></section>)}
   {missions.map(zone=><section className={'campaign-sector '+zone.slug} key={zone.slug}><h2>{zone.world}</h2><div className="campaign-list">
    {zone.rooms.map(id=>{
     const logic=levels.find(room=>room.id===id),action=campaignAction.find(room=>room.id===id),i=outerOrder.indexOf(id),best=save.records[id];
     return <button key={id} disabled={!canEnterOuter(id,save)} onClick={()=>enterMission(id)}>
      <span className="room-no">{number(30+i)}</span><strong>{logic?.name??action?.name}</strong><span>{logic?'Logic · '+logic.mechanic:action?.intro?'Boss encounter':'Action · '+action?.brief}</span>
      <span className="room-record">{best?<><Star size={15}/>{best.stars} · {time(best.ms)}</>:canEnterOuter(id,save)?<Play size={16}/>:<LockKeyhole size={16}/>}</span>
     </button>;
    })}
   </div></section>)}
  </main>}
  {screen==='rift'&&<Rift key={riftEntry} entry={riftEntry} blocked={Boolean(overlay)} save={save} onRecord={record}
   onSkin={skin=>commit({...previousSave.current,skin})}
   onTrail={trail=>commit({...previousSave.current,trail})}
   onDeath={()=>commit({...previousSave.current,deaths:previousSave.current.deaths+1})}
   onLogic={i=>start(originalLevels.length+i)} onMission={enterMission} onCampaign={()=>navigate('campaign')} onBack={()=>navigate('menu')}/>}
  {screen==='lab'&&<ChallengeLab muted={save.muted} bindings={save.bindings} blocked={Boolean(overlay)} shared={sharedLevel} onBack={()=>navigate('menu')}/>}
  {screen==='chamber'&&<main>
   <div className="main-heading">
    <div><div className="eyebrow"><span/> LOGIC MODE <ChevronRight size={12}/> {level.sector.toUpperCase()}</div><h1>{level.name}<span>.</span></h1></div>
    <div className="progress"><Star size={17}/><strong>{starCount}</strong><span>/ {levels.length*3} stars</span></div>
   </div>
   <div className="layout">
    <section className="game-panel" ref={gameView} aria-label="Gravity chamber">
     <div className="game-top"><div className="room-title"><span>{number(index)}</span><strong>{level.mechanic}</strong></div><div className="tools">
      <button aria-label="Restart level" title="Restart (R)" onClick={()=>start(index)}><RotateCcw size={16}/></button>
      <button aria-label="Pause game" title="Pause (Esc)" onClick={()=>show('pause')}><Pause size={17}/></button>
      <button aria-label="Toggle fullscreen" title="Fullscreen (F)" onClick={fullscreen}><Expand size={16}/></button>
     </div></div>
     <div className="arena" onPointerDown={event=>{if(event.pointerType==='touch'&&!overlay){event.currentTarget.setPointerCapture(event.pointerId);pointer.current={x:event.clientX,y:event.clientY}}}}
      onPointerCancel={()=>{pointer.current=null}} onPointerUp={event=>{
       const origin=pointer.current;pointer.current=null;
       if(!origin)return;
       const x=event.clientX-origin.x,y=event.clientY-origin.y;
       if(Math.max(Math.abs(x),Math.abs(y))>=20)change(Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'down':'up');
      }}>
      <div ref={host} className="canvas-host"/>
      {!ready&&!overlay&&<div className="veil"><p role="status">Initializing chamber…</p></div>}
     </div>
     <div className="readouts" data-settled={ready&&!frame.busy}>
      <div><Gravity size={18}/><span>GRAVITY<strong>{frame.gravity??'ready'}</strong></span></div>
      <div><Timer size={18}/><span>TIME<strong>{time(frame.ms)}</strong></span></div>
      <div><RotateCcw size={17}/><span>TILTS<strong>{frame.moves}<small> / {level.par} par</small></strong></span></div>
      <div><Diamond size={17}/><span>CORES<strong>{frame.collected}<small> / {level.cores.length}</small></strong></span></div>
     </div>
     <div className="objective-bar">
      <span className={openDock?'dock-ready':''}><LockKeyhole size={15}/>{openDock?'Dock ready':'Dock locked'}</span>
      {level.keyDoors&&<span><KeyRound size={15}/>{frame.keys}/{level.keyDoors.length} keys</span>}
      {level.circuits&&<span><Grid2X2 size={15}/>{frame.circuits}/{level.circuits.length} circuits</span>}
      {level.budget!==undefined&&<span className={frame.energy<=2?'low':''}><Battery size={17}/>{frame.energy} charge</span>}
      {level.anchor!==undefined&&<button className="anchor-button" onClick={()=>change('anchor')} aria-pressed={frame.anchored}>{frame.anchored?'Release crate':'Anchor crate'} <kbd>SPACE</kbd></button>}
      {level.echo&&<button className="anchor-button" onClick={()=>change('echo')} disabled={!frame.echoAvailable} aria-pressed={frame.echoArmed}>{frame.echoArmed?'Cancel echo':'Arm echo'} <kbd>E</kbd></button>}
     </div>
     <div className={'touch-keys'+(save.touch?' always':'')} aria-label="Directional controls">{(['left','up','down','right'] as const).map(dir=>{const Icon=arrows[dir];return <button key={dir} aria-label={'Gravity '+dir} onClick={()=>change(dir)}><Icon size={22}/></button>})}</div>
     {modal}
    </section>
    <aside className="mission-panel">
     <div className="mission-head"><Grid2X2 size={17}/><h2>Chambers</h2><span>{completed}/{levels.length}</span></div>
     <div className="mission-grid">{levels.map((room,i)=><button key={room.id} disabled={!unlocked(i)} aria-label={number(i)+' '+room.name+(unlocked(i)?'':' locked')} aria-current={i===index?'step':undefined} onClick={()=>start(i)}>
      <span>{number(i)}</span>{save.records[room.id]?<Check size={13}/>:unlocked(i)?<span className="available"/>:<LockKeyhole size={12}/>}
     </button>)}</div>
     <div className="division"/>
     <button className="hint-trigger" onClick={()=>setHint(h=>h===2?0:h+1)}><CircleHelp size={17}/>{hint===0?'Reveal hint':hint===1?'Show stronger hint':'Hide hints'}</button>
     {hint>0&&<div className="hint-stack" aria-live="polite">{level.hints.slice(0,hint).map(line=><p key={line}>{line}</p>)}</div>}
     <div className="keyboard"><kbd>W</kbd><div><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></div></div>
     <p className="control-note">WASD, arrow keys, or swipe</p>
    </aside>
   </div>
   <footer><span><span className="online"/> Progress saved on this device</span><button onClick={()=>commit({...save,muted:!save.muted})} aria-pressed={save.muted}>{save.muted?<VolumeX size={16}/>:<AudioLines size={16}/>} Audio {save.muted?'off':'on'}</button></footer>
  </main>}
  {screen!=='chamber'&&modal}
 </div></MotionConfig>;
}



