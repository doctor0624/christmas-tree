(function(root){
const clamp=x=>Math.max(0,Math.min(1,x));
function progress(t,reduced){return reduced?1:clamp((t-2)/6.5)}
function ribbon(u){const r=Math.pow(1-u,.92),a=u*Math.PI*15;return [Math.cos(a)*r,(u-.5)*2+.04*Math.pow(u,12),Math.sin(a)*r]}
function flow(t){const phase=Math.max(0,t-8.5)%23;const pulse=phase<14?0:phase<14.6?(phase-14)/.6:phase<19.6?1:phase<20.8?1-(phase-19.6)/1.2:0;return {head:Math.min(1.2,phase/14),active:phase<20.8,pulse};}
function intro(t){
 const k=[[0,0,-.93,0],[.32,-.05,-.94,0],[.72,-.34,-.6,.1],[1.08,.12,-.94,-.02],[1.48,.36,-.61,.12],[1.78,.13,-.94,.04],[2,1,-1,0]];
 if(t>=2)return ribbon(progress(t));
 for(let i=1;i<k.length;i++)if(t<=k[i][0]){
  const a=k[i-1],b=k[i],before=k[Math.max(0,i-2)],after=k[Math.min(k.length-1,i+1)],dt=b[0]-a[0],f=clamp((t-a[0])/dt);
  return a.slice(1).map((v,j)=>{let m0=(b[j+1]-before[j+1])/(b[0]-before[0]),m1=(after[j+1]-a[j+1])/(after[0]-a[0]);
   if(i===k.length-1)m1=(ribbon(.0001)[j]-ribbon(0)[j])/.00065;
   return (2*f*f*f-3*f*f+1)*v+(f*f*f-2*f*f+f)*dt*m0+(-2*f*f*f+3*f*f)*b[j+1]+(f*f*f-f*f)*dt*m1;
  });
 }
 return k[0].slice(1);
}
root.TreeMath={progress,ribbon,flow,intro};
if(typeof module!=='undefined')module.exports=root.TreeMath;
})(typeof window==='undefined'?globalThis:window);
