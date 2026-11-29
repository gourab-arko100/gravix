import {isTilt,keyActions,type Level,type Point} from './rules';

const row=(y:number,a:number,b:number):Point[]=>Array.from({length:b-a+1},(_,i)=>[a+i,y]);
const col=(x:number,a:number,b:number):Point[]=>Array.from({length:b-a+1},(_,i)=>[x,a+i]);
const room=(id:string,name:string,mechanic:string,details:Partial<Level>):Level=>({
 id,name,sector:'Rift',mechanic,hints:['Track the stops and align a route between them.','Plan the core and bonus pickups before the final approach.'],
 start:[2,7],exit:[13,0],walls:[],cores:[],par:0,solution:'',...details
});
const drafts=[
 room('fault','Fault Atlas','Read the fractured route before the next tilt',{
  start:[3,7],exit:[13,0],walls:[...row(3,0,2),...col(7,5,7),...row(1,8,11),[4,4],[12,5]],fragile:[[3,3],[6,4],[13,4]],cores:[[3,5],[6,5],[13,2]],bonuses:[[0,7]]}),
 room('lattice','Prism Lattice','Thread the portal from different angles',{
  start:[2,7],exit:[13,0],walls:[...row(4,1,4),...col(8,5,7),...row(1,8,10),...col(11,3,4),[4,0]],portals:[[7,5],[12,3]],cores:[[2,5],[7,6],[13,2]],bonuses:[[1,0]]}),
 room('ration','Cold Reserve','Carry a limited charge through the locked rails',{
  start:[5,7],exit:[13,0],walls:[...row(3,3,5),...row(5,0,3),...col(9,5,7),...col(11,1,3),[1,1]],
  keyDoors:[{key:[8,4],door:[13,5],symbol:'triangle'}],budget:9,batteries:[[8,7],[0,4]],cores:[[5,5],[0,2],[13,2]],bonuses:[[4,0]]}),
 room('gimbal','Gimbal Lock','Park both pilots after crossing asymmetric rails',{
  start:[1,7],exit:[13,0],partner:{start:[12,0],exit:[0,7]},walls:[...row(4,0,2),...row(3,10,12),...col(5,5,7),[8,0],[9,2],[2,1],[7,5]],cores:[[4,5],[3,6],[11,4]],bonuses:[[6,0]]}),
 room('switchyard','Switchyard','Latch paired doors by parking a crate',{
  start:[1,7],exit:[13,0],walls:[...row(4,0,3),...col(7,5,7),...row(2,8,11),[11,5],[1,1]],
  cubes:[[4,5],[9,3]],anchor:0,circuits:[{plates:[[4,7],[9,7]],doors:[[13,3]]},{plates:[[13,7]],doors:[[12,0]]}],cores:[[6,3],[13,4]],bonuses:[[0,2]]}),
 room('overprint','Overprint','Use a ghost to cross the relay, then reverse your launch',{
  start:[2,7],exit:[13,0],walls:[...row(2,2,5),...row(5,7,11),...col(9,0,2),[4,6],[0,1]],
  echo:{plate:[2,3],doors:[[7,3],[13,1]]},reverse:[[13,7]],oneWay:[{at:[13,5],dir:'up'}],cores:[[2,4],[10,3],[13,2]],bonuses:[[0,7]]}),
 room('parallax','Parallax Circuit','Solve opposite gravity under a scanning beam',{
  start:[2,7],exit:[13,0],partner:{start:[12,0],exit:[0,7]},walls:[...row(4,0,3),...row(3,10,12),...col(7,5,7),...col(6,0,1),[3,2],[10,5],[8,0],[9,6]],
  keyDoors:[{key:[5,0],door:[0,6],symbol:'circle'}],cores:[[6,6],[7,1],[13,6]],bonuses:[[4,0]],
  pulse:[[[4,7]],[[13,6]],[[7,2]],[]],budget:16,batteries:[[0,0]]})
];


const routes=['RULDRURDU','ULURLDRURDU','URULDUR','RURURDRU','DRUALDRDU','UDELRDLDUR','URDRURDLULRU'];
export const riftLogic=drafts.map((room,i)=>({...room,solution:routes[i],par:[...routes[i]].filter(c=>isTilt(keyActions[c])).length}));
