import {columns,rows,type Direction,type Level,type Point} from './rules';

export const tiles=['spawn','exit','wall','hazard','core','bonus','cube','anchor','plate','door','portal','reverse','rail'] as const;
export type Tile=(typeof tiles)[number];
export interface Draft {version:1;name:string;tiles:Record<string,Tile>;budget:number|null;rail:Direction}
export const blankDraft:Draft={version:1,name:'Untitled chamber',tiles:{'99':'spawn','1':'exit','43':'core'},budget:null,rail:'up'};
export const editorKey='gravix-custom-v1';
const MAX=10000;
const dirs=['up','right','down','left'];
const at=(i:number):Point=>[i%columns,Math.floor(i/columns)];

export function importDraft(text:string):Draft{
 if(text.length>MAX)throw new Error('Level data is too large.');
 let value:unknown;
 try{value=JSON.parse(text)}catch{throw new Error('Enter valid level JSON.')}
 if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Invalid level.');
 const {version,name,budget,tiles:cells,rail}=value as Partial<Draft>;
 if(version!==1||typeof name!=='string'||!name.trim()||name.length>48)throw new Error('Level names must contain 1–48 characters.');
 if(budget!==null&&(typeof budget!=='number'||!Number.isInteger(budget)||budget<1||budget>40))throw new Error('The optional budget must be a whole number from 1 to 40.');
 if(!rail||!dirs.includes(rail)||!cells||typeof cells!=='object'||Array.isArray(cells))throw new Error('Invalid tile layout.');
 const map:Draft['tiles']={};
 for(const [key,value] of Object.entries(cells)){
  if(!/^(0|[1-9]\d{0,2})$/.test(key)||Number(key)>=columns*rows||!tiles.includes(value))throw new Error('A tile is invalid or outside the board.');
  map[key]=value;
 }
 return {version:1,name:name.trim(),tiles:map,budget,rail};
}

export function draftLevel(draft:Draft):Level{
 const cells=(kind:Tile)=>Object.entries(draft.tiles).filter(([,t])=>t===kind).map(([i])=>at(Number(i)));
 const one=(kind:Tile)=>{const matches=cells(kind);if(matches.length!==1)throw new Error('Place exactly one '+kind+'.');return matches[0]};
 const start=one('spawn'),exit=one('exit'),portals=cells('portal'),plates=cells('plate'),doors=cells('door'),anchored=cells('anchor');
 const cubes=[...anchored,...cells('cube')],cores=cells('core'),bonuses=cells('bonus');
 if(cores.length>12||bonuses.length>6||cubes.length>3||anchored.length>1)throw new Error('Use at most 12 cores, six bonuses and three crates, with one anchorable crate.');
 if(portals.length!==0&&portals.length!==2)throw new Error('Wormholes require exactly two endpoints.');
 if(Boolean(plates.length)!==Boolean(doors.length)||plates.length>3||(plates.length>cubes.length))throw new Error('A circuit needs both plates and doors, with a crate for every plate.');
 return {id:'custom',name:draft.name,sector:'Laboratory',mechanic:'Custom logic chamber',hints:['Check the available stops and objectives.',''],
  start,exit,walls:cells('wall'),hazards:cells('hazard'),cores,bonuses,cubes,anchor:anchored.length?0:undefined,
  circuits:plates.length?[{plates,doors}]:undefined,portals:portals.length===2?[portals[0],portals[1]]:undefined,
  reverse:cells('reverse'),oneWay:cells('rail').map(at=>({at,dir:draft.rail})),budget:draft.budget??undefined,par:0,solution:''};
}

export async function packDraft(draft:Draft){
 const blob=new Blob([JSON.stringify(draft)]);
 const bytes=new Uint8Array(await new Response(blob.stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
 return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
export async function unpackDraft(code:string){
 if(!code||code.length>MAX||!/^[a-z0-9_-]+$/i.test(code))throw new Error('Invalid level code.');
 const bytes=Uint8Array.from(atob(code.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
 const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
 const decoder=new TextDecoder();
 let length=0,text='';
 while(true){
  const {done,value}=await reader.read();
  if(done)break;
  length+=value.byteLength;
  if(length>MAX){await reader.cancel();throw new Error('Level data is too large.')}
  text+=decoder.decode(value,{stream:true});
 }
 return importDraft(text+decoder.decode());
}
