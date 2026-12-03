(function(){
'use strict';
const canvas=document.createElement('canvas');canvas.id='starGreeting';canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';document.body.appendChild(canvas);
const ctx=canvas.getContext('2d');let points=[],w=0,h=0,elapsed=0,previous=null,anchor=null;
function build(){
 w=innerWidth;h=innerHeight;const d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);
 const mask=document.createElement('canvas');mask.width=1600;mask.height=650;const c=mask.getContext('2d');c.font='italic 235px "Snell Roundhand","Apple Chancery",Georgia,serif';c.textAlign='center';c.strokeStyle='white';c.lineWidth=2.7;c.strokeText('Merry',800,250);c.strokeText('Christmas',800,525);
 const pixels=c.getImageData(0,0,1600,650).data;points=[];
 for(let y=0;y<650;y+=3)for(let x=0;x<1600;x+=3)if(pixels[(y*1600+x)*4+3]>90){let phase=x*12.9898+y*78.233,jitter=Math.sin(phase);points.push({x:x+jitter*.6,y:y+Math.cos(phase)*.6,phase,r:.48+(Math.abs(jitter))*.32});}
}
function world(x,y,z,rot,pitch){const yy=y*Math.cos(pitch)+z*Math.sin(pitch),zz=-y*Math.sin(pitch)+z*Math.cos(pitch);return [x*Math.cos(rot)+zz*Math.sin(rot),yy,-x*Math.sin(rot)+zz*Math.cos(rot)];}
window.resetStarGreeting=function(){elapsed=0;previous=null;anchor=null;};
window.renderStarGreeting=function(s){
 if(w!==innerWidth||h!==innerHeight)build();ctx.clearRect(0,0,w,h);
 const dt=previous===null?0:Math.min(.1,Math.max(0,s.time-previous));previous=s.time;
 if(s.morph<.95)return;
 if(anchor===null)anchor={rot:s.rot,pitch:s.pitch};elapsed+=dt;
 if(elapsed<.4)return;
 const enter=Math.min(1,(elapsed-.4)/1.7),retreat=Math.min(1,Math.max(0,(elapsed-9)/4));
 const depth=3+retreat*5,opacity=enter*(1-retreat*.50),aspect=w/h;
 const halfWidth=Math.min(2.4,aspect*2.35);
 ctx.fillStyle='#e6f4ff';
 for(const p of points){
  const order=(p.y<300?0:.45)+p.x/1600*.55;
  const reveal=Math.max(0,Math.min(1,(enter-order*.65)/.35));if(reveal===0)continue;
  const spread=(1-reveal)*.015;
  const localX=(p.x-800)/800*halfWidth+Math.sin(p.phase)*spread;
  const localY=-(p.y-325)/800*halfWidth+Math.cos(p.phase)*spread;
  const q=world(localX,localY,-depth,anchor.rot,anchor.pitch);
  const x=q[0]*Math.cos(s.rot)-q[2]*Math.sin(s.rot),zz=q[0]*Math.sin(s.rot)+q[2]*Math.cos(s.rot);
  const y=q[1]*Math.cos(s.pitch)-zz*Math.sin(s.pitch),z=q[1]*Math.sin(s.pitch)+zz*Math.cos(s.pitch);
  if(z>-.15)continue;
  const f=1.15*Math.max(.7,Math.min(1.8,s.zoom));
  const sx=w*.5+x/(-z)*f*h*.5,sy=h*.5-y/(-z)*f*h*.5;
  if(sx<0||sx>w||sy<0||sy>h)continue;
  ctx.globalAlpha=(1-retreat*.5)*reveal;ctx.beginPath();ctx.arc(sx,sy,Math.max(.4,p.r*(1-retreat*.2)),0,Math.PI*2);ctx.fill();
 }
 ctx.globalAlpha=1;
 canvas.dataset.stage=retreat===1?'settled':retreat>0?'retreat':enter<1?'forming':'hold';
};
})();
