import type {AudioMix} from './save';

export type Sound='switch'|'crystal'|'exit'|'death'|'relay'|'collapse'|'warning'|'portal'|'impact';
const defaults:AudioMix={master:1,music:.8,effects:1};
let mix=defaults;
let audio:AudioContext|undefined;
let buses:{master:GainNode;music:GainNode;effects:GainNode}|undefined;

export function configureAudio(next:AudioMix){
 mix=next;
 if(!buses||!audio)return;
 for(const key of ['master','music','effects'] as const)buses[key].gain.setTargetAtTime(mix[key],audio.currentTime,.04);
}
function context(){
 if(!audio){
  const ctx=new AudioContext();
  audio=ctx;
  buses={master:ctx.createGain(),music:ctx.createGain(),effects:ctx.createGain()};
  buses.music.connect(buses.master);buses.effects.connect(buses.master);buses.master.connect(ctx.destination);
  configureAudio(mix);
 }
 if(audio.state==='suspended')void audio.resume().catch(()=>{});
 return audio;
}
export function unlockAudio(){try{context()}catch{}}
function note(ctx:AudioContext,pitch:number,start:number,length:number,volume:number,type:OscillatorType,channel:'music'|'effects'){
 const oscillator=ctx.createOscillator(),gain=ctx.createGain();
 oscillator.type=type;oscillator.frequency.value=pitch;
 gain.gain.setValueAtTime(.0001,start);
 gain.gain.exponentialRampToValueAtTime(volume,start+Math.min(.08,length/4));
 gain.gain.exponentialRampToValueAtTime(.0001,start+length);
 oscillator.connect(gain).connect(buses![channel]);
 oscillator.start(start);oscillator.stop(start+length+.01);
 return oscillator;
}
export function sound(kind:Sound){
 try{
  const ctx=context();
  const pitches={switch:[145,225],crystal:[580,870],exit:[330,440,660,880],death:[135,82],relay:[234,351],collapse:[121,77,53],warning:[640,410],portal:[240,510,740],impact:[127,104]}[kind];
  pitches.forEach((pitch,i)=>note(ctx,pitch,ctx.currentTime+i*.074,.17,.072,['death','collapse','impact'].includes(kind)?'triangle':'sine','effects'));
 }catch{}
}

const patterns:Record<string,number[]>={
 menu:[48.9,73.4,98,116.5,55,82,110,146.8],
 Laboratory:[55,82,110,98,55,65,82,73],
 Foundry:[73,73,87,65,73,110,98,65],
 Rift:[65.4,98,130.8,155.6,58.3,87.3,116.5,138.6],
 'Frozen Dimension':[82.4,123.5,164.8,185,73.4,110,146.8,164.8],
 'The Void':[43.7,65.4,87.3,92.5,41.2,61.7,82.4,103.8],
 'Gravity Core':[55,55,65.4,82.4,49,49,73.4,98],
 boss:[55,58.3,69.3,82.4,55,65.4,69.3,49]
};
export function atmosphere(theme:string){
 try{
  const ctx=context();
  let beat=0;
  const timer=theme==='boss'?460:800;
  let active:OscillatorNode[]=[];
  const pattern=patterns[theme]??patterns.Laboratory;
  const pulse=()=>{
   if(document.hidden)return;
   const p=pattern[beat++%pattern.length],duration=timer/1000;
   active=[note(ctx,p,ctx.currentTime,duration*.94,.025,'sine','music'),note(ctx,p*2.01,ctx.currentTime+.09,duration*.61,.009,'triangle','music')];
   if(theme!=='Laboratory')active.push(note(ctx,p/2,ctx.currentTime,duration*.94,.035,'triangle','music'),note(ctx,p*3,ctx.currentTime+duration*.48,duration*.41,.012,'sine','music'));
  };
  pulse();
  const handle=window.setInterval(pulse,timer);
  return ()=>{window.clearInterval(handle);active.forEach(n=>n.stop())};
 }catch{return ()=>{}}
}
