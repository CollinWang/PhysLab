import {point,end,tangent,near,clamp,D} from './mechanics.mjs'
export const $=s=>document.getElementById(s),world=$('world'),ink='#234054',teal='#008679',red='#dc4741',blue='#287bd0',orange='#ca6000',purple='#8255ba'
export const cam={x:0,y:0,k:60,auto:true}
const {sin,cos,abs,min,max}=Math
export const px=([x,y])=>[cam.x+x*cam.k,cam.y+y*cam.k],real=([x,y])=>[(x-cam.x)/cam.k,(y-cam.y)/cam.k]
export const num=v=>abs(v)<.0005?'0.00':v.toFixed(2)
let ctx,W,Y
function init(el){
 W=el.clientWidth;Y=el.clientHeight
 let d=min(devicePixelRatio,2)
 if(el.width!==Math.round(W*d)||el.height!==Math.round(Y*d)){el.width=W*d;el.height=Y*d}
 ctx=el.getContext('2d');ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,W,Y);ctx.lineCap='round';ctx.lineJoin='round'
}
function style(f,c,w=1){
 if(f){ctx.fillStyle=f;ctx.fill()}if(c){ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke()}
}
function path(p,c,w=1,fill,dash=[]){
 ctx.beginPath();p.forEach(([x,y])=>ctx.lineTo(x,y));ctx.setLineDash(dash);style(fill,c,w);ctx.setLineDash([])
}
function rect(x,y,w,h,r,...a){ctx.beginPath();ctx.roundRect(x,y,w,h,r);style(...a)}
function dot(x,y,r,...a){ctx.beginPath();ctx.arc(x,y,r,0,7);style(...a)}
function text(t,x,y,c=ink,size=12,align='center',halo=true){
 ctx.font='600 '+size+'px Arial,"Microsoft YaHei",sans-serif';ctx.textAlign=align;ctx.textBaseline='middle'
 if(halo){ctx.lineWidth=4;ctx.strokeStyle='#f6f9fc';ctx.strokeText(t,x,y)}
 ctx.fillStyle=c;ctx.fillText(t,x,y)
}
export function fit(c){
 let pts=c.rs?c.rs.flatMap(r=>[point(r),end(r)]):c.objects.flatMap(o=>[[o.x-o.w/2,o.y-o.h/2],[o.x+o.w/2,o.y+o.h/2]])
 if(!pts.length)pts=[[0,0]]
 let a=pts.map(p=>p[0]),b=pts.map(p=>p[1]),w=world.clientWidth,h=world.clientHeight
 let k=clamp(min((w-66)/max(6,max(...a)-min(...a)+.5),(h-140)/max(3,max(...b)-min(...b)+1.3)),1,125)
 Object.assign(cam,{k,x:w/2-(max(...a)+min(...a))*k/2,y:h/2+43-(max(...b)+min(...b))*k/2,auto:true})
}
function railDraw(c,r,i,v,sel){
 let k=cam.k,L=r.L*k,[x,y]=px(point(r)),[u,z]=px(end(r)),a=r.a*D
 if(r.type==='incline'||r.type==='arc'){
  let p=Array.from({length:33},(_,j)=>px(point(r,r.L*j/32)))
  if(r.a>0){
   path([...p,[x,z],[x,y]],'#94b1c4',1,'#dbe8f1')
   ctx.save();ctx.clip()
   for(let j=-Y;j<W;j+=12)path([[j,Y],[j+Y,0]],'#bfd4e2')
   ctx.restore()
   if(r.type==='incline'&&L>90){
    let radius=min(38,L*.25)
    ctx.beginPath();ctx.arc(u,z,radius,Math.PI,Math.PI+a);style('#afe4dc',teal)
    text(r.a+'°',u-(radius+20)*cos(a/2),z-(radius+20)*sin(a/2),teal)
   }
  }
  path(p,i===sel?teal:ink,3)
 }
 ctx.save();ctx.translate(x,y);ctx.rotate(a)
 if(r.type==='flat'){rect(0,0,L,11,1,'#cddee8','#567889');path([[0,0],[L,0]],ink,2)}
 if(r.type==='belt'){
  let R=clamp(k*.18,5,14)
  rect(0,0,L,R*2,R,'#244657',ink)
  for(let j=((v.t*r.belt*k)%16+16)%16;j<L;j+=16)path([[j,2],[j,5]],'#7cede0',2)
  for(let j=R;j<=L-R+1;j+=max(2*R,(L-2*R)/max(1,Math.floor(L/(R*3))))){
   dot(j,R,R*.7,'#b8d7df')
   let b=v.t*r.belt*k/R
   path([[j,R],[j+cos(b)*R*.5,R+sin(b)*R*.5]],ink,2)
  }
  if(L>75)text((r.belt>0?'→ ':r.belt<0?'← ':'')+abs(r.belt)+' m/s',L/2,2*R+16,teal)
 }
 if(r.type==='spring'||r.type==='stop'){
  path([[0,0],[L,0]],ink,3)
  let offset=clamp(k*.32,9,23)*(c.ball?1:1.25),X=r.type==='stop'?offset:L+offset
  rect(X,-.95*k,8,.95*k+6,2,'#5f7387',ink)
  if(r.type==='spring'){
   let d=(v.i===i&&!v.air?clamp(v.s*k,0,L):0)+offset;L+=offset
   let p=[[d,-.32*k]]
   for(let j=0;j<=20;j++)p.push([d+(L-d)*(.08+.84*j/20),(-.32+(j%2?.18:-.18))*k])
   path([...p,[L,-.32*k]],purple,2)
   path([[d,0],[d,-.65*k]],purple,3)
   if(L>50)text(r.k+' N/m',L*.74,-k*1.18,purple,11)
  }
 }
 ctx.restore()
 if(i===sel)path([[x,y-6],[u,z-6]],teal,1,null,[4,5])
 for(let d of [-1,1]){
  let [j,q]=d>0?[u,z]:[x,y],on=near(c.rs,i,d)>=0
  dot(j,q,4.2,on?teal:'white',on?'white':'#7c96a9',1.5)
 }
 if(L>50&&r.type!=='belt'&&r.type!=='stop')text(+r.L.toFixed(2)+' m',(x+u)/2,max(y,z)+23,'#55758b',11)
}
function block(x,y,a,w,h,type,sel,tag,fixed=false){
 ctx.save();ctx.translate(x,y);ctx.rotate(a)
 let f=fixed?'#c5dbe7':type==='board'?'#db9963':type==='ball'?'#75b8ee':tag==='B'?'#83d9c9':tag==='C'?'#b2b5f4':'#ffcc7a'
 let edge=fixed?'#55788c':ink
 if(type==='ball')dot(0,0,w/2,f,edge,1.6)
 else{
  rect(-w/2,-h/2,w,h,min(4,h*.15),f,edge,1.4)
  path([[-w*.45,-h*.35],[w*.45,-h*.35]],'#ffffff80',1.5)
  if(type==='cart')for(let s of [-1,1])dot(s*w*.32,h*.29,h*.19,ink,'white')
 }
 if(sel){ctx.setLineDash([4,3]);rect(-w/2-4,-h/2-4,w+8,h+8,6,null,teal,1.6);ctx.setLineDash([])}
 if(!fixed&&h>13)text(tag,0,0,ink,min(15,h*.56),'center',false)
 ctx.restore()
}
function arrow(x,y,a,n,t,c,dash=false){
 if(abs(n)<.0001)return
 if(n<0)a+=Math.PI
 let C=cos(a),S=sin(a),l=clamp(abs(n),24,130),u=x+C*l,v=y+S*l
 path([[x,y],[u,v]],c,2.5,null,dash?[4,4]:[])
 path([[u-9*C-4*S,v-9*S+4*C],[u,v],[u-9*C+4*S,v-9*S-4*C]],c,1.6,c)
 text(t,u+13*C,v+13*S,c,13)
}
export function center(c,v){
 let R=clamp(cam.k*.32,9,23),[x,y]=px([v.x,v.y])
 return [x+R*sin(v.a),y-R*cos(v.a),R]
}
export function paint(c,v,sel,F,track,guide,load){
 init(world)
 let k=cam.k,U=10**Math.floor(Math.log10(90/k))
 if(U*k<19)U*=5;else if(U*k<40)U*=2
 let g=k*U
 $('ruler').style.width=g+'px';$('ruler').textContent=+U.toPrecision(4)+' m'
 if(F.grid)for(let d of [g/4,g]){
  let color=d===g?'#dce8f0':'#edf2f6'
  for(let x=cam.x%d;x<W;x+=d)path([[x,0],[x,Y]],color)
  for(let y=cam.y%d;y<Y;y+=d)path([[0,y],[W,y]],color)
 }
 if(track.length>1)path(track.map(px),teal,1.8,null,[2,5])
 if(c.rs){
  c.rs.forEach((r,i)=>railDraw(c,r,i,v,sel))
  let [x,y,R]=center(c,v),a=v.a
  block(x,y,a,c.ball?2*R:2.5*R,2*R,c.ball?'ball':'block',sel===-1,'A')
  let K=clamp(min(Y*.24,y-55,Y-y-22),35,118)/max(1,c.m*c.g,abs(v.S),abs(v.N),abs(v.f))
  if(F.forces){
   arrow(x,y,Math.PI/2,c.g*c.m*K,'G',red)
   arrow(x,y,a-Math.PI/2,v.N*K,'N',blue)
   arrow(x,y,a,v.f*K,'f',orange);arrow(x,y,a,v.S*K,'Fₛ',purple)
  }
  if(F.parts&&!v.air){arrow(x,y,a,sin(a)*c.g*c.m*K,'G∥',red,true);arrow(x,y,a+Math.PI/2,cos(a)*c.g*c.m*K,'G⊥',red,true)}
  if(F.speed)arrow(x,y,Math.atan2(v.vy,v.vx),Math.hypot(v.vx,v.vy)*13,'v',teal,true)
 }else{
  v.objects.forEach((o,i)=>{
   let b=c.objects[i],[x,y]=px([o.x,o.y])
   block(x,y,o.a,b.w*k,b.h*k,b.type,i===sel,String.fromCharCode(65+i),b.fixed)
  })
  let z=v.objects[sel],o=c.objects[sel]
  if(z&&!o.fixed){
   let [x,y]=px([z.x,z.y])
   if(F.forces){
    arrow(x,y,Math.PI/2,c.g*o.m*4,'G',red);arrow(x,y,0,o.F*4,'F',purple)
    if(load!=null){arrow(x,y,-Math.PI/2,load*4,'N',blue);arrow(x+o.w*k*.32,y-o.h*k*.5,Math.PI/2,(load-o.m*c.g)*4,'P',orange)}
   }
   if(F.speed)arrow(x,y,Math.atan2(z.vy,z.vx),z.v*13,'v',teal,true)
  }
 }
 if(guide){let [x,y]=px(guide);dot(x,y,14,'#00977e25',teal,2);text('吸附',x,y-24,teal)}
}
export function plot(rows,idx,key,events){
 let el=$('graph');if(!el.clientHeight||!rows.length)return
 init(el)
 let vals=rows.map(o=>o[key]||0),T=max(1,rows.at(-1).t),lo=min(0,...vals),hi=max(0,...vals)
 if(hi-lo<.001)hi=lo+1
 let X=t=>48+t/T*(W-75),y=v=>12+(hi-v)/(hi-lo)*(Y-36)
 events.slice(0,60).forEach((e,i)=>{let x=X(e.t);if(i%2===0)rect(x,8,X(events[i+1]?.t??T)-x,Y-30,0,'#f0f8fa');path([[x,9],[x,Y-23]],'#94aeba',1,null,[3,3])})
 for(let i=0;i<=2;i++){let v=lo+(hi-lo)*i/2;path([[48,y(v)],[W-27,y(v)]],'#dce7ed');text(num(v),40,y(v),'#5b7487',11,'right',false)}
 for(let i=0;i<=4;i++)text(+((i*T/4).toFixed(2))+'',X(T*i/4),Y-8,'#647f90',11,'center',false)
 text('s',W-7,Y-8)
 path(rows.map((r,i)=>[X(r.t),y(vals[i])]),teal,2.3)
 let x=X(rows[idx].t);path([[x,7],[x,Y-23]],'#419d95',1);dot(x,y(vals[idx]),4,teal,'white')
}
