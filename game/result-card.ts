interface Card {name:string;time:string;stars:number;shifts:number;challenge:string}
export function downloadResult(card:Card){
 const canvas=document.createElement('canvas');
 canvas.width=1200;canvas.height=630;
 const c=canvas.getContext('2d');
 if(!c)return;
 const gradient=c.createLinearGradient(0,0,1200,630);
 gradient.addColorStop(0,'#0b121f');gradient.addColorStop(1,'#2b173e');
 c.fillStyle=gradient;c.fillRect(0,0,1200,630);
 c.strokeStyle='#344363';c.lineWidth=1;
 for(let x=44;x<1200;x+=43){c.beginPath();c.moveTo(x,0);c.lineTo(x,630);c.stroke()}
 for(let y=24;y<630;y+=43){c.beginPath();c.moveTo(0,y);c.lineTo(1200,y);c.stroke()}
 c.strokeStyle='#78d9dc';c.lineWidth=2;c.strokeRect(36,36,1128,558);
 c.fillStyle='#8df3e5';c.font='italic bold 104px Arial';c.fillText('GRAVIX',78,177);
 c.fillStyle='#b9cce3';c.font='22px monospace';c.fillText('GRAVITY PROTOCOL',86,223);
 c.fillStyle='#f7f9ff';c.font='bold 56px Arial';c.fillText(card.name,83,348,1030);
 c.fillStyle='#ffda96';c.font='bold 34px Arial';c.fillText(card.stars+' / 3 stars  ·  '+card.time+'  ·  '+card.shifts+' shifts',85,438,1030);
 c.fillStyle='#aebfda';c.font='20px monospace';c.fillText(card.challenge,85,540,1010);
 canvas.toBlob(blob=>{
  if(!blob)return;
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='gravix-result.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 },'image/png');
}
