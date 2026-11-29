import {bindingsFrom,defaults,type Bindings} from './controls';

export interface RecordEntry {stars:number;ms:number;moves:number}
export interface AudioMix {master:number;music:number;effects:number}
export interface Lifetime {clears:number;shifts:number;ms:number}
export interface Save {
 version:2;records:Record<string,RecordEntry>;legacy:Record<string,RecordEntry>;
 deaths:number;muted:boolean;touch:boolean;skin:string;mix:AudioMix;lifetime:Lifetime;trail:string;
 bindings:Bindings;reduceMotion:boolean;contrast:boolean;
}
export const blank:Save={version:2,records:{},legacy:{},deaths:0,muted:false,touch:false,skin:'standard',
 mix:{master:1,music:.8,effects:1},lifetime:{clears:0,shifts:0,ms:0},trail:'pilot',bindings:defaults,reduceMotion:false,contrast:false};
export const saveKey='gravix-progress-v2';
export const legacyKey='gravix-progress-v1';
function records(raw:unknown,legacy=false){
 const entries:Save['records']={};
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return entries;
 for(const [key,item] of Object.entries(raw)){
  const r=item as RecordEntry|null;
  if((legacy?/^\d{1,2}$/:/(^(?:daily-\d{4}-\d{2}-\d{2}|[a-z][a-z-]{1,24})$)/).test(key)&&r&&Number.isInteger(r.stars)&&r.stars>=1&&r.stars<=3&&Number.isFinite(r.ms)&&r.ms>=0&&Number.isInteger(r.moves)&&r.moves>=0)entries[key]={stars:r.stars,ms:r.ms,moves:r.moves};
 }
 return entries;
}
const amount=(value:unknown,fallback:number)=>typeof value==='number'&&Number.isFinite(value)&&value>=0?value:fallback;
export function decode(raw:string|null):Save{
 try{
  const d=JSON.parse(raw??'null');
  if(d?.version!==1&&d?.version!==2)return blank;
  return {
   version:2,records:d.version===2?records(d.records):{},legacy:records(d.version===1?d.records:d.legacy,true),
   deaths:Number.isSafeInteger(d.deaths)&&d.deaths>=0?d.deaths:0,muted:d.muted===true,touch:d.touch===true,
   skin:typeof d.skin==='string'&&/^[a-z-]{2,24}$/.test(d.skin)?d.skin:'standard',
   mix:{master:Math.min(1,amount(d.mix?.master,blank.mix.master)),music:Math.min(1,amount(d.mix?.music,blank.mix.music)),effects:Math.min(1,amount(d.mix?.effects,blank.mix.effects))},
   lifetime:{clears:Math.floor(amount(d.lifetime?.clears,0)),shifts:Math.floor(amount(d.lifetime?.shifts,0)),ms:amount(d.lifetime?.ms,0)},
   trail:typeof d.trail==='string'&&['pilot','stardust','frost','ember','none'].includes(d.trail)?d.trail:'pilot',
   bindings:bindingsFrom(d.bindings),reduceMotion:d.reduceMotion===true,contrast:d.contrast===true
  };
 }catch{return blank}
}
export function readSave(){
 try{return decode(localStorage.getItem(saveKey)??localStorage.getItem(legacyKey))}catch{return blank}
}
export function writeSave(value:Save){try{localStorage.setItem(saveKey,JSON.stringify(value))}catch{}}
export function importSave(raw:string):Save{
 if(raw.length>200000)throw new Error('Save exceeds the 200 KB limit.');
 let data:unknown;
 try{data=JSON.parse(raw)}catch{throw new Error('The file is not valid JSON.')}
 if(!data||typeof data!=='object'||Array.isArray(data)||!('version' in data)||(data.version!==1&&data.version!==2))throw new Error('Unsupported GRAVIX save version.');
 if(!('records' in data)||!data.records||typeof data.records!=='object'||Array.isArray(data.records))throw new Error('The save has no valid records object.');
 return decode(raw);
}
