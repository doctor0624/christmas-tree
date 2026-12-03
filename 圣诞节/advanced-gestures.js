(function(){
window.createAdvancedGestures=function(actions){
 let face=null,faceAt=0,lips=null,held='',since=0,latched=false,path=[],circleAt=-5000,protectUntil=0,lastCandidate=0;
 function hold(name,now){if(held!==name){held=name;since=now;latched=false;}if(!latched&&now-since>750){latched=true;return true;}return false;}
 return {
 async load(){if(face)return;const cdn='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';const mod=await import(cdn+'/vision_bundle.mjs'),fs=await mod.FilesetResolver.forVisionTasks(cdn+'/wasm');face=await mod.FaceLandmarker.createFromOptions(fs,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',delegate:'CPU'},runningMode:'VIDEO',numFaces:1});},
 reset(){held='';latched=false;path=[];lips=null;faceAt=0;protectUntil=0;lastCandidate=0;},
 tick(lm,video,now){
 if(face&&now-faceAt>160){faceAt=now;try{const f=face.detectForVideo(video,now).faceLandmarks?.[0];lips=f?{x:(f[13].x+f[14].x)/2,y:(f[13].y+f[14].y)/2,size:Math.hypot(f[234].x-f[454].x,f[234].y-f[454].y)}:null;}catch(e){lips=null;}}
 if(!lm){path=path.filter(q=>now-q.t<2800);return now<protectUntil;}
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),size=Math.max(.04,dist(lm[0],lm[9]));
 const extended=[8,12,16,20].map((t,i)=>dist(lm[t],lm[0])>dist(lm[[6,10,14,18][i]],lm[0])*1.12);
 const separation=dist(lm[4],lm[8])/size;
 const heart=separation<.52&&dist(lm[4],lm[5])/size<.85&&!extended[1]&&!extended[2]&&!extended[3]&&dist(lm[8],lm[0])>size*.6;
 if(heart&&actions.isSky()){protectUntil=now+1200;lastCandidate=now;actions.status?.('比心 · 保持片刻锁定/解锁');path=[];if(hold('heart',now))actions.lock();return true;}
 const finger=(extended[0]||dist(lm[8],lm[0])>dist(lm[6],lm[0])*1.02)&&!extended[1]&&!extended[2]&&!extended[3];
 if(finger){protectUntil=now+1200;lastCandidate=now;actions.status?.("单食指 · 逆时针画圈可重播");
 const p={x:-(lm[8].x-lm[0].x)/size,y:-(lm[8].y-lm[0].y)/size,t:now};path.push(p);path=path.filter(q=>now-q.t<2800);
 const shush=lips&&now-faceAt<400&&Math.abs(lm[8].x-lips.x)<lips.size*.20&&lm[8].y<lips.y+lips.size*.12&&lm[6].y>lips.y-lips.size*.25&&Math.abs(lm[8].x-lm[6].x)<size*.35;
 const recent=path.filter(q=>now-q.t<750),motion=recent.length?Math.hypot(p.x-recent[0].x,p.y-recent[0].y):0;
 if(shush&&motion<.035){if(hold('shush',now))actions.mute();return true;}
 held='';
 if(path.length>9&&now-circleAt>2800){let xs=path.map(q=>q.x),ys=path.map(q=>q.y),cx=(Math.max(...xs)+Math.min(...xs))/2,cy=(Math.max(...ys)+Math.min(...ys))/2,rx=Math.max(...xs)-Math.min(...xs),ry=Math.max(...ys)-Math.min(...ys),sum=0;for(let i=1;i<path.length;i++){let a=Math.atan2(path[i-1].y-cy,path[i-1].x-cx),b=Math.atan2(path[i].y-cy,path[i].x-cx);sum+=Math.atan2(Math.sin(b-a),Math.cos(b-a));}if(rx>.28&&ry>.28&&rx/ry>.45&&rx/ry<2.2&&sum>4.8&&Math.hypot(p.x-path[0].x,p.y-path[0].y)<Math.max(rx,ry)*.65){circleAt=now;path=[];actions.replay();}}
 return true;
 }
 if(now-lastCandidate>400){held='';latched=false;}path=path.filter(q=>now-q.t<2800);return now<protectUntil;
 }
 };
};
})();
