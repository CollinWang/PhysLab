// SI units. Positive x right, positive y down. Each rail uses arc length s.
export const D=Math.PI/180, H=1/240, clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
const {sin,cos,abs,sqrt,sign,hypot}=Math
export const kinds={incline:'斜面',flat:'水平面',belt:'传送带',spring:'接触弹簧',arc:'圆弧',stop:'挡板',block:'物块',ball:'小球',cart:'小车',board:'木板',ground:'地面',ramp:'斜台',wall:'墙壁'}
export function rail(type,p={}){
 return {type,x:0,y:0,L:({incline:3.6,flat:1,belt:4,spring:1.5,arc:2,stop:.5})[type],a:type==='incline'||type==='arc'?30:0,k:100,belt:type==='belt'?2:0,mu:type==='belt'?.25:0,us:type==='belt'?.35:0,e:1,...p}
}
export const tangent=(r,s)=>r.a*D+(r.type==='arc'?((r.end||0)-r.a)*D*s/r.L:0)
export function point(r,s=0){
 let a=r.a*D,b=tangent(r,s),d=b-a
 return abs(d)<1e-9?[r.x+s*cos(a),r.y+s*sin(a)]:[r.x+s*(sin(b)-sin(a))/d,r.y+s*(cos(a)-cos(b))/d]
}
export const end=r=>point(r,r.L)
export function near(rs,i,dir){
 let p=dir>0?end(rs[i]):point(rs[i])
 return rs.findIndex((r,j)=>{let q=dir>0?point(r):end(r);return i!==j&&hypot(p[0]-q[0],p[1]-q[1])<1e-5})
}
export function join(r,prev){[r.x,r.y]=end(prev);return r}
export function chain(name,rs,opts={}){
 rs.slice(1).forEach((r,i)=>join(r,rs[i]))
 return {mode:'rail',name,rs,g:10,m:1,i:0,s:0,v:0,loss:false,ball:false,...opts}
}
const slope=()=>rail('incline'),belt=()=>rail('belt'),flat=(L=1,p={})=>rail('flat',{L,...p}),spring=()=>rail('spring')
export function lessons(){
 let flight=chain('飞出台面',[slope(),flat(2),flat(8,{mu:.3,us:.4})])
 flight.rs[2].y+=2
 return [
 chain('斜面与弹簧往返',[slope(),belt(),flat(),spring()]),
 chain('斜面接水平面',[slope(),flat(7)]),
 chain('追上传送带',[slope(),rail('belt',{L:9}),flat(2)]),
 chain('弹簧反推上坡',[slope(),rail('belt',{belt:-2,L:2}),flat(),spring()],{i:3,s:.8}),
 chain('分段摩擦',[flat(2),flat(3,{mu:.2,us:.3}),flat(4,{mu:.5,us:.6})],{v:6}),
 flight,
 chain('圆弧平滑过渡',[slope(),rail('arc'),flat(5)],{ball:true}),
 chain('弹簧压缩与分离',[flat(3),spring()],{v:4}),
 chain('串联传送带',[rail('belt',{L:3,belt:4}),rail('belt',{L:4,belt:1}),flat(2)],{v:2}),
 chain('挡板反弹',[flat(4),rail('stop',{e:.7})],{v:3}),
 chain('静摩擦临界',[rail('incline',{a:20,mu:.3,us:.4}),flat(3)])
 ]
}
export function start(c){
 let b={i:c.i,s:c.s,v:c.v,t:0,Q:0,drive:0,impact:0,events:[],air:false,done:false}
 let [x,y]=point(c.rs[b.i],b.s);b.x0=x;b.y0=Math.max(...c.rs.flatMap(q=>[q.y,end(q)[1]]))
 b.E0=sample(c,b).E
 return b
}
function forces(c,i,s,v){
 let r=c.rs[i],a=tangent(r,s),g=c.g,m=c.m
 let N=m*(g*cos(a)-(r.type==='arc'?(r.end||0)-r.a:0)*D/r.L*v*v)
 let S=r.type==='spring'?-r.k*s:0,P=m*g*sin(a)+S,u=v-r.belt
 let stuck=abs(u)<1e-9&&abs(P)<=r.us*N+1e-9
 let f=stuck?-P:-r.mu*Math.max(0,N)*(abs(u)>1e-9?sign(u):sign(P))
 return {a,N,S,f,acc:(P+f)/m,stuck}
}
export function sample(c,b){
 let {i,s,v,t,Q,drive,impact}=b,r=c.rs[i]
 let [x,y]=b.air?[b.x,b.y]:point(r,s)
 let z=b.air?{a:0,N:0,S:0,f:0,acc:c.g}:forces(c,i,s,v)
 let vx=b.air?b.vx:v*cos(z.a),vy=b.air?b.vy:v*sin(z.a)
 let K=.5*c.m*(vx*vx+vy*vy),U=-c.m*c.g*(y-b.y0),V=!b.air&&r.type==='spring'?.5*r.k*s*s:0,E=K+U+V
 return {...z,t,i,x,y,s,v:b.air?hypot(vx,vy):v,vx,vy,K,U,V,E,Q,drive,impact,error:E+Q+impact-drive-(b.E0??E),air:b.air}
}
function note(c,b,name){
 let z=sample(c,b)
 b.events.push({t:b.t,name,v:z.v,s:b.s,i:b.i,K:z.K,Q:b.Q})
}
function leave(c,b){
 let z=sample(c,b)
 Object.assign(b,{air:true,x:z.x,y:z.y,vx:z.vx,vy:z.vy})
 note(c,b,'离开轨道')
}
// First root of a signed distance, counting only motion through a face.
function root(x,v,a,d){
 let vs=v*v-2*a*x
 if(vs<0)return Infinity
 let t=abs(a)<1e-11?(v*d>0?-x/v:Infinity):(-v+d*sqrt(vs))/a
 return t>=-1e-10&&d*(v+a*t)>1e-9?Math.max(t,0):Infinity
}
function flight(c,b,h){
 let t=h,id=-1,s
 c.rs.forEach((r,i)=>{
  if(['arc','spring','stop'].includes(r.type))return
  let a=r.a*D,C=cos(a),S=sin(a)
  let u=root((b.y-r.y)*C-(b.x-r.x)*S,b.vy*C-b.vx*S,c.g*C,1)
  if(u>t||u<1e-10)return
  let k=(b.x-r.x+b.vx*u)*C+(b.y-r.y+b.vy*u+.5*c.g*u*u)*S
  if(k>=0&&k<=r.L){t=u;s=k;id=i}
 })
 b.x+=b.vx*t;b.y+=b.vy*t+c.g*t*t/2;b.vy+=c.g*t;b.t+=t
 if(id>=0){
  let a=c.rs[id].a*D
  b.i=id;b.s=s;b.v=b.vx*cos(a)+b.vy*sin(a);b.air=false
  b.impact+=.5*c.m*(b.vx*sin(a)-b.vy*cos(a))**2
  note(c,b,'落到'+kinds[c.rs[id].type])
 }else if(b.y>80){b.done=true;note(c,b,'超出演示范围')}
 return t
}
function transfer(c,b,d){
 let r=c.rs[b.i],j=near(c.rs,b.i,d),next=c.rs[j]
 if(!next){leave(c,b);return}
 if(next.type==='stop'){
  b.impact+=.5*c.m*b.v*b.v*(1-next.e**2);b.v*=-next.e
  note(c,b,'撞击挡板');if(!next.e)b.done=true;return
 }
 if(next.type==='spring'&&d<0){b.done=true;note(c,b,'弹簧背面不可通行');return}
 if(c.loss){
  let da=tangent(next,d>0?0:next.L)-tangent(r,b.s)
  let v=b.v*Math.max(0,cos(da));b.impact+=c.m*(b.v**2-v*v)/2;b.v=v
 }
 b.i=j;b.s=d>0?0:next.L
 note(c,b,next.type==='spring'?'接触弹簧':r.type==='spring'?'弹簧分离':'进入'+kinds[next.type])
}
export function tick(c,b,h=H,toEvent=false){
 let count=b.events.length
 let left=h,n=0
 while(left>1e-11&&!b.done&&n++<24){
  if(toEvent&&b.events.length!==count)return
  if(b.air){left-=flight(c,b,left);continue}
  let r=c.rs[b.i],{acc:a,f,N,stuck}=forces(c,b.i,b.s,b.v),v=b.v,t=left,hit=0
  if(N< -1e-8){leave(c,b);continue}
  if(r.type==='spring'){
   let w=sqrt(r.k/c.m),phase=Math.atan2(w*b.s,v)
   if(v===0&&b.s===0){b.t+=left;return}
   let peak=v>1e-9,lim=((peak?Math.PI/2:Math.PI)-phase)/w,amp=hypot(b.s,v/w)
   let bottom=peak&&amp>r.L
   if(bottom)lim=(Math.asin(r.L/amp)-phase)/w
   t=clamp(lim,0,t)
   b.v=v*cos(w*t)-w*b.s*sin(w*t);b.s=b.s*cos(w*t)+v*sin(w*t)/w
   b.t+=t;left-=t
   if(t>=lim-1e-11){
    if(bottom){b.done=true;note(c,b,'压缩行程不足');return}
    if(peak){b.v=0;note(c,b,'最大压缩')}
    else {b.s=0;transfer(c,b,-1)}
   }
   continue
  }
  function event(u,k){if(u>=0&&u<=t+1e-12){t=Math.min(t,u);hit=k}}
  if(abs(v)<1e-10&&((b.s<=1e-10&&a<0)||(b.s>=r.L-1e-10&&a>0))){
   transfer(c,b,a>0?1:-1);if(b.events.length-count>=8){b.done=true;note(c,b,'接头两侧反向驱动');return}
   continue
  }
  if(!stuck&&abs(a)>1e-10){
   if(v*a<0)event(-v/a,3)
   if((v-r.belt)*a<0)event((r.belt-v)/a,2)
  }
  event(root(b.s,v,a,-1),-1);event(root(b.s-r.L,v,a,1),1)
  let ds=v*t+a*t*t/2
  b.s+=ds;b.v+=a*t
  if(r.type==='arc'&&r.mu===0){
   let y=point(r,b.s)[1],y0=point(r,b.s-ds)[1]
   b.v=sign(b.v)*sqrt(Math.max(0,v*v+2*c.g*(y-y0)))
  }
  b.Q+=abs(f*(ds-r.belt*t));b.drive+=f*r.belt*t;b.t+=t;left-=t
  if(abs(hit)===1){b.s=hit>0?r.L:0;transfer(c,b,hit)}
  else if(hit===2||hit===3){
   b.v=hit===2?r.belt:0
   note(c,b,b.v===0?'速度为零':'达到带速')
  }
 }
 if(n>=24){b.done=true;note(c,b,'请检查接头方向')}
}
