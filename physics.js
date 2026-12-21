// SI units. x right, y up. Positive track coordinate points right.
const rad=Math.PI/180, dt=1/240, abs=Math.abs, sign=Math.sign, clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
function track(a=30,p={}){
 return {kind:'track',x:-3.46,y:0,L:8,a,belt:0,board:0,...p}
}
function block(p={}){
 return {kind:'block',rail:0,s:3.1,v:0,m:2,us:.4,uk:.3,F:0,angle:0,k:0,l:3,c:0,rope:0,n:0,M:1,x:0,y:4,vy:0,...p}
}
const models=[
 ['粗糙斜面','观察重力分解和摩擦方向',30,{}],
 ['光滑斜面','验证 a = g sin θ',30,{uk:0,us:0}],
 ['静摩擦临界','逐步增大斜面倾角',18,{}],
 ['沿斜面上抛','观察滑动摩擦反向',30,{s:5,v:-5}],
 ['水平拉动','改变拉力，寻找启动条件',0,{F:10,s:1}],
 ['斜向上拉','观察支持力如何变化',0,{F:12,angle:35,s:1}],
 ['水平传送带','测量达到带速所需时间',0,{s:.6},{belt:3}],
 ['倾斜传送带','比较带速与物块速度',16,{s:6},{belt:-2}],
 ['弹簧振子','观察回复力与周期',0,{k:16,l:4,s:6,us:0,uk:0}],
 ['阻尼振动','观察振幅衰减',0,{k:16,l:4,s:6,us:0,uk:0,c:1.6}],
 ['定滑轮连接体','比较两物体加速度',0,{n:1,s:1,M:1},{y:3}],
 ['动滑轮','观察 2∶1 位移关系',0,{n:2,s:1,M:3},{y:3}],
 ['滑轮组','改变承重绳段数',0,{n:4,s:1,M:6},{y:3}],
 ['自由落体','验证下落高度与时间',0,{rail:-1,y:5,x:0}],
 ['平抛运动','比较水平和竖直分运动',0,{rail:-1,x:-3,y:4,v:5,kind:'ball'}],
 ['板块模型','光滑地面上的动量交换',0,{v:4,s:1},{board:3}],
 ['匀速直线运动','光滑水平面上的运动',0,{v:1,s:.5,uk:0,us:0}],
 ['斜面连接体','观察张力对下滑的影响',20,{n:1,s:1},{y:3}],
 ['轻绳限位','观察松绳绷紧及约束力',30,{rope:4,s:2}],
 ['竖墙摩擦','改变水平压力，观察摩擦力',90,{F:60,angle:-90,s:3}]
]
function preset(i=0){
 if(i<0)return {name:'自由搭建',g:10,items:[]}
 let [name,,a,b,p]=models[i],r=track(a,p);r.x=-r.L*Math.cos(a*rad)/2-(b.n?1:0)
 return {name,g:10,items:[r,block(b)]}
}
function point(r,s){return [r.x+s*Math.cos(r.a*rad),r.y+(r.L-s)*Math.sin(r.a*rad)]}
function pos(o,list){return o.kind==='track'?[o.x,o.y]:o.rail<0?[o.x,o.y]:point(list[o.rail],o.s)}
function solve(b,r,g,h=0){
 const {m,F,n,M,k,l,c,us,uk}=b, A=(r?.a||0)*rad, B=b.angle*rad
 let N=r?m*g*Math.cos(A)-F*Math.sin(B):0
 const W=m*g, air=!r||N< -1e-9
 if(air){
  let ax=F*Math.cos(B),ay=F*Math.sin(B)-W
  return {N:0,W,f:0,ax:ax/m,ay:ay/m,a:ay/m,Q:ay,status:'空中运动',air:true}
 }
 N=Math.max(N,0)
 let E=-k*(b.s-l)-(k?c*b.v:0),D=W*Math.sin(A)+F*Math.cos(B)+E+(n?M*g/n:0)
 let mass=m+(n?M/n**2:0), reduced=r.board?mass*r.board/(mass+r.board):mass
 let rel=b.v-(r.u||0)-r.belt,need=-D*reduced/mass,stick=abs(rel)<1e-8&&abs(need)<=us*N+1e-9
 let f=stick?need:-uk*N*(abs(rel)<1e-8?sign(D):sign(rel))
 let a=(D+f)/mass,u=r.board?-f/r.board:0
 let T=n?M*(g-a/n)/n:0
 if(b.rope&&b.s>=b.rope-1e-9&&b.v>=-1e-9&&a>0){
  // The taut string takes the residual after applying contact friction.
  return {N,W,f,E,a:0,u:0,T:D+f,Q:0,status:'轻绳绷紧',held:true}
 }
 return {N,W,f,E,a,u,T,Q:m*a,status:stick?(r.belt?'随带运动':r.board?'相对静止':'静止平衡'):'相对滑动',stick,rel}
}
function step(scene,h=dt){
 let notice
 const {items,g}=scene
 for(const b of items){
  if(b.kind==='track')continue
  let r=items[b.rail],z=solve(b,r,g)
  if(z.air){
   if(r)return '拉力使物体脱离表面，请调整拉力或改用抛体模型'
   let [x,y]=[b.x,b.y]
   b.x+=b.v*h+z.ax*h*h/2;b.y+=b.vy*h+z.ay*h*h/2;b.v+=z.ax*h;b.vy+=z.ay*h
   for(let i=0;i<items.length;i++){
    let t=items[i];if(t.kind!=='track'||t.board)continue
    let A=t.a*rad,C=Math.cos(A),S=Math.sin(A),Y=point(t,0)[1],d=(b.x-t.x)*S+(b.y-Y)*C,s=(b.x-t.x)*C-(b.y-Y)*S
    if((x-t.x)*S+(y-Y)*C>=0&&d<=0&&s>=0&&s<=t.L){
     b.rail=i;b.s=s;b.v=b.v*C-b.vy*S;b.vy=0;b.angle+=t.a;notice='已接触轨道，法向速度归零';break
    }
   }
   if(b.rail<0&&b.y< -30)return '已超出演示范围'
   continue
  }
  let left=h
  for(let j=0;j<3&&left>1e-12;j++){
   z=solve(b,r,g)
   if(z.held){b.v=0;break}
   if(z.T< -1e-8)return '绳子将松弛，已到理想绷紧模型边界'
   let t=left,hit=false,da=z.a-z.u
   if((!b.k||b.uk)&&abs(z.rel)>1e-8&&z.rel*(z.rel+da*t)<=0){t=-z.rel/da;hit=true}
   const dx=(r.u||0)*t+.5*z.u*t*t
   if(b.k&&!z.stick){
    // RK4 on each sliding interval. Friction is constant until the next zero of relative speed.
    const acc=(ds,dv)=>z.a-(b.k*ds+b.c*dv)/b.m
    const v1=b.v,a1=z.a,v2=v1+a1*t/2,a2=acc(v1*t/2,a1*t/2)
    const v3=v1+a2*t/2,a3=acc(v2*t/2,a2*t/2),v4=v1+a3*t,a4=acc(v3*t,a3*t)
    b.s+=t*(v1+2*v2+2*v3+v4)/6;b.v+=t*(a1+2*a2+2*a3+a4)/6
    if(!b.uk)hit=false
   }else {b.s+=b.v*t+.5*z.a*t*t-dx;b.v+=z.a*t}
   if(r.board){r.x+=dx;r.u=(r.u||0)+z.u*t}
   if(hit||z.stick)b.v=(r.u||0)+r.belt
   left-=t
  }
  if(b.rope&&b.s>=b.rope&&b.v>0){b.s=b.rope;b.v=0}
  if(b.s<0||b.s>r.L){b.s=clamp(b.s,0,r.L);return '已到轨道端点'}
  if(b.n&&.95+(b.s-b.start)/b.n<.35)return '悬挂端已到上限'
 }
 return notice
}
