import {directions,initialState,isTilt,tilt,type Action,type Level,type State} from './rules';

export function solve(level:Level,{requireBonus=false,maxStates=100000}:{requireBonus?:boolean;maxStates?:number}={}){
 const actions:Action[]=[...directions,...(level.anchor===undefined?[]:['anchor' as const]),...(level.echo?['echo' as const]:[])];
 const signature=(s:State)=> JSON.stringify([s.actors,s.gravity,s.cores,requireBonus?s.bonuses:0,s.keys,s.cells,s.circuits,s.energy,s.anchored,s.fractured,s.moves%(level.pulse?.length??1),s.route,s.echoArmed,s.echoActivated]);
 const first=initialState(level);
 const queue=[{state:first,route:[] as Action[],cost:0}];
 const seen=new Map([[signature(first),0]]);
 // Free anchor toggles are explored at the current paid depth.
 for(let cursor=0;cursor<queue.length&&cursor<maxStates;cursor++){
  const {state,route,cost}=queue[cursor];
  if(state.outcome==='complete')return {route,moves:state.moves,visited:cursor};
  for(const action of actions){
   const candidate=tilt(level,state,action);
   if(!candidate)continue;
   const s=candidate.state;
   if(s.outcome==='hazard'||s.outcome==='spent'||(s.outcome==='complete'&&requireBonus&&s.bonuses!==(1<<(level.bonuses?.length??0))-1))continue;
   const k=signature(s)+(s.outcome==='complete'?'!':'');
   const nextCost=cost+Number(isTilt(action));
   if((seen.get(k)??Infinity)<=nextCost)continue;
   seen.set(k,nextCost);
   const next={state:s,route:[...route,action],cost:nextCost};
   if(!isTilt(action))queue.splice(cursor+1,0,next);
   else queue.push(next);
  }
 }
 return null;
}
