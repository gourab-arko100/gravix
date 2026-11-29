'use client';

import {useCallback,useEffect,useRef,useState} from 'react';
import {ArrowDown,ArrowLeft,ArrowRight,ArrowUp,Check,LockKeyhole,Play,RotateCcw} from 'lucide-react';
import {blankDraft,draftLevel,editorKey,importDraft,packDraft,tiles,unpackDraft,type Draft,type Tile} from '../game/custom-level';
import {challengeLevel,challengeWitness,type ChallengeKind} from '../game/challenge-gen';
import {solve} from '../game/solver';
import {columns,rows,type Action,type Direction,type Level} from '../game/rules';
import type {Frame,Session} from '../game/chamber';
import {sound} from '../game/audio';
import {directionFor,type Bindings} from '../game/controls';

type Mode=ChallengeKind|'editor'|'menu';
const icons={up:ArrowUp,down:ArrowDown,left:ArrowLeft,right:ArrowRight};
const names:Record<ChallengeKind,string>={endless:'Endless',limited:'Limited Moves',hardcore:'Hardcore'};
const symbols:Record<Tile,string>={spawn:'S',exit:'X',wall:'■',hazard:'▲',core:'◆',bonus:'◇',cube:'□',anchor:'▣',plate:'P',door:'D',portal:'◎',reverse:'↺',rail:'⇥'};
const bestKey='gravix-lab-records-v1';
function bests():Partial<Record<ChallengeKind,number>>{
 try{
  const value=JSON.parse(localStorage.getItem(bestKey)??'{}');
  return Object.fromEntries(Object.keys(names).filter(k=>Number.isSafeInteger(value?.[k])&&value[k]>=0).map(k=>[k,value[k]]));
 }catch{return {}}
}

function Playtest({level,muted,blocked,bindings,onFinish,onFail,onRetry,onExit}:{level:Level;muted:boolean;blocked:boolean;bindings:Bindings;onFinish:()=>void;onFail:()=>void;onRetry:()=>void;onExit:()=>void}){
 const host=useRef<HTMLDivElement>(null),session=useRef<Session|null>(null);
 const pointer=useRef<{x:number;y:number}|null>(null);
 const latest=useRef({onFinish,onFail,muted,onRetry,blocked,bindings});
 const [frame,setFrame]=useState<Frame|null>(null),[panel,setPanel]=useState<'pause'|'error'|null>(null);
 const panelRef=useRef(false);
 useEffect(()=>{latest.current={onFinish,onFail,muted,onRetry,blocked,bindings};session.current?.pause(blocked||panelRef.current)},[onFinish,onFail,muted,onRetry,blocked,bindings]);
 useEffect(()=>{
  const node=host.current;if(!node)return;
  let cancelled=false;
  void import('../game/chamber').then(({mount})=>{
   if(cancelled)return;
   session.current=mount(node,level,{
    frame:next=>{if(!cancelled){setFrame(next);if(latest.current.blocked||panelRef.current)session.current?.pause(true)}},
    finish:next=>{if(!cancelled){setFrame(next);latest.current.onFinish()}},
    death:()=>{if(!cancelled)latest.current.onFail()},
    sound:kind=>{if(!latest.current.muted)sound(kind)}
   });
  }).catch(()=>{if(!cancelled)setPanel('error')});
  return ()=>{cancelled=true;session.current?.destroy();session.current=null};
 },[level]);
 const pause=useCallback((value:boolean)=>{
  panelRef.current=value;setPanel(value?'pause':null);session.current?.pause(value||latest.current.blocked);
 },[]);
 const act=useCallback((action:Action)=>{if(!panelRef.current&&!latest.current.blocked)session.current?.change(action)},[]);
 useEffect(()=>{
  const key=(event:KeyboardEvent)=>{
   if(event.repeat||event.altKey||event.ctrlKey||event.metaKey||latest.current.blocked)return;
   const target=event.target instanceof Element?event.target:null;
   if(target?.matches('input,select,textarea'))return;
   const k=event.key.length===1?event.key.toLowerCase():event.key;
   if(k==='r'){latest.current.onRetry();return}
   if(k==='Escape'){pause(!panelRef.current);return}
   const action=directionFor(k,latest.current.bindings)??(k===' '?'anchor':k==='e'?'echo':undefined);
   if(action&&(k!==' '||!target?.closest('button'))){event.preventDefault();act(action)}
  };
  const hidden=()=>{if(document.hidden)pause(true)};
  window.addEventListener('keydown',key);document.addEventListener('visibilitychange',hidden);
  return ()=>{window.removeEventListener('keydown',key);document.removeEventListener('visibilitychange',hidden)};
 },[act,pause]);
 return <section className="action-panel" aria-label="Logic challenge">
  <div className="action-status"><strong>{level.name}</strong><span>{frame?.gravity??'Ready'} · {frame?.moves??0} tilts</span><span>{frame?.collected??0}/{level.cores.length} cores</span>{level.budget!==undefined&&<span>{frame?.energy??level.budget} charge</span>}</div>
  <div className="arena" onPointerDown={event=>{if(event.pointerType==='touch'){event.currentTarget.setPointerCapture(event.pointerId);pointer.current={x:event.clientX,y:event.clientY}}}} onPointerCancel={()=>{pointer.current=null}} onPointerUp={event=>{
   if(!pointer.current)return;const x=event.clientX-pointer.current.x,y=event.clientY-pointer.current.y;pointer.current=null;
   if(Math.max(Math.abs(x),Math.abs(y))>17)act(Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'down':'up');
  }}>
   <div className="canvas-host" ref={host}/>
   {panel&&<div className="action-overlay"><div className="modal"><h2>{panel==='error'?'Chamber unavailable':'Paused'}</h2>{panel==='pause'&&<button onClick={()=>pause(false)}>Resume</button>}<button onClick={onExit}>Back</button></div></div>}
  </div>
  <div className="action-inputs">{(['left','up','down','right'] as const).map(d=>{const Icon=icons[d];return <button key={d} className="rift-button" aria-label={'Tilt '+d} onClick={()=>act(d)}><Icon size={20}/></button>})}</div>
  <div className="action-caption"><span>{level.mechanic}</span><div>
   {level.anchor!==undefined&&<button className="rift-button" aria-pressed={frame?.anchored??false} onClick={()=>act('anchor')}>Anchor crate</button>}
   {level.echo&&<button className="rift-button" aria-pressed={frame?.echoArmed??false} disabled={!frame?.echoAvailable} onClick={()=>act('echo')}>Arm Echo</button>}
   <button className="rift-button" onClick={()=>pause(true)}>Pause</button><button className="rift-button" onClick={onRetry}>Restart</button>
  </div></div>
 </section>;
}

function Editor({initial,onPlay}:{initial:Draft;onPlay:(level:Level)=>void}){
 const [draft,setDraft]=useState(initial),[back,setBack]=useState<Draft[]>([]),[forward,setForward]=useState<Draft[]>([]);
 const [tool,setTool]=useState<Tile|'erase'>('wall'),[input,setInput]=useState(''),[message,setMessage]=useState('');
 const [library,setLibrary]=useState<Draft[]>([]);
 useEffect(()=>{
  const handle=setTimeout(()=>{try{
   const raw:unknown=JSON.parse(localStorage.getItem(editorKey)??'[]');
   if(Array.isArray(raw))setLibrary(raw.slice(0,12).flatMap(value=>{try{return [importDraft(JSON.stringify(value))]}catch{return []}}));
  }catch{}},0);
  return ()=>clearTimeout(handle);
 },[]);
 function change(next:Draft){setBack(history=>[...history.slice(-49),draft]);setForward([]);setDraft(next);setMessage('')}
 function undo(){if(!back.length)return;setForward(next=>[draft,...next]);setDraft(back[back.length-1]);setBack(back.slice(0,-1));setMessage('')}
 function redo(){if(!forward.length)return;setBack(next=>[...next,draft]);setDraft(forward[0]);setForward(forward.slice(1));setMessage('')}
 function place(index:number){
  const cells={...draft.tiles};if(tool==='erase')delete cells[index];
  else{
   if(tool==='spawn'||tool==='exit')for(const key of Object.keys(cells))if(cells[key]===tool)delete cells[key];
   cells[index]=tool;
  }
  change({...draft,tiles:cells});
 }
 function fail(error:unknown){setMessage(error instanceof Error?error.message:'The operation could not be completed.')}
 function level(){return draftLevel(importDraft(JSON.stringify(draft)))}
 function validate(){
  try{const room=level(),result=solve(room,{maxStates:25000});setMessage(result?'Verified clear in '+result.moves+' tilts.':'No solution found within the 25,000-state search limit.')}
  catch(error){fail(error)}
 }
 function saveLocal(){
  try{
   level();
   const next=[...library.filter(item=>item.name!==draft.name),importDraft(JSON.stringify(draft))].slice(-12);
   localStorage.setItem(editorKey,JSON.stringify(next));setLibrary(next);setMessage('Saved on this browser.');
  }catch(error){fail(error)}
 }
 async function share(){
  try{
   level();
   const code=await packDraft(draft),link=new URL(location.pathname,location.origin);
   link.searchParams.set('level',code);setInput(code);
   try{await navigator.clipboard.writeText(link.toString());setMessage('Level link copied. The code is also shown below.')}
   catch{setMessage('Copy the level code below to share it.')}
  }catch(error){fail(error)}
 }
 return <>
  <div className="lab-options"><label>Level name <input value={draft.name} maxLength={48} onChange={e=>change({...draft,name:e.target.value})}/></label>
   <label>Gravity budget <input type="number" min={1} max={40} value={draft.budget??''} placeholder="Unlimited" onChange={e=>change({...draft,budget:e.target.value?Number(e.target.value):null})}/></label>
   <label>One-way direction <select value={draft.rail} onChange={e=>change({...draft,rail:e.target.value as Direction})}>{Object.keys(icons).map(d=><option key={d}>{d}</option>)}</select></label>
  </div>
  <div className="lab-tools" aria-label="Editor tools">{[...tiles,'erase' as const].map(t=><button key={t} className="rift-button" aria-pressed={tool===t} onClick={()=>setTool(t)}>{t==='erase'?'Erase':symbols[t]+' '+t}</button>)}</div>
  <div className="editor-grid" aria-label="Level grid">{Array.from({length:columns*rows},(_,i)=>{
   const tile=draft.tiles[i],label='Row '+(Math.floor(i/columns)+1)+' column '+(i%columns+1);
   return <button key={i} data-tile={tile??''} aria-label={label+(tile?' '+tile:' empty')} onClick={()=>place(i)}>{tile?symbols[tile]:''}</button>;
  })}</div>
  <div className="lab-tools">
   <button className="rift-button" onClick={undo} disabled={!back.length}>Undo</button><button className="rift-button" onClick={redo} disabled={!forward.length}>Redo</button>
   <button className="rift-button" onClick={()=>change({...draft,tiles:{}})}>Clear grid</button><button className="rift-button" onClick={()=>change(blankDraft)}>Reset template</button>
   <button className="rift-button" onClick={validate}><Check size={16}/> Validate</button>
   <button className="rift-button" onClick={()=>{try{const room=level();onPlay({...room,par:solve(room,{maxStates:25000})?.moves??0})}catch(error){fail(error)}}}><Play size={16}/> Playtest</button>
   <button className="rift-button" onClick={saveLocal}>Save locally</button>
  </div>
  {library.length>0&&<div className="lab-tools" aria-label="Saved levels">{library.map(item=><button className="rift-button" onClick={()=>change(item)} key={item.name}>{item.name}</button>)}</div>}
  <div className="lab-tools">
   <button className="rift-button" onClick={()=>{try{level();setInput(JSON.stringify(draft,null,2));setMessage('JSON ready to copy.')}catch(error){fail(error)}}}>Export JSON</button>
   <button className="rift-button" onClick={()=>void share()}>Share level</button>
   <button className="rift-button" onClick={()=>{void (async()=>{try{change(input.trim().startsWith('{')?importDraft(input):await unpackDraft(input.trim()));setMessage('Imported. Validate to check the route.')}catch(error){fail(error)}})()}}>Import</button>
  </div>
  <textarea className="lab-import" aria-label="Level JSON or share code" maxLength={10000} value={input} onChange={e=>setInput(e.target.value)}/>
  {message&&<p role="status">{message}</p>}
 </>;
}

export default function ChallengeLab({muted,bindings,blocked,shared,onBack}:{muted:boolean;bindings:Bindings;blocked:boolean;shared:string;onBack:()=>void}){
 const [mode,setMode]=useState<Mode>(shared?'editor':'menu'),[round,setRound]=useState(0),[lives,setLives]=useState(3),[attempt,setAttempt]=useState(0);
 const [result,setResult]=useState<'won'|'lost'|null>(null),[level,setLevel]=useState<Level|null>(null),[best,setBest]=useState<Partial<Record<ChallengeKind,number>>>({});
 const [draft,setDraft]=useState(blankDraft),[loaded,setLoaded]=useState(!shared),[importError,setImportError]=useState('');
 const [selectedSeed,setSelectedSeed]=useState(104729);
 const seed=useRef(104729);
 useEffect(()=>{
  const handle=setTimeout(()=>setBest(bests()),0);
  return ()=>clearTimeout(handle);
 },[]);
 useEffect(()=>{
  if(!shared)return;
  let cancelled=false;
  void unpackDraft(shared).then(next=>{if(!cancelled)setDraft(next)}).catch(()=>{if(!cancelled)setImportError('The shared level code is invalid.')}).finally(()=>{if(!cancelled)setLoaded(true)});
  return ()=>{cancelled=true};
 },[shared]);
 const runMode=mode==='endless'||mode==='hardcore'||mode==='limited'?mode:null;
 const total=mode==='hardcore'?6:mode==='limited'?5:Infinity;
 function load(kind:ChallengeKind,next:number){
  const nextLevel=challengeLevel(kind,next,seed.current);
  if(!challengeWitness(nextLevel)){setImportError('The chamber could not be verified. Start a new run.');setLevel(null);setMode('menu');return}
  setLevel(nextLevel);setRound(next);setResult(null);setAttempt(n=>n+1);
 }
 function start(kind:ChallengeKind){seed.current=selectedSeed|0;setMode(kind);setLives(3);setImportError('');load(kind,0)}
 function finish(){
  setResult('won');
  if(runMode){
   const score=round+1,next={...best,[runMode]:Math.max(score,best[runMode]??0)};
   setBest(next);try{localStorage.setItem(bestKey,JSON.stringify(next))}catch{}
  }
 }
 function retry(){
  if(runMode==='hardcore'){
   if(result==='lost'&&lives===0)return;
   if(result!=='lost'){if(lives<=1){setLives(0);setResult('lost');return}setLives(n=>n-1)}
  }
  setResult(null);setAttempt(n=>n+1);
 }
 function back(){setLevel(null);setResult(null);if(mode!=='editor')setMode('menu')}
 return <main className="rift-main challenge-lab">
  <div className="main-heading"><div><div className="eyebrow"><span/> LOGIC MODE</div><h1>{runMode?names[runMode]:mode==='editor'?'Level Editor':'Challenge Lab'}<span>.</span></h1></div><button className="rift-button" onClick={mode==='menu'?onBack:()=>{back();setMode('menu')}}>{mode==='menu'?'Main menu':'Challenge Lab'}</button></div>
  {importError&&<p role="alert">{importError}</p>}
  {mode==='menu'&&<><div className="lab-options"><label>Run seed <input type="number" value={selectedSeed} onChange={e=>setSelectedSeed(Number(e.target.value)|0)}/></label></div><div className="rift-list">{(Object.entries(names) as [ChallengeKind,string][]).map(([kind,label])=><button className="rift-entry" key={kind} onClick={()=>start(kind)}><Play size={17}/><strong>{label}</strong><span>{kind==='endless'?'Seeded, escalating chambers':kind==='limited'?'Five rooms with fixed charge':'Six rooms with three lives'}</span><span>Best {best[kind]??0}</span></button>)}<button className="rift-entry" onClick={()=>setMode('editor')}><LockKeyhole size={17}/><strong>Level Editor</strong><span>Build and share logic chambers</span></button></div></>}
  {mode==='editor'&&loaded&&<div hidden={Boolean(level)}><Editor initial={draft} onPlay={next=>{setLevel(next);setResult(null);setAttempt(n=>n+1)}}/></div>}
  {level&&<>
   {runMode&&<p>Round {round+1}{Number.isFinite(total)?' / '+total:''}{runMode==='hardcore'?' · '+lives+' lives':''}</p>}
   {!result&&<Playtest key={attempt} level={level} muted={muted} blocked={blocked} bindings={bindings} onFinish={finish} onFail={()=>{if(runMode==='hardcore')setLives(n=>n-1);setResult('lost')}} onRetry={retry} onExit={back}/>}
   {result&&<section className="modal lab-result"><h2>{result==='won'?round+1===total?'Run complete':'Chamber cleared':runMode==='hardcore'&&lives===0?'Run ended':'Attempt failed'}</h2>
    {result==='won'&&runMode&&round+1<total&&<button className="primary" onClick={()=>load(runMode,round+1)}>Next chamber</button>}
    {!(runMode==='hardcore'&&(lives===0||result==='won'))&&<button onClick={retry}><RotateCcw size={16}/> Retry chamber</button>}
    <button onClick={back}>{mode==='editor'?'Back to editor':'Back to modes'}</button>
   </section>}
  </>}
 </main>;
}
