(function(){
'use strict';
const canvas=document.createElement('canvas');canvas.id='treeGL';document.body.appendChild(canvas);
const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true,powerPreference:'high-performance'});
if(!gl){document.getElementById('renderNotice').hidden=false;return;}
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
const program=gl.createProgram();
gl.attachShader(program,shader(gl.VERTEX_SHADER,`
precision highp float;
attribute float particleId;
attribute vec3 pos;attribute vec3 scatter;attribute vec3 detail;
uniform mediump float kind;
uniform float time,progress,morph,rot,pitch,zoom,aspect,scale,dpr,reflect,flowHead,flowActive,starPulse,flashA,flashB,flashLevel;
varying mediump float alpha;varying mediump float tint;varying mediump float flare;
void main(){
float m=morph*morph*(3.-2.*morph);
vec3 p=mix(pos,scatter,m);
p.x+=sin(m*3.14159)*sin(detail.z+time*.3)*.24;
p.z+=sin(m*3.14159)*cos(detail.z+time*.3)*.24;
if(kind>2.5&&kind<3.5){p.y=mod(pos.y-time*.10+2.,4.)-2.;}
float width=mix(aspect>1.2?.91:.73,.73,m);p.x*=width;p.z*=width;
p.x+=sin(time*.7+detail.z)*.009*morph;
p.y+=sin(time*.4+detail.z)*.012;
float x=p.x*cos(rot)-p.z*sin(rot),z=p.x*sin(rot)+p.z*cos(rot);
float y=p.y*cos(pitch)-z*sin(pitch);z=p.y*sin(pitch)+z*cos(pitch);
float perspective=3.8/(3.8+z);
vec2 screen=vec2(x/aspect,y)*scale*perspective*zoom;
screen.y+=.03;
if(reflect>0.5){float base=.03-scale*zoom;screen.y=base-(screen.y-base)*.24;screen.x+=sin(screen.y*170.+time)*.008;}
float facing=1.;
if(morph>.001&&((kind<6.5&&!(kind>2.5&&kind<3.5))||kind>8.5)){
 float sx=scatter.x*cos(rot)-scatter.z*sin(rot),sz=scatter.x*sin(rot)+scatter.z*cos(rot);
 float sy=scatter.y*cos(pitch)-sz*sin(pitch);sz=scatter.y*sin(pitch)+sz*cos(pitch);
 float depth=max(.05,-sz);vec2 sky=vec2(sx/aspect,sy)/depth*1.1*clamp(zoom,.85,1.5);
 screen=mix(screen,clamp(sky,vec2(-4.),vec2(4.)),kind>8.5?1.:m);
 facing=mix(1.,smoothstep(.1,.7,-sz),m);
}
if(kind>2.5&&kind<3.5){
 float speed=.035+detail.z*.014;
 screen.x=pos.x+sin(time*.35+detail.z*7.)*.045;
 screen.y=1.1-mod((1.1-pos.y)+time*speed,2.2);
}
gl_Position=vec4(screen,0.,1.);
float visible=smoothstep(detail.x,detail.x+.045,progress)*step(.001,progress);
if(progress>.999)visible=1.;
if((kind>1.5&&kind<3.5)||kind>6.5)visible=1.;
alpha=visible*mix(.8+.12*sin(detail.z+time*.4),.14,morph);
float selected=max(1.-step(.0001,abs(particleId-flashA)),1.-step(.0001,abs(particleId-flashB)));
if(kind<.5)alpha+=visible*morph*selected*flashLevel*2.;

if(kind>.5&&kind<1.5){float behind=flowHead-detail.x;float tail=step(0.,behind)*exp(-behind*17.)*flowActive;alpha=visible*mix(.16+.84*tail,.14,morph);}
if((kind>1.5&&kind<2.5)||(kind>6.5&&kind<8.5))alpha*= (1.-morph)*(1.+starPulse*.8);

alpha*=facing;
if(reflect>.5)alpha*=.035*(1.-morph)*smoothstep(-1.,-.65,screen.y);
if(kind>3.5&&kind<6.5){alpha*=kind>5.5?1.1:.72;if(progress<1.)alpha*=smoothstep(detail.x+.03,detail.x+.10,progress);}
if(kind>7.5&&kind<8.5)alpha*=detail.y/7.;
if(kind>8.5)alpha=.12*morph*facing;
if(kind>2.5&&kind<3.5)alpha=(.3+detail.z*.1)*(1.-morph*.4);
tint=detail.z;flare=kind<.5?selected*flashLevel*morph:0.;
gl_PointSize=(kind>2.5&&kind<3.5?detail.y:(kind>1.5&&kind<2.5?76.:detail.y))*dpr*min(1.7,perspective)*sqrt(zoom);
if(kind<.5)gl_PointSize+=selected*flashLevel*morph*24.*dpr;
}`));
gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`
precision mediump float;uniform float kind;uniform float starAngle,starTilt;varying mediump float alpha;varying mediump float tint;varying mediump float flare;
void main(){vec2 p=gl_PointCoord-.5;float r=length(p);float a;
if(kind>1.5&&kind<2.5){
 float crystal=0.;float shade=1.;
 for(int i=0;i<10;i++){
  float j=float(i);float aa=1.5707963+j*.6283185;float bb=aa+.6283185;
  float ra=mod(j,2.)<.5?.28:.115;float rb=mod(j,2.)<.5?.115:.28;
  vec2 va=vec2(cos(aa),sin(aa))*ra,vb=vec2(cos(bb),sin(bb))*rb;
  vec2 pp=mat2(cos(starAngle),-sin(starAngle),sin(starAngle),cos(starAngle))*vec2(p.x/max(.65,starTilt),-p.y);float det=va.x*vb.y-va.y*vb.x;
  float u=(pp.x*vb.y-pp.y*vb.x)/det,v=(va.x*pp.y-va.y*pp.x)/det;
  if(u>=0.&&v>=0.&&u+v<=1.){crystal=1.;shade=.62+.30*mod(j+floor(starAngle*2.),2.);}
 }
 float rays=exp(-abs(p.x)*45.)*exp(-abs(p.y)*7.)+exp(-abs(p.y)*45.)*exp(-abs(p.x)*7.);a=crystal*shade+exp(-r*16.)*.18+rays*.20;}else{float core=exp(-r*r*20.)*(1.-smoothstep(.2,.5,r));a=mix(core,exp(-r*r*700.)*.35,flare);}
vec3 c=vec3(.72,.88,1.);if(kind>3.5&&kind<4.5)c=vec3(.94,.79,.48);if(kind>4.5&&kind<5.5)c=vec3(.65,.19,.23);
a+=flare*(exp(-abs(p.x)*85.)*exp(-abs(p.y)*10.)+exp(-abs(p.y)*85.)*exp(-abs(p.x)*10.))*.65;gl_FragColor=vec4(c*a*alpha,a*alpha);}`));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
// Full-screen directional sky: every pixel gets a ray, including both poles.
const skyProgram=gl.createProgram();
gl.attachShader(skyProgram,shader(gl.VERTEX_SHADER,`attribute vec2 corner;varying vec2 uv;void main(){uv=corner;gl_Position=vec4(corner,0.,1.);}`));
gl.attachShader(skyProgram,shader(gl.FRAGMENT_SHADER,`
precision highp float;varying vec2 uv;uniform float aspect,rot,pitch,zoom,opacity,skyTime;
float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1)),f.x),f.y),f.z);}
float stars(vec3 d,float density){
 vec3 ad=abs(d);vec2 q;float face;
 if(ad.x>=ad.y&&ad.x>=ad.z){q=d.yz/ad.x;face=sign(d.x);}
 else if(ad.y>=ad.z){q=d.xz/ad.y;face=sign(d.y)*2.;}
 else{q=d.xy/ad.z;face=sign(d.z)*3.;}
 vec2 p=q*density,i=floor(p);float light=0.;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
  vec2 c=i+vec2(float(x),float(y));vec3 key=vec3(c,face);
  vec2 pt=c+vec2(hash(key),hash(key+19.));float dist=length(p-pt);
  light+=exp(-dist*dist*180.)*step(.78,hash(key+47.));
 }return light;
}

void main(){
 vec3 d=normalize(vec3(uv.x*aspect,uv.y,-1.15*clamp(zoom,.7,1.8)));
 d.yz=mat2(cos(pitch),-sin(pitch),sin(pitch),cos(pitch))*d.yz;
 d.xz=mat2(cos(rot),-sin(rot),sin(rot),cos(rot))*d.xz;
 float latitude=abs(dot(d,normalize(vec3(.3,.8,.42))));
 float band=exp(-latitude*latitude*26.);
 float cloud=.55*noise(d*7.)+.30*noise(d*19.)+.15*noise(d*43.);
 float dust=smoothstep(.35,.8,noise(d*28.));
 vec3 color=vec3(.003,.006,.02)+band*cloud*vec3(.085,.11,.23);
 color+=pow(band,2.)*pow(cloud,3.)*vec3(.18,.11,.25);
 color*=1.-band*dust*.35;
 float st=stars(d,48.)*.85+stars(d,115.)*.40;
 color+=st*vec3(.75,.85,1.);
 // One meteor per twelve-second window, with a bright moving head and a tapered tail.
 float event=floor(skyTime/12.);float age=mod(skyTime,12.)-3.;
 for(int meteor=0;meteor<7;meteor++){float index=float(meteor);float count=mod(event,5.)<.5?6.:mod(event,3.)<.5?3.:1.;if(index>=count)continue;float localAge=age-index*.28;
 if(localAge>0.&&localAge<1.3){
  vec2 start=vec2(-.7+hash(vec3(event,index+2.,3))*.8,.45+hash(vec3(event,index+4.,5))*.35);
  vec2 direction=normalize(vec2(1.,-.55));vec2 head=start+direction*localAge*(1.15+index*.1);
  vec2 delta=(uv-head)*vec2(aspect,1.);vec2 dir=normalize(direction*vec2(aspect,1.));
  float along=dot(delta,dir),across=abs(delta.x*dir.y-delta.y*dir.x);
  float tail=exp(-across*850.)*smoothstep(-.65,0.,along)*step(along,0.);
  float core=exp(-dot(delta,delta)*22000.);
  color+=(tail*.75+core*2.)*sin(localAge/1.3*3.14159)*vec3(.7,.85,1.);
 }

 }
 gl_FragColor=vec4(color*opacity,opacity);
}`));
gl.linkProgram(skyProgram);if(!gl.getProgramParameter(skyProgram,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(skyProgram));
const skyQuad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,skyQuad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
function backdrop(s,aspect){
 gl.useProgram(skyProgram);gl.disable(gl.BLEND);gl.bindBuffer(gl.ARRAY_BUFFER,skyQuad);
 const a=gl.getAttribLocation(skyProgram,'corner');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,8,0);
 for(const [k,v] of Object.entries({aspect,rot:s.rot,pitch:s.pitch,zoom:s.zoom,opacity:s.morph,skyTime:s.time}))gl.uniform1f(gl.getUniformLocation(skyProgram,k),v);
 gl.drawArrays(gl.TRIANGLES,0,6);gl.useProgram(program);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
}
const uniforms={};for(const n of ['time','progress','morph','rot','pitch','zoom','aspect','scale','dpr','kind','reflect','flowHead','flowActive','starPulse','flashA','flashB','flashLevel','starAngle','starTilt'])uniforms[n]=gl.getUniformLocation(program,n);
function mesh(data){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);const ids=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,ids);gl.bufferData(gl.ARRAY_BUFFER,Float32Array.from({length:data.length/9},(_,i)=>i),gl.STATIC_DRAW);return {b,ids,n:data.length/9};}
let seed=82;function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
const particles=[],line=[],gold=[],red=[],white=[];
function add(data,x,y,z,u,size){const az=random()*Math.PI*2,yy=random()*2-1,rr=Math.sqrt(1-yy*yy)*5;data.push(x,y,z,Math.cos(az)*rr,yy*5,Math.sin(az)*rr,u,size,random()*6.28);}
// Radial boughs with side shoots and needles; staggered heights avoid horizontal shelves.
for(let layer=0;layer<17;layer++){
 const u=.035+layer*.055,extent=Math.pow(1-u,.86),branches=10+Math.floor((1-u)*6);
 for(let branch=0;branch<branches;branch++){
  const angle=branch/branches*Math.PI*2+layer*2.399,height=(u-.5)*2+(random()-.5)*.065;
  for(let needle=0;needle<65;needle++){
   const v=Math.pow(random(),.7),radius=extent*v;
   const side=(random()-.5)*(.035+.17*v)*(1-u),a=angle+side;
   const yy=height+.12*(1-v)-.12*v*v+(random()-.5)*(.08+.05*v);
   const xx=Math.cos(a)*radius,zz=Math.sin(a)*radius;
   const birth=Math.max(0,Math.min(1,(yy+1)/2+(((a/(Math.PI*2)-(yy+1)/2*7.5)%1+1)%1)*.08));
   add(particles,xx,yy,zz,birth,1.5+random()*1.7);
  }
 }
}
for(let i=0;i<=5400;i++){const u=i/5400,p=TreeMath.ribbon(u);add(line,...p,u,3.4);}
function stroke(data,points,cx,cy,cz,size){for(let j=1;j<points.length;j++){let a=points[j-1],b=points[j];for(let k=0;k<(data===white?6:12);k++){let f=k/(data===white?6:12);add(data,cx+a[0]+(b[0]-a[0])*f,cy+a[1]+(b[1]-a[1])*f,cz,(cy+1)/2,size);}}}
for(let i=0;i<12;i++){
 const u=.12+i*.057+random()*.025,angle=i*2.399+.3,r=Math.pow(1-u,.88)*.84;
 const x=Math.cos(angle)*r,y=(u-.5)*2,z=Math.sin(angle)*r;
 stroke(gold,[[0,.05],[0,.09]],x,y,z,1.8);
 if(i%3===0){
  for(let j=0;j<14;j++){const h=j/13,rr=.015+.028*Math.pow(1-h,2);for(let k=0;k<20;k++){let a=k/20*Math.PI*2;add(gold,x+Math.cos(a)*rr,y+(h-.5)*.085,z+Math.sin(a)*rr,u,2.5);}}
  for(let j=0;j<20;j++){let a=j/20*Math.PI*2;add(gold,x+Math.cos(a)*.043,y-.045,z+Math.sin(a)*.043,u,3);}add(gold,x,y-.052,z,u,4);
 }else if(i%3===1){
  for(let face=0;face<6;face++)for(let j=0;j<9;j++)for(let k=0;k<9;k++){
   let v=[j/8*.07-.035,k/8*.07-.035,(face%2?1:-1)*.035];let q=face<2?v:face<4?[v[2],v[0],v[1]]:[v[0],v[2],v[1]];
   const ribbon=Math.abs(q[0])<.006||Math.abs(q[2])<.006;add(ribbon?gold:red,x+q[0],y+q[1],z+q[2],u,2.5);
  }
  for(let j=0;j<48;j++){let a=j/48*Math.PI*2;add(gold,x+Math.sin(a)*.032,y+.045+Math.abs(Math.sin(a))*.02,z+Math.sin(2*a)*.016,u,2.5);}
 }else {
 for(let depth of [-.006,.006])for(let arm=0;arm<6;arm++){
  const a=arm*Math.PI/3,L=.09;
  stroke(white,[[0,0],[Math.cos(a)*L,Math.sin(a)*L]],x,y,z+depth,3.0);
  for(const f of [.52,.76])for(const side of [-1,1]){
   const bx=Math.cos(a)*L*f,by=Math.sin(a)*L*f,ba=a+side*Math.PI/3;
   stroke(white,[[bx,by],[bx-Math.cos(ba)*.028,by-Math.sin(ba)*.028]],x,y,z+depth,2.6);
  }
 }
 }


}
const ornamentGold=mesh(gold),ornamentRed=mesh(red),ornamentWhite=mesh(white);
const starOutline=[];
// A recognisable five-point crystal outline, in addition to the soft rays.
const vertices=[];for(let i=0;i<=10;i++){let a=Math.PI/2+i*Math.PI/5,rr=i%2?.032:.078;vertices.push([Math.cos(a)*rr,Math.sin(a)*rr]);}
stroke(starOutline,vertices,0,0,0,3.8);const starShape=mesh(starOutline);
const flakes=[];for(let i=0;i<650;i++){let depth=random();flakes.push(random()*2.2-1.1,random()*2.2-1.1,0,0,0,0,0,1.3+depth*4.5,depth);}
const snow=mesh(flakes);
// A complete distant sky surrounds the observer; it never shrinks with the tree.
const farStars=[];for(let i=0;i<18000;i++){
 const yy=1-2*(i+.5)/18000,a=i*2.39996323,rr=Math.sqrt(1-yy*yy);
 farStars.push(0,0,0,Math.cos(a)*rr*5,yy*5,Math.sin(a)*rr*5,0,.8+random()*1.1,random()*6.28);
}
const farSky=mesh(farStars);
const trail=mesh(new Array(180*9).fill(0));
const body=mesh(particles),ribbon=mesh(line),star=mesh([0,1,0,0,1,0,0,1,0]);
function draw(m,kind,reflection){gl.uniform1f(uniforms.kind,kind);gl.uniform1f(uniforms.reflect,reflection);gl.bindBuffer(gl.ARRAY_BUFFER,m.b);for(const [n,offset] of [['pos',0],['scatter',12],['detail',24]]){const loc=gl.getAttribLocation(program,n);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,36,offset);}gl.bindBuffer(gl.ARRAY_BUFFER,m.ids);const id=gl.getAttribLocation(program,"particleId");gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,1,gl.FLOAT,false,4,0);gl.drawArrays(gl.POINTS,0,m.n);}
let flowClock=8.5,lastSceneTime=0;
let previous=0,frameAverage=16.7,dpr=1,nextFlash=0,flashStart=-100,flashA=-10,flashB=-20;
window.renderTree=function(s,reduced){
const w=innerWidth,h=innerHeight;let target=Math.min(devicePixelRatio||1,2);if(frameAverage>30)target=Math.min(target,1.25);
if(canvas.width!==Math.round(w*target)||canvas.height!==Math.round(h*target)){dpr=target;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);gl.viewport(0,0,canvas.width,canvas.height);}
const now=performance.now();if(previous&&now-previous<150)frameAverage=frameAverage*.98+(now-previous)*.02;previous=now;
const progress=TreeMath.progress(s.time,reduced),aspect=w/h,scale=w<900?Math.min(.48,aspect*.87):Math.min(.70,aspect*1.10);
const elapsed=Math.max(0,s.time-lastSceneTime);lastSceneTime=s.time;
if(progress===1&&s.morph<.05)flowClock+=elapsed;
if(s.morph>.1)flowClock=8.5;
let flow=TreeMath.flow(flowClock);
if(progress<1)flow={head:progress,active:true,pulse:0};
if(s.morph>.9&&s.time>nextFlash){flashStart=s.time;flashA=Math.floor(random()*(particles.length/9));flashB=random()<.4?Math.floor(random()*(particles.length/9)):-20;nextFlash=s.time+2.5+random()*3;}
const flashLevel=s.time-flashStart<1.2?Math.sin((s.time-flashStart)/1.2*Math.PI):0;
gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);if(s.morph>.001)backdrop(s,aspect);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
for(const [n,v] of Object.entries({time:s.time,progress,morph:s.morph,rot:s.rot,pitch:s.pitch,zoom:Math.min(s.zoom,2.5),aspect,scale,dpr,flowHead:flow.head,flowActive:flow.active?1:0,starPulse:flow.pulse,flashA,flashB,flashLevel,starAngle:reduced?0:(progress<1?Math.sin(s.time*3)*.32+s.time*.22:Math.sin(s.time*.2)*.04),starTilt:progress<1?.83+.15*Math.cos(s.time*4):1}))gl.uniform1f(uniforms[n],v);
draw(farSky,9,0);draw(body,0,0);draw(ribbon,1,0);draw(ornamentGold,4,0);draw(ornamentRed,5,0);draw(ornamentWhite,6,0);draw(body,0,1);draw(ribbon,1,1);
let p=s.time<2&&!reduced?TreeMath.intro(s.time):TreeMath.ribbon(progress);
if(!reduced&&s.time>.45&&progress<1){
 const data=[];for(let j=0;j<180;j++){const age=j/179,tt=Math.max(0,s.time-age*.48),q=tt<2?TreeMath.intro(tt):TreeMath.ribbon(TreeMath.progress(tt));data.push(...q,...q,0,6*(1-age)+.5,1);}
 gl.bindBuffer(gl.ARRAY_BUFFER,trail.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,new Float32Array(data));draw(trail,8,0);
}
gl.bindBuffer(gl.ARRAY_BUFFER,star.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,new Float32Array([...p,...p,0,1,0]));draw(star,2,0);
const starData=[];for(let i=0;i<starOutline.length;i+=9){starData.push(starOutline[i]+p[0],starOutline[i+1]+p[1],starOutline[i+2]+p[2],starOutline[i+3],starOutline[i+4],starOutline[i+5],0,starOutline[i+7],starOutline[i+8]);}
gl.bindBuffer(gl.ARRAY_BUFFER,starShape.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,new Float32Array(starData));// Solid crystal sprite replaces the fragmented outline.
if(s.snowOn)draw(snow,3,0);
document.body.classList.toggle('sky-active',s.morph>.98);document.body.classList.toggle('tree-enlarged',s.zoom>1.3);if(window.renderStarGreeting)window.renderStarGreeting(s);
document.body.style.setProperty('--sky-dim',String(s.morph));document.body.style.setProperty('--tree-opacity',String(1-s.morph));document.body.classList.toggle('intro-complete',progress===1);
};
})();
