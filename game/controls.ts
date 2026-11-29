import type {Direction} from './rules';
export type Bindings=Record<Direction,string>;
export const defaults:Bindings={up:'w',left:'a',down:'s',right:'d'};
const arrows:Record<string,Direction>={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
export function bindingsFrom(raw:unknown):Bindings{
 if(!raw||typeof raw!=='object')return defaults;
 const candidate=raw as Partial<Bindings>;
 const names=Object.keys(defaults) as Direction[];
 const letters=names.map(d=>typeof candidate[d]==='string'?candidate[d].toLowerCase():'');
 if(letters.some(k=>!isBinding(k))||new Set(letters).size!==names.length)return defaults;
 return {up:letters[0],left:letters[1],down:letters[2],right:letters[3]};
}
export function isBinding(value:string){return /^[a-z]$/.test(value)&&!['e','r','m','f'].includes(value)}
export function directionFor(key:string,bindings:Bindings){
 return arrows[key]??(Object.keys(bindings) as Direction[]).find(dir=>bindings[dir]===key.toLowerCase());
}
