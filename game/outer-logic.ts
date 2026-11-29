import {isTilt,keyActions,type Level,type Point} from './rules';

const rail=(y:number,a:number,b:number):Point[]=>Array.from({length:b-a+1},(_,i)=>[a+i,y]);
const pillar=(x:number,a:number,b:number):Point[]=>Array.from({length:b-a+1},(_,i)=>[x,a+i]);
type Draft=Omit<Level,'par'|'solution'>;
const rooms:Draft[]=[
 {id:'calving',name:'Calving Shelf',sector:'Frozen Dimension',mechanic:'Use fragile stops before they give way',hints:['Plan a landing on a shelf before committing to the next lane.','The right-hand channel only connects after a shelf has cracked.'],
  start:[5,7],exit:[0,0],walls:[...rail(2,6,9),...pillar(9,5,7),[5,1],[1,4],[2,4],[11,0]],fragile:[[5,4],[8,3],[0,4]],cores:[[5,5],[8,5],[0,2],[13,7]],bonuses:[[10,7]]},
 {id:'ice-lock',name:'Ice Lock',sector:'Frozen Dimension',mechanic:'Melt a keyed lock while the ceiling supports fracture',hints:['A cracked support can set up a turn even if it will vanish afterward.','Match the triangle before making your final approach.'],
  start:[1,7],exit:[13,0],walls:[...rail(4,0,2),...pillar(6,5,7),...rail(1,7,10),[3,5],[12,3],[4,0]],fragile:[[5,4],[13,5]],keyDoors:[{key:[5,7],door:[13,2],symbol:'triangle'}],cores:[[5,6],[9,0],[13,4]],bonuses:[[0,7]]},
 {id:'brine',name:'Brine Mirror',sector:'Frozen Dimension',mechanic:'Shear the stops without losing either docking line',hints:['Watch the purple pilot when a shelf cracks on the opposite side.','The landing positions, rather than the direction labels, decide whether both docks align.'],
  start:[2,7],exit:[13,0],partner:{start:[10,0],exit:[0,7]},walls:[...rail(4,0,3),...rail(3,10,12),...pillar(7,5,7),[6,0],[6,1],[9,5],[3,2]],fragile:[[5,0],[10,1]],cores:[[6,6],[13,5],[3,7]],bonuses:[[4,0]]},
 {id:'cold-startup',name:'Permafrost Relay',sector:'Frozen Dimension',mechanic:'Preserve an anchoring lane through breakable ice',hints:['The ice stops a cube on the turn it breaks.','The numbered plates need to be weighted together before the circuit registers.'],
  start:[2,7],exit:[13,0],walls:[...rail(4,1,3),...pillar(7,6,7),...rail(2,9,11),[10,5],[2,1]],fragile:[[8,5],[0,3]],cubes:[[4,5],[9,3]],anchor:0,circuits:[{plates:[[4,7],[9,7]],doors:[[13,3]]}],cores:[[6,3],[13,4]],bonuses:[[0,2]]},
 {id:'redshift',name:'Redshift',sector:'The Void',mechanic:'Re-enter the same wormhole on a different trajectory',hints:['A portal keeps the original direction. Reversal changes the direction only at launch.','Use a portal exit as a launch point when the normal rail has no useful stop.'],
  start:[3,7],exit:[13,0],walls:[...rail(4,2,4),...pillar(8,5,7),...rail(1,6,10),[4,0],[12,4],[10,5]],portals:[[7,5],[11,3]],reverse:[[13,7],[0,0]],cores:[[3,5],[7,6],[13,2]],bonuses:[[1,0]]},
 {id:'aperture',name:'Asymmetric Aperture',sector:'The Void',mechanic:'Sync opposite gravity across a wormhole',hints:['Both pilots can use the same portal, but an occupied exit prevents a jump.','Save the final dock approach until both pilots are on their correct side.'],
  start:[2,7],exit:[13,0],partner:{start:[12,0],exit:[0,7]},walls:[...rail(4,1,4),...rail(3,9,12),...pillar(7,5,7),[6,0],[6,1],[3,2],[10,5],[1,1]],
  portals:[[6,4],[11,4]],cores:[[2,6],[6,3],[0,5],[10,4],[5,0]],bonuses:[[8,0]]},
 {id:'negative-space',name:'Negative Space',sector:'The Void',mechanic:'Cross a directional rail using an Echo relay',hints:['Record a path that ends on the blue plate.','Watch which way the grille accepts an incoming robot before relying on it as a stop.'],
  start:[3,7],exit:[13,0],walls:[...rail(3,3,6),...pillar(9,1,3),...rail(6,11,13),[5,6],[5,7],[0,2],[1,2],[2,5]],
  echo:{plate:[3,4],doors:[[7,4],[13,1]]},oneWay:[{at:[8,3],dir:'up'}],cores:[[3,5],[8,4],[8,2],[2,3]],bonuses:[[0,7]]},
 {id:'umbra',name:'Umbra Switchyard',sector:'The Void',mechanic:'Spend a battery to pass an oscillating lock',hints:['The scan advances after every shift, even if you do not move.','Plan a battery refill before crossing the longer channel.'],
  start:[2,7],exit:[13,0],walls:[...rail(3,0,4),...pillar(7,5,7),...rail(1,8,10),...pillar(10,3,5),...rail(5,1,3),[12,4]],
  keyDoors:[{key:[6,3],door:[13,2],symbol:'circle'}],cores:[[6,5],[13,5],[0,2]],bonuses:[[11,0]],budget:8,batteries:[[6,7],[13,7]],pulse:[[],[[6,3]],[[8,0]],[]]},
 {id:'sequencer',name:'Sequencer',sector:'Gravity Core',mechanic:'Reposition the relay crate before the second circuit',hints:['Each circuit remembers activation. The same crate can operate both.','Use the stop near the left rail to change which lane the crate follows.'],
  start:[2,7],exit:[13,0],walls:[...rail(4,0,2),...pillar(7,6,7),...rail(2,9,11),[10,5],[2,1]],cubes:[[4,5],[9,3]],anchor:0,
  circuits:[{plates:[[4,7],[9,7]],doors:[[13,3]]},{plates:[[13,7]],doors:[[12,0]]}],cores:[[6,3],[13,4]],bonuses:[[0,2]],budget:13},
 {id:'lockstep',name:'Lockstep Furnace',sector:'Gravity Core',mechanic:'Thread a two-pilot route through a keyed scan',hints:['A key carried by either robot opens the linked gate for both.','Count the scanner beats before attempting the outside rail.'],
  start:[2,7],exit:[13,0],partner:{start:[12,0],exit:[0,7]},walls:[...rail(4,0,3),...rail(3,10,12),...pillar(7,5,7),...pillar(6,0,1),[3,2],[10,5],[8,0],[9,6],[5,5]],
  keyDoors:[{key:[5,0],door:[0,6],symbol:'circle'}],cores:[[6,6],[7,1],[13,6],[0,2]],bonuses:[[4,0]],pulse:[[[4,7]],[],[[7,2]],[[10,0]]],budget:17,batteries:[[0,0]]},
 {id:'capacitor',name:'Last Capacitor',sector:'Gravity Core',mechanic:'Coordinate a keyed loop and a finite charge budget',hints:['One battery is on a return lane. Reach it while you still have charge to turn.','The exit aligns after the two key shapes have been collected.'],
  start:[3,7],exit:[13,0],walls:[...rail(4,2,5),...pillar(8,5,7),...rail(1,7,10),...pillar(3,0,2),...rail(3,10,12),[1,2],[5,6],[10,6]],
  keyDoors:[{key:[6,5],door:[13,3],symbol:'triangle'},{key:[13,7],door:[13,1],symbol:'circle'}],cores:[[0,5],[7,3],[13,2],[0,2]],bonuses:[[9,6]],budget:8,batteries:[[0,0],[7,5]]},
 {id:'return-signal',name:'Return Signal',sector:'Gravity Core',mechanic:'Use Echo and a phase scanner to reach the final bridge',hints:['A held relay opens the gates only for the duration of the replay.','Watch the scanner beat on the right before firing the Echo.'],
  start:[2,7],exit:[13,0],walls:[...rail(2,2,5),...rail(5,7,11),...pillar(9,0,2),[4,6],[0,1],[12,4]],echo:{plate:[2,3],doors:[[7,3],[13,1]]},
  reverse:[[13,7]],oneWay:[{at:[13,5],dir:'up'}],cores:[[2,4],[10,3],[13,2],[0,7]],bonuses:[[12,0]],pulse:[[],[[11,3]],[],[[13,6]]]},
 {id:'glacial-vault',name:'Glacial Vault',sector:'Frozen Dimension',mechanic:'Fracture the upper hatch to expose the key branch',hints:['The lower rail leads to a short stopping lane.','The northern key is easiest to collect after the lower shelf changes.'],
  start:[10,7],exit:[0,0],walls:[...rail(3,8,12),...pillar(5,4,7),...rail(1,3,6),[2,6],[11,2],[7,0]],
  fragile:[[10,5],[0,3],[6,4]],keyDoors:[{key:[6,6],door:[0,1],symbol:'circle'}],cores:[[10,6],[6,5],[0,4]],bonuses:[[13,7]]},
 {id:'ice-lens',name:'Ice Lens',sector:'Frozen Dimension',mechanic:'Find a launch the reversal tile cannot undo',hints:['Map the two cold stops before breaking either of them.','From a reversal tile, aim opposite to the movement you want.'],
  start:[4,7],exit:[13,0],walls:[...rail(4,1,3),...pillar(8,5,7),...rail(2,10,12),[3,1],[4,2],[6,4],[11,5]],
  fragile:[[4,4],[7,1],[13,5]],reverse:[[7,7],[0,0]],cores:[[4,5],[0,3],[13,3]],bonuses:[[11,7]]},
 {id:'penumbra',name:'Penumbra Courier',sector:'The Void',mechanic:'Carry a key through a gated portal cycle',hints:['A teleported pilot keeps the launch direction.','Collect the key on the far side before attempting the marked door.'],
  start:[4,7],exit:[0,0],walls:[...rail(4,2,5),...pillar(8,5,7),...rail(1,6,10),[4,0],[12,4],[10,5]],
  portals:[[7,5],[11,3]],oneWay:[{at:[13,5],dir:'up'}],keyDoors:[{key:[13,2],door:[0,1],symbol:'triangle'}],
  cores:[[7,6],[11,4],[0,5]],bonuses:[[13,0]]},
 {id:'umbilical',name:'Umbilical',sector:'The Void',mechanic:'Aim opposite launches into two aligned ports',hints:['The second pilot can stop a move by occupying a square.','Use the upper side passage to align both ships before the descent.'],
  start:[3,7],exit:[13,0],partner:{start:[8,0],exit:[0,7]},walls:[...rail(3,1,3),...rail(4,9,12),...pillar(6,6,7),...pillar(8,1,2),[5,2],[12,6]],
  portals:[[5,4],[9,2]],reverse:[[9,0]],cores:[[5,6],[8,3],[0,4]],bonuses:[[11,0]]},
 {id:'arbitration',name:'Arbitration',sector:'Gravity Core',mechanic:'Reorder the cube and charge the second branch',hints:['A stopped cube can also stop the pilot.','Latch the lower circuit before saving the remaining charge for the exit.'],
  start:[4,7],exit:[13,0],walls:[...rail(4,1,4),...pillar(9,6,7),...rail(2,6,9),[11,5],[2,1]],
  cubes:[[8,4]],anchor:0,circuits:[{plates:[[8,7]],doors:[[13,4]]}],keyDoors:[{key:[0,3],door:[13,1],symbol:'circle'}],cores:[[4,5],[12,2]],bonuses:[[11,0]],budget:14,batteries:[[0,7]]},
 {id:'crosstalk-relay',name:'Crosstalk Relay',sector:'Gravity Core',mechanic:'Record an Echo through a scanning gate under a finite budget',hints:['Start by recording a path off the lower rail.','The scan can advance during a blocked tilt, but that still costs charge.'],
  start:[10,7],exit:[0,0],walls:[...rail(2,8,10),...rail(5,2,6),...pillar(4,0,2),[9,6],[13,1],[1,4]],echo:{plate:[10,3],doors:[[6,3],[0,1]]},
  reverse:[[0,7]],cores:[[10,4],[3,3],[0,2]],bonuses:[[13,7]],pulse:[[],[[2,3]],[],[[0,5]]],budget:15,batteries:[[13,7]]}
];
const routes:Record<string,string>={
 calving:'URURDLULDU','ice-lock':'LRURURDU',brine:'RURDUR','cold-startup':'DULURDRDU',
 redshift:'RUDLULDRLRU',aperture:'URULRUDLUR','negative-space':'UERLUDLDLDURUR',umbra:'URURLDRDU',
 sequencer:'RUALADARDUAR',lockstep:'URDRURDLULRUR',capacitor:'URLURDRDRU','return-signal':'UDELRDLDUR',
 'glacial-vault':'URDLUDULDUDU','ice-lens':'ULULDRDLUR',penumbra:'RURLDRUDURLDU',
 umbilical:'RUDLURUR',arbitration:'UDRULRAULR','crosstalk-relay':'UREDLDRDUL'
};
export const outerLogic:Level[]=rooms.map(room=>{
 const solution=routes[room.id]??'';
 return {...room,solution,par:[...solution].filter(c=>isTilt(keyActions[c])).length};
});



