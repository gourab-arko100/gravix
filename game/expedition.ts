import {actionRooms} from './action-levels';
import {outerAction} from './outer-action';
import {campaignAction,campaignLogic,missions} from './campaign';
import {W,type ActionRoom,type Beam} from './action-rules';
import type {Direction,Point} from './rules';
import type {Save} from './save';

export const riftOrder=['transfer',0,'glasswalk',1,'oracle',2,'crosstalk',3,'breach',4,'warden',5,'whiteout',6,'heart'] as const;
export type Mission=(typeof riftOrder)[number];
export function nextMission(entry:string|number):Mission|undefined{
 const index=riftOrder.findIndex(mission=>mission===entry);
 return index<0?undefined:riftOrder[index+1];
}

export const utcDate=(date=new Date())=>date.toISOString().slice(0,10);
export function validDate(value:string){
 const stamp=Date.parse(value+'T00:00:00Z');
 return /^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(stamp)&&utcDate(new Date(stamp))===value;
}
export function mirrorAction(source:ActionRoom):ActionRoom{
 const flip=([x,y]:Point):Point=>[W-x,y];
 const direction=(d:Direction):Direction=>d==='left'?'right':d==='right'?'left':d;
 const mirrorBeam=(b:Beam):Beam=>({...b,x:W-b.x-(b.axis==='y'?b.length:0),range:b.axis==='x'?-b.range:b.range});
 const blades=(items:ActionRoom['blades'])=>items?.map(b=>({...b,at:flip(b.at),speed:-b.speed,phase:Math.PI-(b.phase??0)}));
 const fields=(items:ActionRoom['fields'])=>items?.map(f=>({...f,at:flip(f.at),direction:f.direction?direction(f.direction):undefined}));
 return {...source,start:flip(source.start),exit:flip(source.exit),
  cores:source.cores?.map(flip),bonus:source.bonus?flip(source.bonus):undefined,
  portals:source.portals?[flip(source.portals[0]),flip(source.portals[1])]:undefined,fields:fields(source.fields),
  platforms:source.platforms.map(p=>({...p,x:W-p.x-p.w,motion:p.motion?.axis==='x'?{...p.motion,range:-p.motion.range}:p.motion})),
  blades:blades(source.blades),beams:source.beams?.map(mirrorBeam),
  stages:source.stages?.map(s=>({...s,goal:flip(s.goal),orb:s.orb?flip(s.orb):undefined,fields:fields(s.fields),blades:blades(s.blades),beams:s.beams?.map(mirrorBeam)})),
  route:source.route.map(([tick,d])=>[tick,direction(d)])
 };
}
const previousDaily=actionRooms.slice(0,5);
const expandedDaily=[...previousDaily,...outerAction.filter(room=>!room.intro)];
export const dailyEpoch='2026-11-29';
export const dailyVariants=expandedDaily.length*2;
export function dailyRoom(date:string):ActionRoom{
 if(!validDate(date))throw new RangeError('Invalid UTC challenge date');
 const day=Math.floor(Date.parse(date+'T00:00:00Z')/86400000);
 const modern=date>=dailyEpoch,pool=modern?expandedDaily:previousDaily;
 const cycle=pool.length*2;
 const index=((day*(modern?11:1))%cycle+cycle)%cycle;
 const source=pool[index%pool.length],room=index>=pool.length?mirrorAction(source):source;
 return {...room,id:'daily-'+date,name:'Daily · '+source.name};
}
export const skins=[
 {id:'standard',name:'Pearl',color:'#c8eff3',condition:'Default',unlocked:()=>true},
 {id:'flare',name:'Solar Flare',color:'#ffd18a',condition:'Earn three stars in a Rift action chamber',unlocked:(s:Save)=>actionRooms.slice(0,5).some(r=>s.records[r.id]?.stars===3)},
 {id:'phantom',name:'Violet Phantom',color:'#d6a4ff',condition:'Defeat all three Rift machines',unlocked:(s:Save)=>actionRooms.filter(r=>r.stages).every(r=>s.records[r.id])},
 {id:'aurora',name:'Aurora',color:'#8dfbb2',condition:'Clear the hidden vault',unlocked:(s:Save)=>Boolean(s.records.vault)},
 {id:'cobalt',name:'Cobalt',color:'#6f9dff',condition:'Clear the first three tutorials',unlocked:(s:Save)=>all(s,['signal','key','relay'])},
 {id:'copper',name:'Copper',color:'#e5a881',condition:'Complete the Laboratory',unlocked:(s:Save)=>sector(s,'Laboratory')},
 {id:'frostbite',name:'Frostbite',color:'#a3edff',condition:'Defeat the Cryo Sentinel',unlocked:(s:Save)=>Boolean(s.records['cryo-sentinel'])},
 {id:'obsidian',name:'Obsidian',color:'#8790aa',condition:'Defeat the Singularity',unlocked:(s:Save)=>Boolean(s.records.singularity)},
 {id:'magma',name:'Magma',color:'#ff795c',condition:'Defeat the Gravity Core',unlocked:(s:Save)=>Boolean(s.records['gravity-core'])},
 {id:'neon-mint',name:'Neon Mint',color:'#48fcd1',condition:'Earn 45 campaign stars',unlocked:(s:Save)=>starTotal(s)>=45},
 {id:'citrine',name:'Citrine',color:'#f6e168',condition:'Earn 90 campaign stars',unlocked:(s:Save)=>starTotal(s)>=90},
 {id:'rose-quartz',name:'Rose Quartz',color:'#fa9fc5',condition:'Clear five daily challenges',unlocked:(s:Save)=>dailyCount(s)>=5},
 {id:'indigo',name:'Indigo',color:'#9f82d9',condition:'Clear Dark Relay',unlocked:(s:Save)=>Boolean(s.records['dark-relay'])},
 {id:'steel',name:'Steel',color:'#b1c2ce',condition:'Complete the Foundry',unlocked:(s:Save)=>sector(s,'Foundry')},
 {id:'supernova',name:'Supernova',color:'#fff4b3',condition:'Earn three stars in every campaign chamber',unlocked:(s:Save)=>starTotal(s)===180}
];
const ids=[...campaignLogic,...campaignAction].map(room=>room.id);
const all=(save:Save,rooms:readonly string[])=>rooms.every(id=>Boolean(save.records[id]));
const sector=(save:Save,world:string)=>all(save,campaignLogic.filter(room=>room.sector===world).map(room=>room.id));
const starTotal=(s:Save)=>ids.reduce((n,id)=>n+(s.records[id]?.stars??0),0);
const perfect=(s:Save)=>ids.filter(id=>s.records[id]?.stars===3).length;
const dailyCount=(s:Save)=>Object.keys(s.records).filter(id=>id.startsWith('daily-')).length;
export function dailyStreak(save:Save,now=new Date()){
 const oneDay=86400000;
 let today=Date.parse(utcDate(now)+'T00:00:00Z'),count=0;
 if(!save.records['daily-'+utcDate(new Date(today))])today-=oneDay;
 while(save.records['daily-'+utcDate(new Date(today))]){count++;today-=oneDay}
 return count;
}
export function campaignStats(s:Save){return {cleared:ids.filter(id=>s.records[id]).length,stars:starTotal(s),perfect:perfect(s),dailies:dailyCount(s)}}
export const trails=[
 {id:'pilot',name:'Pilot signal',color:undefined,condition:'Default',unlocked:()=>true},
 {id:'frost',name:'Frost particles',color:'#9be9ff',condition:'Defeat the Cryo Sentinel',unlocked:skins[6].unlocked},
 {id:'stardust',name:'Stardust',color:'#dc9fff',condition:'Defeat the Singularity',unlocked:skins[7].unlocked},
 {id:'ember',name:'Ember',color:'#ff8d58',condition:'Defeat the Gravity Core',unlocked:skins[8].unlocked},
 {id:'none',name:'No trail',color:null,condition:'Default',unlocked:()=>true}
];
export const achievements=[
 {name:'First Contact',description:'Clear your first Rift action chamber.',earned:(s:Save)=>actionRooms.slice(0,5).some(r=>s.records[r.id])},
 {name:'No Time to Spare',description:'Escape both containment surges.',earned:(s:Save)=>Boolean(s.records.breach&&s.records.whiteout)},
 {name:'True North',description:'Earn three stars in three Rift action chambers. Unlocks the Residual Vault.',earned:(s:Save)=>actionRooms.slice(0,5).filter(r=>s.records[r.id]?.stars===3).length>=3},
 {name:'Daily Specialist',description:'Clear three different UTC daily challenges.',earned:(s:Save)=>Object.keys(s.records).filter(k=>k.startsWith('daily-')).length>=3},
 {name:'Machine Breaker',description:'Defeat all three Rift machines. Clear the Residual Vault to uncover Dark Relay.',earned:skins[2].unlocked},
 {name:'Pilot Certification',description:'Clear all three tutorials.',earned:skins[4].unlocked},
 {name:'Lab Escape',description:'Clear the Laboratory.',earned:skins[5].unlocked},
 {name:'Foundry Shift',description:'Clear the Foundry.',earned:skins[13].unlocked},
 {name:'Rift Walker',description:'Clear the 15 public Rift missions.',earned:(s:Save)=>all(s,riftOrder.map(id=>typeof id==='number'?campaignLogic[13+id].id:id))},
 {name:'Thaw Line',description:'Clear all ten Frozen Dimension chambers.',earned:(s:Save)=>all(s,missions[0].rooms)},
 {name:'Beyond the Horizon',description:'Clear all ten Void chambers.',earned:(s:Save)=>all(s,missions[1].rooms)},
 {name:'Core Breach',description:'Clear all ten Gravity Core chambers.',earned:(s:Save)=>all(s,missions[2].rooms)},
 {name:'Sentinel Down',description:'Defeat the Cryo Sentinel.',earned:skins[6].unlocked},
 {name:'Light Escapes',description:'Defeat the Singularity.',earned:skins[7].unlocked},
 {name:'Critical Mass',description:'Defeat the Gravity Core.',earned:skins[8].unlocked},
 {name:'Machine Census',description:'Defeat all six boss encounters.',earned:(s:Save)=>all(s,campaignAction.filter(r=>r.intro).map(r=>r.id))},
 {name:'Deep Survey',description:'Clear both hidden Rift chambers.',earned:(s:Save)=>all(s,['vault','dark-relay'])},
 {name:'Clean Circuit',description:'Earn three stars in ten campaign chambers.',earned:(s:Save)=>perfect(s)>=10},
 {name:'Polished Circuit',description:'Earn three stars in thirty campaign chambers.',earned:(s:Save)=>perfect(s)>=30},
 {name:'Perfect Archive',description:'Earn all 180 campaign stars.',earned:skins[14].unlocked},
 {name:'Gravity Tourist',description:'Earn 45 campaign stars.',earned:skins[9].unlocked},
 {name:'Gravity Cartographer',description:'Earn 90 campaign stars.',earned:skins[10].unlocked},
 {name:'Five Sunrises',description:'Clear five distinct UTC daily challenges.',earned:skins[11].unlocked},
 {name:'Weekly Signal',description:'Hold a seven-day UTC daily streak.',earned:(s:Save)=>dailyStreak(s)>=7},
 {name:'Slipstream Sprint',description:'Clear Slipstream in under 4.5 seconds.',earned:(s:Save)=>(s.records.transfer?.ms??Infinity)<4500}
];
export function challengeLink(origin:string,pathname:string,id:string){
 const target=new URL(pathname,origin);
 target.searchParams.set(id.startsWith('daily-')?'daily':'rift',id.startsWith('daily-')?id.slice(6):id);
 return target.toString();
}
