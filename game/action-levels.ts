import type {ActionRoom, Beam, Platform} from './action-rules';

const lift:Platform={x:278,y:365,w:140,h:18,motion:{axis:'x',range:76,period:3.8}};
const press:Platform={x:565,y:135,w:70,h:130,motion:{axis:'y',range:77,period:2.9},crush:true};
const beam:Beam={x:445,y:84,length:274,range:105,period:2.7,duty:.58,axis:'x'};
export const actionRooms:ActionRoom[]=[
 {id:'transfer',name:'Slipstream',brief:'Ride the transfer lift, then cross beneath the rotor and climb the far rail.',start:[80,468],exit:[828,12],cores:[[280,468],[550,395],[828,260]],bonus:[700,395],
  platforms:[lift,{x:478,y:265,w:128,h:18,motion:{axis:'y',range:60,period:3.1}}],blades:[{at:[460,240],radius:94,speed:2.7}],par:270,route:[[0,'right'],[50,'up'],[94,'right'],[194,'up']]},
 {id:'glasswalk',name:'Glasswalk',brief:'Use the cracked catch to line up your exit before it gives way.',start:[150,468],exit:[368,12],cores:[[368,280],[368,108]],bonus:[362,465],
  platforms:[{x:380,y:420,w:32,h:60,collapse:25},{x:70,y:110,w:167,h:22},{x:534,y:240,w:102,h:24}],beams:[{x:320,y:25,length:220,range:91,period:2.4,duty:.23,axis:'x',phase:.73}],par:215,route:[[0,'right'],[47,'up']]},
 {id:'crosstalk',name:'Crosstalk',brief:'Cross the live scan grid, then climb past the cycling press.',start:[828,468],exit:[12,12],cores:[[600,468],[12,220],[285,12]],bonus:[520,12],
  platforms:[press,{x:220,y:300,w:200,h:15,motion:{axis:'x',range:60,period:2.6}}],beams:[{...beam,length:320,duty:.32,phase:.65},{x:35,y:110,length:640,range:45,period:2.2,duty:.45,axis:'y'}],par:390,route:[[0,'left'],[121,'up'],[195,'right'],[269,'left']]},
 {id:'breach',name:'Pressure Breach',brief:'Get above the surge before the failing floor disappears.',start:[12,468],exit:[828,12],cores:[[12,290],[250,12],[670,12]],bonus:[475,12],
  platforms:[{x:0,y:185,w:112,h:24,collapse:28},{x:160,y:373,w:240,h:15,collapse:14},{x:500,y:274,w:252,h:18,collapse:22},press],blades:[{at:[390,225],radius:112,speed:3}],limit:6.1,surge:1.3,par:320,route:[[0,'up'],[140,'right']]},
 {id:'whiteout',name:'Whiteout Run',brief:'Recover both cores before the containment wave reaches the rail.',start:[828,468],exit:[12,12],cores:[[828,270],[315,12]],bonus:[485,12],
  platforms:[{x:694,y:220,w:146,h:24,collapse:31},{x:210,y:215,w:245,h:18,motion:{axis:'y',range:70,period:3.4},collapse:27},press],beams:[{x:405,y:42,length:341,range:160,period:2.2,duty:.54,axis:'x'},{x:194,y:170,length:387,range:45,period:2.3,duty:.56,axis:'y'}],limit:6.7,surge:1.7,par:333,route:[[0,'up'],[145,'left']]},
 {id:'oracle',name:'The Lenskeeper',intro:'RECEIVER ARRAY ONLINE',brief:'Steer its discharge into two receiver sockets, then dock beneath the lens.',start:[12,468],exit:[12,468],bonus:[90,395],platforms:[{x:330,y:174,w:154,h:22},lift],
  stages:[{name:'Redirect the first discharge',orb:[572,450],goal:[832,450],limit:4.8,beams:[beam]},{name:'Reverse the exposed lens',orb:[760,92],goal:[760,8],limit:3.8,blades:[{at:[390,214],radius:121,speed:3.6}]}],
  limit:11,par:440,route:[[0,'right'],[64,'up'],[150,'left'],[267,'down']]},
 {id:'warden',name:'The Bastion',intro:'INTERLOCKS ARMED',brief:'Trip the lower interlock, outrun the moving press, then breach the exposed socket.',start:[12,468],exit:[12,12],bonus:[220,12],
  platforms:[press,{x:285,y:370,w:235,h:16,collapse:20},lift],stages:[
   {name:'Trip the lower interlock',goal:[365,468],limit:3.2,blades:[{at:[390,219],radius:115,speed:2.9}]},
   {name:'Trip the upper interlock',goal:[828,187],limit:3.8,beams:[{x:707,y:75,length:300,range:50,period:2.2,duty:.55,axis:'x'}]},
   {name:'Strike the exposed socket',goal:[420,12],limit:2.4,blades:[{at:[685,175],radius:90,speed:3.8}]}],
  limit:9,par:395,route:[[0,'right'],[121,'up'],[196,'left']]},
 {id:'heart',name:'The Fracture Heart',intro:'CONTAINMENT FAILING',brief:'Open the coolant latch, divert its unstable core, and flee the collapse.',start:[828,468],exit:[828,12],bonus:[550,12],
  platforms:[{x:440,y:280,w:160,h:30,collapse:13},press,{x:75,y:236,w:135,h:22,collapse:30}],
  stages:[{name:'Coolant latch',goal:[550,468],limit:3.1,blades:[{at:[506,340],radius:66,speed:3.4}]},
   {name:'Redirect the unstable core',orb:[170,170],goal:[8,170],limit:3.5,beams:[{...beam,duty:.4}]},
   {name:'Break the ceiling relay',goal:[285,12],limit:4.5,blades:[{at:[325,185],radius:112,speed:5}]}],
  limit:8.4,surge:2.8,par:400,route:[[0,'left'],[121,'up'],[197,'right']]},
 {id:'vault',name:'Residual Vault',brief:'A hidden chamber with a narrow battery rail and a final containment sweep.',start:[12,468],exit:[828,12],cores:[[290,468],[828,260]],bonus:[646,468],
  platforms:[{x:200,y:352,w:190,h:16,collapse:9},press],beams:[{x:523,y:37,length:440,range:60,period:2.6,duty:.34,axis:'x',phase:.14}],limit:6,par:290,route:[[0,'right'],[125,'up']],secret:true},
 {id:'dark-relay',name:'Dark Relay',brief:'Trace the entire perimeter while the two rotors sweep the shortcut.',start:[420,468],exit:[828,468],cores:[[420,215],[138,12],[12,240]],bonus:[555,468],
  platforms:[{x:240,y:320,w:142,h:17,motion:{axis:'y',range:72,period:2.5}},{x:615,y:260,w:140,h:20,collapse:12},press],
  blades:[{at:[604,100],radius:80,speed:4.35},{at:[199,249],radius:129,speed:2.9}],
  beams:[{x:250,y:100,length:300,range:40,period:2.1,duty:.7,axis:'x'}],limit:8.2,par:425,route:[[0,'up'],[78,'left'],[147,'down'],[229,'right']],secret:true}
];


