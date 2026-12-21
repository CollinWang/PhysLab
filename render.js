const $=s=>document.getElementById(s),world=$('world'),graph=$('graph')
let cx,cy,scale=65,w,h,ctx,auto=true,flags={forces:true,grid:true},handles=[]
const green='#00857a',blue='#2574d0',red='#da4146',orange='#ce620d',purple='#8650c8',ink='#24394d'
const X=x=>cx+x*scale,Y=y=>cy-y*scale,screen=([x,y])=>[X(x),Y(y)],num=x=>Math.abs(x)<.005?'0.00':x.toFixed(2)
function prepare(c){
 let d=Math.min(devicePixelRatio,2),W=c.clientWidth,H=c.clientHeight
 if(c.width!==Math.round(W*d)||c.height!==Math.round(H*d)){c.width=W*d;c.height=H*d}
 ctx=c.getContext('2d');ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,W,H);ctx.lineCap='round';ctx.lineJoin='round'
 return [W,H]
}
function line(points,color,width=1,dash=[]){
 ctx.beginPath();for(let p of points)ctx.lineTo(...p);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])
}
function shape(fill,stroke,width=1){
 if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
}
function box(x,y,a,b,r,...style){ctx.beginPath();ctx.roundRect(x,y,a,b,r);shape(...style)}
function dot(x,y,r,...style){ctx.beginPath();ctx.arc(x,y,r,0,7);shape(...style)}
function label(t,x,y,color=ink,size=13,align='center',halo=false){
 ctx.fillStyle=color;ctx.font='600 '+size+'px Arial,"Microsoft YaHei",sans-serif';ctx.textAlign=align;ctx.textBaseline='middle'
 if(halo){ctx.strokeStyle='#f7fafc';ctx.lineWidth=4;ctx.strokeText(t,x,y)}ctx.fillText(t,x,y)
}
function fit(){
 auto=true
 let pts=[]
 for(let o of scene.items){
  pts.push(pos(o,scene.items))
  if(o.kind==='track')pts.push(point(o,0),point(o,o.L))
  if(o.n){let r=scene.items[o.rail],[x,y]=point(r,r.L);pts.push([x+2,y-2.5],[x,y+1])}
 }
 if(!pts.length)pts=[[0,0]]
 const bounds=i=>[Math.min(...pts.map(p=>p[i])),Math.max(...pts.map(p=>p[i]))]
 let [a,b]=bounds(0),[c,d]=bounds(1)
 scale=Math.max(2,Math.min(112,(world.clientWidth-65)/Math.max(9,b-a+1.5),(world.clientHeight-85)/Math.max(5,d-c+2.4)))
 cx=world.clientWidth/2-(a+b)*scale/2;cy=world.clientHeight/2+(c+d)*scale/2+12
}
function trackDraw(r,active){
 let [x,y]=screen(point(r,0)),[u,v]=screen(point(r,r.L)),A=rad*r.a,L=r.L*scale
 if(r.a&&r.a<90&&!r.belt){
  line([[x,y],[x,v],[u,v],[x,y]],'#7392a5',1.6);shape('#dce9f1')
  ctx.save();ctx.clip()
  for(let i=-h;i<w;i+=13)line([[i,h],[i+h,0]],'#c7dbe7')
  ctx.restore()
  let R=Math.min(65,L*.33,(u-x)*.55)
  ctx.beginPath();ctx.arc(u,v,R,Math.PI,Math.PI+A);shape('#a2dcd6',green,1.5)
  label(r.a+'°',u-(R+24)*Math.cos(A/2),v-(R+24)*Math.sin(A/2),green,14,'center',true)
 }
 ctx.save();ctx.translate(x,y);ctx.rotate(A)
 if(r.belt){
  box(-10,0,L+20,22,11,'#354e64',ink)
  for(let j=((elapsed*r.belt*scale)%19+19)%19;j<L;j+=19)line([[j,2],[j,6]],'#74e5cb',3)
  for(let j of [0,L]){dot(j,11,8,'#c0d1dc');dot(j,11,3,ink)}
  label('带速 '+r.belt+' m/s',L/2,39,green)
 }else if(!r.a||r.a===90)box(0,0,L,18,3,r.board?'#d8994f':'#c8d9e5','#617e92')
 line([[0,1],[L,1]],active?green:'#3d617a',4)
 if(active)for(let j of [0,L])dot(j,0,5,'white',green,2)
 ctx.restore()
 handles.push([x,y,u,v,scene.items.indexOf(r)])
}
function wheel(x,y,r){
 dot(x,y,r,'#c6dbe6',ink,2);dot(x,y,r*.64,'#f4fafb','#7795aa');dot(x,y,3,ink)
}
function pulley(b,r){
 let [x,y]=screen(point(r,r.L)),U=scale,n=b.n,R=.19*U,base=y-.17*U,low=base+(.95+(b.s-b.start)/n)*U
 let p=x+.35*U
 line([[x,y],[p,base]],ink,3);wheel(p,base,R)
 line([[p+R,base],[p+R,low]],ink,2)
 let a=p+R
 if(n>1){
  line([[a,base-R-5],[a+R*n+10,base-R-5]],ink,3)
  for(let j=0;j<Math.floor(n/2);j++){
   wheel(a+R,low,R);line([[a+2*R,low],[a+2*R,base-R-5]],ink,2)
   a+=2*R
   if(2*j+2<n){wheel(a+R,base,R);a+=2*R;line([[a,base],[a,low]],ink,2)}
  }
  line([[p+2*R,low],[a-R*(n%2?0:1),low]],ink,3)
 }
 let mid=p+n*R
 line([[mid,low],[mid,low+.35*U]],ink,2)
 box(mid-.34*U,low+.35*U,.68*U,.58*U,4,'#7a91ab',ink)
 label('M',mid,low+.65*U,'white',13)
 label(n+' 段',mid+R+14,base+.37*U,ink,11,'left',true)
}
function bodyDraw(b,i){
 let r=scene.items[b.rail],[x,y]=screen(pos(b,scene.items)),A=r?r.a*rad:0,U=scale,H=.36*U,W=.5*U
 if(b.n)pulley(b,r)
 ctx.save();ctx.translate(x,y);ctx.rotate(A);ctx.translate(0,-H)
 if(b.rope){
  let d=b.s*U
  line([[-d,H],[-d,-H]],ink,4)
  ctx.beginPath();ctx.moveTo(-d,0);ctx.quadraticCurveTo(-d/2,Math.min(55,Math.max(0,b.rope-b.s)*U),0,0);shape(null,ink,2)
 }
 if(b.k){
  let d=b.s*U,path=[[-d,0]]
  line([[-d,H],[-d,-H]],ink,4)
  for(let j=0;j<=24;j++)path.push([-d+d*(.08+.84*j/24),j%2?10:-10])
  line([...path,[0,0]],purple,2)
 }
 if(b.n){
  let p=(r.L-b.s)*U
  line([[0,0],[p,0]],ink,2)
  let [tx,ty]=screen(point(r,r.L))
  ctx.save();ctx.setTransform(world.width/w,0,0,world.height/h,0,0)
  line([[tx+H*Math.sin(A),ty-H*Math.cos(A)],[tx+.35*U,ty-.36*U]],ink,2)
  ctx.restore()
 }
 let grad=ctx.createLinearGradient(0,-H,0,H);grad.addColorStop(0,'#ffe5ad');grad.addColorStop(1,'#f3b85f')
 if(b.kind==='ball')dot(0,0,H,grad,'#995d1d',1.6)
 else box(-W,-H,2*W,2*H,5,grad,'#995d1d',1.6)
 if(selected===i){ctx.setLineDash([4,4]);box(-W-5,-H-5,2*W+10,2*H+10,7,null,green,1.5);ctx.setLineDash([])}
 label(letter(i),-W*.5,-H*.42,'#694721',clamp(H*.62,10,17))
 ctx.restore()
 x+=H*Math.sin(A);y-=H*Math.cos(A)
 handles.push([x,y,x,y,i])
 if(i!==focus())return
 let z=solve(b,r,scene.g),K=clamp(Math.min(w*.28,h*.28,y-33,h-y-28,x-18,w-x-18),28,155)/Math.max(z.W,z.N,abs(b.F),abs(z.E||0),z.T||0,1)
 function arrow(a,m,t,col,dash=false){
  if(!Number.isFinite(m)||abs(m)<.0001)return
  if(m<0)a+=Math.PI
  let C=Math.cos(a),S=Math.sin(a),l=Math.max(29,K*abs(m)),u=x+C*l,v=y+S*l
  line([[x,y],[u,v]],col,dash?2:3,dash?[5,5]:[])
  line([[u-10*C-4*S,v-10*S+4*C],[u,v],[u-10*C+4*S,v-10*S-4*C]],col,2);shape(col)
  label(t,clamp(u+C*16,14,w-14),clamp(v+S*16,12,h-12),col,14,'center',true)
 }
 if(flags.forces){
  arrow(Math.PI/2,z.W,'G',red);arrow(A-Math.PI/2,z.N,'N',blue);arrow(A,z.f,'f',orange)
  arrow(A-b.angle*rad,b.F,'F','#008ea8');arrow(A,z.E,'Fₛ',purple);arrow(A,b.rope?-z.T:z.T,'T',green)
 }
 if(flags.parts&&r){arrow(A,z.W*Math.sin(A),'G∥',red,true);arrow(A+Math.PI/2,z.W*Math.cos(A),'G⊥',red,true)}
 if(flags.net)arrow(r?A:Math.atan2(-z.ay,z.ax),r?z.Q:b.m*Math.hypot(z.ay,z.ax),'ΣF',ink,true)
 if(flags.velocity)arrow(r?A:Math.atan2(-b.vy,b.v),3*(r?b.v:Math.hypot(b.vy,b.v)),'v',green,true)
 dot(x,y,3,ink,'white')
}
function draw(){
 ;[w,h]=prepare(world)
 ctx.fillStyle='#f7fafc';ctx.fillRect(0,0,w,h)
 let unit=10**Math.floor(Math.log10(75/scale))
 if(unit*scale<17)unit*=5
 else if(unit*scale<38)unit*=2
 let gap=unit*scale
 if(w<1||h<1)return
 if(flags.grid){
  for(let s of [gap/4,gap]){let col=s===gap?'#dde8ef':'#edf2f6'
   for(let x=cx%s;x<w;x+=s)line([[x,0],[x,h]],col)
   for(let y=cy%s;y<h;y+=s)line([[0,y],[w,y]],col)
  }
 }
 $('scale').style.width=gap+'px';$('scale').innerText=unit+' m';handles=[]
 scene.items.forEach((o,i)=>{if(o.kind==='track')trackDraw(o,i===selected)})
 scene.items.forEach((o,i)=>{if(o.kind!=='track')bodyDraw(o,i)})
 let i=focus(),b=scene.items[i]
 if(b&&w>440&&h>220){
  let z=solve(b,scene.items[b.rail],scene.g)
  const t=letter(i)+'   ·   '+b.m+' kg    '+z.status
  ctx.font='600 12px Arial';let a=ctx.measureText(t).width+26
  box((w-a)/2,h-46,a,30,15,'#ffffffed','#cddde5')
  label(t,w/2,h-30,green,12)
 }
 if(!scene.items.length)label('从器材库添加斜面或物块',w/2,h/2,'#63778b',16)
}
