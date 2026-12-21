import {kinds,D,H,clamp,rail,lessons,start,sample,tick,near,point,end,join,chain} from './mechanics.mjs'
import {item,rigidLessons,prepareRigid,rigidStep,snapshot,support} from './rigid.mjs'
import {$,world,cam,px,real,num,fit,paint,center,plot,teal,red,blue,purple,orange} from './view.mjs'
const copy=structuredClone,{abs,hypot,cos,sin,min,max}=Math
const all=[...lessons(),...rigidLessons()],F={forces:true,grid:true,snap:true},past=[],future=[]
let c=copy(all[0]),sel=-1,b,frames,idx,playing=false,raf,last,carry,drag,guide,toastTimer,logKey
const list=()=>c.rs||c.objects,tag=i=>String.fromCharCode(65+i),name=i=>i<0?c.ball?'小球 A':'滑块 A':kinds[list()[i].type]+' '+(c.rs?i+1:tag(i))
const local=z=>c.rs?z:z.objects[sel]?{...z.objects[sel],t:z.t}:{t:z.t,v:0}
function say(s){clearTimeout(toastTimer);$('toast').textContent=s;toastTimer=setTimeout(()=>$('toast').textContent='',2700)}
function stop(){playing=false;cancelAnimationFrame(raf);$('play').textContent='▶ 运行'}
function reset(reframe=false){
 stop();b=c.rs?start(c):prepareRigid(c);frames=[c.rs?sample(c,b):snapshot(c,b)];idx=0;logKey=''
 if(reframe)fit(c)
 $('toast').textContent='';panel();draw()
}
function commit(n,i=sel,frame=true){
 past.push({c,sel});if(past.length>70)past.shift();future.length=0
 c=n;sel=i;reset(frame)
}
function history(from,to){if(!from.length)return;to.push({c,sel});({c,sel}=from.pop());reset(true)}
function choose(i){sel=i;panel();draw()}
function loadDemo(i){commit(copy(all[i]),all[i].rs?-1:0);hide()}
function advance(){
 if(idx<frames.length-1){
  let p=$('pause').value,t=frames[idx++].t
  if(p&&b.events.some(e=>e.t>t&&e.t<=frames[idx].t&&(p==='all'||e.name.includes(p))))stop()
  return
 }
 if(b.done||b.t>=60||frames.length>=4000){stop();say(b.done?'已到模型边界，请查看记录':'已记录 60 秒');return}
 let count=b.events.length,pause=$('pause').value
 for(let j=0;j<4&&!b.done;j++){
  if(c.rs)tick(c,b,H,true);else rigidStep(c,b)
  if(b.events.length>count){
   if(pause&&b.events.slice(count).some(e=>pause==='all'||e.name.includes(pause)))stop()
   break
  }
 }
 frames.push(c.rs?sample(c,b):snapshot(c,b));idx++
 if(b.done)stop()
 if(b.events.length>count)say(b.events.at(-1).name+' · '+b.events.at(-1).t.toFixed(3)+' s')
}
function loop(now){
 carry+=min(.1,(now-last)/1000)*parseFloat($('rate').value)*60;last=now
 if(carry>=1){while(playing&&carry>=1){advance();carry--}draw()}
 if(playing)raf=requestAnimationFrame(loop)
}
$('play').onclick=()=>{if(playing)return stop();playing=true;$('play').textContent='Ⅱ 暂停';carry=0;last=performance.now();raf=requestAnimationFrame(loop)}
$('reset').onclick=()=>reset(true);$('step').onclick=()=>{stop();advance();draw()}
function seek(i){stop();idx=clamp(i,0,frames.length-1);draw()}
function jump(t){let i=frames.findIndex(z=>z.t>=t-1e-8);seek(i<0?frames.length-1:i)}
$('time').oninput=e=>seek(+e.target.value)
$('graph').onclick=e=>jump((e.offsetX-48)/($('graph').clientWidth-75)*max(1,frames.at(-1).t))
$('prev').onclick=()=>jump(b.events.findLast(e=>e.t<frames[idx].t-1e-7)?.t||0)
$('next').onclick=()=>{
 let e=b.events.find(e=>e.t>frames[idx].t+1e-8)
 if(e)return jump(e.t)
 stop();idx=frames.length-1;let n=b.events.length
 for(let j=0;j<600&&b.t<60&&!b.done&&n===b.events.length;j++)advance()
 if(n===b.events.length)say('未来 10 秒内未检测到新事件，或已到边界')
 draw()
}
$('plotToggle').onclick=()=>{$('plot').hidden=!$('plot').hidden}
$('metric').onchange=draw
function icon(key){
 let s={incline:'<path d="M6 5L48 28H6Z" fill="#c9dfed"/>',flat:'<rect x="4" y="17" width="46" height="7" rx="2" fill="#bfd5e5"/>',arc:'<path d="M6 4Q15 29 48 29" stroke="#13877f" stroke-width="3"/>',spring:'<path d="M4 17H10L13 6L18 28L23 6L28 28L33 6L38 28L42 17H50M50 3V30" stroke="#8661be" stroke-width="2.4"/>',belt:'<rect x="4" y="10" width="46" height="16" rx="8" fill="#86dcc9"/><circle cx="12" cy="18" r="4"/><circle cx="42" cy="18" r="4"/><path d="M20 18h14l-4 -3"/>',stop:'<rect x="23" y="3" width="8" height="28" fill="#9dbacb"/>',block:'<rect x="12" y="6" width="30" height="22" rx="3" fill="#ffcd83"/>',ball:'<circle cx="27" cy="17" r="12" fill="#80c5fb"/>',cart:'<rect x="7" y="8" width="40" height="16" rx="3" fill="#a2d7d0"/><circle cx="15" cy="26" r="4" fill="#496078"/><circle cx="40" cy="26" r="4" fill="#496078"/>',board:'<rect x="4" y="13" width="46" height="9" fill="#e5ab75"/>'}
 return '<svg viewBox="0 0 54 34" fill="none" stroke="#415a70" stroke-width="1.8" stroke-linejoin="round">'+s[({ground:'flat',wall:'stop',ramp:'incline'})[key]||key]+'</svg>'
}
function kit(){
 let arr=c.rs?['incline','flat','belt','arc','spring','stop','block','ball']:['block','ball','cart','board','ground','ramp','wall']
 $('kit').innerHTML=arr.map(k=>'<button data-type="'+k+'">'+icon(k)+kinds[k]+'</button>').join('')
 $('hint').textContent=c.rs?'点按追加到末端，拖入可自由摆放。物块和小球切换同一研究对象。':'将物体拖到另一物体上方，可吸附堆叠。运行时允许倾倒。'
 for(let el of $('kit').children){
  let p
  el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);p=[e.clientX,e.clientY]}
  el.onpointermove=e=>{if(!p)return;let q=coords(e);if(inside(q)){guide=real(q);draw()}}
  el.onpointerup=e=>{
   if(!p)return
   let q=coords(e);guide=null
   if(inside(q))add(el.dataset.type,real(q))
   else if(hypot(p[0]-e.clientX,p[1]-e.clientY)<8)add(el.dataset.type)
   p=null;draw()
  }
  el.onpointercancel=()=>{p=guide=null;draw()}
  el.onclick=e=>{if(e.detail===0)add(el.dataset.type)}
 }
}
const metrics={v:'速度 · m/s',vx:'水平速度 · m/s',vy:'竖直速度 · m/s',x:'横坐标 · m',y:'纵坐标 · m',K:'动能 · J',acc:'切向加速度 · m/s²',f:'摩擦力 · N',N:'支持力 · N',S:'弹簧力 · N',U:'重力势能 · J',V:'弹性势能 · J',Q:'摩擦生热 · J',drive:'驱动功 · J',E:'机械能 · J',impact:'碰撞损失 · J',error:'能量差 · J'}
function panel(){
 let r=!!c.rs,o=list()[sel],s=''
 if($('kit').dataset.mode!==c.mode){
  $('kit').dataset.mode=c.mode;kit()
  $('metric').innerHTML=Object.keys(metrics).slice(0,r?99:6).map(k=>'<option value="'+k+'">'+(!r&&k==='v'?'速率 · m/s':metrics[k])+'</option>').join('')
  $('pause').innerHTML='<option value="">连续播放</option><option value="all">逢事件暂停</option>'+(r?['进入','速度为零','接触弹簧','最大压缩','弹簧分离','达到带速','落到'].map(k=>'<option value="'+k+'">'+k+'时停</option>').join(''):'')
 }
 $('title').textContent=c.name;$('group').hidden=!r;$('parts').hidden=!r
 $('rail').classList.toggle('on',r);$('rigid').classList.toggle('on',!r)
 $('remove').disabled=sel<0||list().length===1
 $('undo').disabled=!past.length;$('redo').disabled=!future.length
 $('layers').innerHTML=(r?'<button data-i="-1" class="'+(sel===-1?'on':'')+'">'+icon(c.ball?'ball':'block')+name(-1)+'</button>':'')+list().map((q,i)=>'<button data-i="'+i+'" class="'+(i===sel?'on':'')+'">'+icon(q.type)+name(i)+'<span>'+(r?near(c.rs,i,1)>=0?'已接':'末端':q.fixed?'固定':q.m+' kg')+'</span></button>').join('')
 const field=(k,t,u,l,h,obj=o)=>'<label><span>'+t+'</span><input type="number" step="any" min="'+l+'" max="'+h+'" data-k="'+k+'" value="'+ +obj[k].toFixed(5)+'"><em>'+u+'</em></label>'
 const check=(k,t,q)=>'<label><input data-k="'+k+'" type="checkbox" '+(q?'checked':'')+'>'+t+'</label>'
 s='<h4>'+name(sel)+'</h4>'
 if(!o){
  s+=field('m','质量','kg',.05,100,c)+field('v','初速度','m/s',-40,40,c)+field('s','段内位置','m',0,c.rs[c.i].L,c)
  s+='<label>起始轨道<select data-k="i">'+c.rs.map((q,j)=>q.type==='stop'?'':'<option value="'+j+'" '+(j===c.i?'selected':'')+'>'+name(j)+'</option>').join('')+'</select></label>'
  s+='<button id="editRail">编辑起始轨道 ↗</button>'
 }else{
  if(r){
   if(o.type!=='stop')s+=field('L',o.type==='arc'?'弧长':'长度','m',.2,40)
   if(['incline','arc','belt'].includes(o.type))s+=field('a','倾角','°',o.type==='arc'?0:-80,80)
   if(['incline','arc','belt'].includes(o.type))s+='<label><span>调节倾角</span><input id="adjust" type="range" min="'+(o.type==='arc'?0:-80)+'" max="80" step="0.5" value="'+o.a+'"><em id="degrees">'+o.a+'°</em></label>'
   if(o.type==='belt')s+=field('belt','带速','m/s',-20,20)
   if(o.type==='spring')s+=field('k','劲度系数','N/m',1,5000)
   if(o.type==='stop')s+=field('e','恢复系数','',0,1)
   if(['incline','flat','belt'].includes(o.type))s+=field('mu','动摩擦因数','μₖ',0,2)+field('us','静摩擦因数','μₛ',0,2)
  }else{
   if(!o.fixed)s+=field('m','质量','kg',.05,100)+field('v','水平初速','m/s',-20,20)+field('vy','竖直初速','m/s',-20,20)+field('F','水平力','N',-100,100)+check('lock','锁定旋转',o.lock)
   s+=field('w',o.type==='ball'?'直径':'宽度','m',.2,30)+(o.type==='ball'?'':field('h','高度','m',.15,20)+field('a','旋转','°',-180,180))+field('mu','摩擦因数','μ',0,2)+field('e','恢复系数','',0,1)+check('fixed','固定在空间中',o.fixed)
  }
  s+=field('x','横坐标','m',-500,500)+field('y','纵坐标 ↓','m',-500,500)
  if(r)s+='<button id="startHere" '+(o.type==='stop'?'disabled':'')+'>从此段释放</button> <button id="align">接到前段</button>'
 }
 s+=field('g','重力加速度','m/s²',0,30,c)
 if(r)s+=check('loss','折角损速（投影模型）',c.loss)
 $('fields').innerHTML=s
 if($('adjust')){
  $('adjust').oninput=e=>{
   stop();let n=copy(c),a=+e.target.value;n.rs[sel].a=a;reflow(n,sel);$('degrees').textContent=a+'°';$('fields').querySelector('[data-k=a]').value=a
   fit(n);paint(n,sample(n,start(n)),sel,F,[],null,null)
  }
  $('adjust').onchange=e=>{e.stopPropagation();let n=copy(c);n.rs[sel].a=+e.target.value;reflow(n,sel);commit(n)}
 }
 if($('editRail'))$('editRail').onclick=()=>choose(c.i)
 if($('startHere'))$('startHere').onclick=()=>commit({...c,i:sel,s:0},-1)
 if($('align'))$('align').onclick=()=>{
  if(sel<1||c.rs[sel-1].type==='spring'||c.rs[sel-1].type==='stop')return say('请选择有可用前段的轨道')
  let n=copy(c);join(n.rs[sel],n.rs[sel-1]);reflow(n,sel);commit(n)
 }
}
function reflow(n,i){
 let seen=new Set([i])
 while(true){
  let j=near(c.rs,i,1)
  if(j<0||seen.has(j))break
  join(n.rs[j],n.rs[i]);seen.add(j);i=j
 }
}
$('fields').onchange=e=>{
 let a=e.target,k=a.dataset.k,n=copy(c),q=(n.rs||n.objects)[sel]
 if(!k)return
 if(!a.checkValidity()||a.value===''){say('请输入 '+a.min+' ～ '+a.max+' 的数值');return panel()}
 let target=['g','loss','i'].includes(k)||sel===-1?n:q
 target[k]=a.type==='checkbox'?a.checked:+a.value
 if(n.rs){
  if(k==='i')n.s=0
  if(q&&q.mu>q.us){if(k==='mu')q.us=q.mu;else q.mu=q.us}
  if(q&&(['L','a'].includes(k)||F.group))reflow(n,sel)
  n.s=min(n.s,n.rs[n.i].L)
 }else if(q){
  if(k==='h'||k==='w'&&q.type==='ball'){let old=c.objects[sel];if(q.type==='ball')q.h=q.w;q.y+=(old.h-q.h)/2}
 }
 commit(n)
}
$('layers').onclick=e=>{let el=e.target.closest('button');if(el)choose(+el.dataset.i)}
$('remove').onclick=()=>{
 if(sel<0||list().length===1)return
 let n=copy(c);(n.rs||n.objects).splice(sel,1)
 if(n.rs){
  if(n.i===sel){n.i=n.rs.findIndex(o=>o.type!=='stop');n.s=0;if(n.i<0)return say('请保留一段轨道')}
  else if(n.i>sel)n.i--
 }
 commit(n,n.rs?-1:0)
}
$('blank').onclick=()=>{
 if(!c.rs)return commit({mode:'rigid',name:'自由堆叠',g:10,objects:[item('ground',0,0)]},0)
 dialog('选择首段轨道','<div class="cards">'+['incline','flat','belt','arc'].map(k=>'<button data-first="'+k+'">'+kinds[k]+'</button>').join('')+'</div>')
 $('content').querySelectorAll('[data-first]').forEach(el=>el.onclick=()=>{
  let k=el.dataset.first;modal.close();commit(chain('自由搭建',[rail(k,k==='flat'?{L:3}:{})]),0)
 })
}
function draw(){
 let z=frames[idx],v=local(z),r=c.rs?.[z.i],o=c.objects?.[sel],load=o?support(c,z.objects,sel):null
 $('time').max=frames.length-1;$('time').value=idx;$('clock').textContent=z.t.toFixed(3)+' s'
 $('status').textContent=r?z.air?'空中运动':kinds[r.type]+' · '+(z.stuck?r.belt?'共速':'静止':abs(z.v)<1e-8?'瞬时静止':z.v<0?'向左':'向右'):c.objects.length+' 个对象'
 let row=(t,a,u,color='')=>'<div class="row"><span style="color:'+color+'">'+t+'</span><b>'+num(a)+' '+u+'</b></div>'
 let html='<h3>实时读数 · '+(o?tag(sel):'A')+'</h3>'+row(o||z.air?'速率':'沿面速度',v.v,'m/s')
 if(r){
  html+=row(z.air?'竖直加速度':'切向加速度',z.acc,'m/s²')+row('重力 G',c.g*c.m,'N',red)+row('支持力 N',z.N,'N',blue)+row('摩擦力 f',z.f,'N',orange)
  if(r.type==='spring'&&!z.air)html+=row('压缩量',z.s,'m')+row('弹力',z.S,'N',purple)
  html+='<hr><h3>能量收支</h3>'+row('动能',z.K,'J')+row('重力势能',z.U,'J')+row('弹性势能',z.V,'J')+row('摩擦生热',z.Q,'J')+row('驱动功',z.drive,'J')+row('碰撞损失',z.impact,'J')+row('能量差',z.error,'J')
 }else{
  html+=row('水平速度',v.vx,'m/s')+row('竖直速度 ↓',v.vy,'m/s')+row('动能',v.K,'J')
  if(!o.fixed)html+=row('重力',o.m*c.g,'N',red)
  if(load!=null)html+=row('静态支承估算',load,'N',blue)+row('上层压力估算',load-o.m*c.g,'N',orange)
  html+='<small>仅静止水平堆叠估算支承。动态接触冲量不画作恒力。</small>'
 }
 $('live').innerHTML=html
 let key=b.events.length+'-'+b.events.findLastIndex(e=>e.t<=z.t+1e-8)
 if(key!==logKey){
  $('log').innerHTML=b.events.map(e=>'<button class="'+(e.t<=z.t+1e-8?'on':'')+'" data-t="'+e.t+'"><b>'+e.t.toFixed(3)+' s</b>'+e.name+'</button>').reverse().join('')||'<small>运行后记录关键时刻。点击记录可回看。</small>'
  logKey=key
 }
 let track=F.trail?frames.slice(0,idx+1).filter((q,j)=>j%3===0).map(q=>[local(q).x,local(q).y]):[]
 paint(c,z,sel,F,track,guide,load)
 if(!$('plot').hidden)plot(c.rs?frames:frames.map(local),idx,$('metric').value,b.events)
}
$('log').onclick=e=>{let a=e.target.closest('button');if(a)jump(+a.dataset.t)}
function coords(e){let a=world.getBoundingClientRect();return [e.clientX-a.left,e.clientY-a.top]}
function inside([x,y]){return x>=0&&x<=world.clientWidth&&y>=0&&y<=world.clientHeight}
function nearest([x,y],rs){
 let best={d:Infinity}
 rs.forEach((r,i)=>{
  if(r.type==='stop')return
  let a=r.a*D,s=clamp((x-r.x)*cos(a)+(y-r.y)*sin(a),0,r.L)
  if(r.type==='arc'&&a>0){let R=r.L/a;s=R*(a-clamp(Math.atan2(r.x+R*sin(a)-x,y-r.y+R*cos(a)),0,a))}
  let [u,v]=point(r,s),d=hypot(x-u,y-v)
  if(d<best.d)best={i,s,d}
 })
 return best
}
function align(n,i,skip=false){
 guide=null;if(!F.snap||skip)return
 let l=n.rs||n.objects,r=l[i],d=19/cam.k
 l.forEach((o,j)=>{
  if(i===j)return
  if(n.rs){
   for(let dir of [1,-1]){
    if(dir===1?['spring','stop'].includes(o.type):['spring','stop'].includes(r.type))continue
    let p=dir===1?end(o):point(o),q=dir===1?point(r):end(r),a=hypot(q[0]-p[0],q[1]-p[1])
    if(a<d){r.x+=p[0]-q[0];r.y+=p[1]-q[1];d=a;guide=p}
   }
  }else if(!r.a&&!o.a&&abs(r.x-o.x)<(r.w+o.w)/2){
   let y=o.y-(o.h+r.h)/2,a=abs(y-r.y)
   if(a<d){r.y=y;if(abs(r.x-o.x)*cam.k<14)r.x=o.x;d=a;guide=[r.x,y+r.h/2]}
  }
 })
}
function add(k,p){
 let n=copy(c),l=n.rs||n.objects
 if(n.rs&&['ball','block'].includes(k)){
  n.ball=k==='ball';if(p){let q=nearest(p,l);n.i=q.i;n.s=q.s}
  return commit(n,-1)
 }
 if(l.length>=40)return say('每个场景最多 40 个器材')
 if(n.rs){
  let r=rail(k),prev=l.at(-1)
  if(!p){
   if(['spring','stop'].includes(prev.type)){
    if(['spring','stop'].includes(k))return say('请先删除原有末端装置')
    let j=l.length-1
    if(j)join(r,l[j-1]);join(prev,r);l.splice(j,0,r);if(n.i>=j)n.i++
    return commit(n,j)
   }
   join(r,prev)
  }else{r.x=p[0]-r.L*cos(r.a*D)/2;r.y=p[1]-r.L*sin(r.a*D)/2}
  l.push(r)
 }else{
  let o=l[sel],r=item(k,0,0)
  if(p)[r.x,r.y]=p
  else{r.x=o.x;r.y=o.y-(o.h+r.h)/2}
  l.push(r)
 }
 if(p)align(n,l.length-1)
 guide=null;commit(n,l.length-1)
}
world.onpointerdown=e=>{
 if(drag)return
 let q=coords(e),p=real(q),z=frames[idx],i=-2
 if(c.rs){
  let [x,y,R]=center(c,z),a=nearest(p,c.rs)
  if(hypot(x-q[0],y-q[1])<R*1.5+6)i=-1
  else if(a.d*cam.k<18)i=a.i
  c.rs.forEach((r,j)=>{if(i!==-1&&['spring','stop'].includes(r.type)&&p[0]>=r.x-.1&&p[0]<=r.x+r.L&&abs(r.y-p[1])<1)i=j})
 }else z.objects.forEach((o,j)=>{
  let dx=p[0]-o.x,dy=p[1]-o.y,b=c.objects[j]
  if(abs(dx*cos(o.a)+dy*sin(o.a))<b.w/2+.05&&abs(dy*cos(o.a)-dx*sin(o.a))<b.h/2+.05)i=j
 })
 if(i!==-2){stop();choose(i)}
 drag={q,p,i,c,cam:{...cam},pointer:e.pointerId}
 world.setPointerCapture(e.pointerId)
}
world.onpointermove=e=>{
 if(!drag||drag.pointer!==e.pointerId)return
 let q=coords(e),dx=q[0]-drag.q[0],dy=q[1]-drag.q[1],i=drag.i
 if(!drag.moved&&hypot(dx,dy)<4)return
 drag.moved=true;cam.auto=false
 if(i===-2){cam.x=drag.cam.x+dx;cam.y=drag.cam.y+dy;return draw()}
 let n=copy(drag.c)
 if(i===-1){let a=nearest(real(q),n.rs);n.i=a.i;n.s=a.s}
 else{
  let r=(n.rs||n.objects)[i];r.x+=dx/cam.k;r.y+=dy/cam.k
  if(n.rs&&F.group){
   let ids=new Set([i])
   for(let d of [-1,1]){let j=i;while((j=near(drag.c.rs,j,d))>=0&&!ids.has(j))ids.add(j)}
   for(let j of ids)if(j!==i){n.rs[j].x+=dx/cam.k;n.rs[j].y+=dy/cam.k}
  }else align(n,i,e.altKey)
 }
 drag.next=n
 let z=n.rs?sample(n,start(n)):snapshot(n,prepareRigid(n))
 paint(n,z,sel,F,[],guide,null)
}
world.onpointerup=e=>{
 if(!drag||drag.pointer!==e.pointerId)return
 let n=drag.next;drag=guide=null;if(n)commit(n,sel,false)
}
world.onpointercancel=()=>{drag=guide=null;draw()}
function zoom(f,x=world.clientWidth/2,y=world.clientHeight/2){cam.auto=false;f=clamp(cam.k*f,1,450)/cam.k;cam.x=x+(cam.x-x)*f;cam.y=y+(cam.y-y)*f;cam.k*=f;draw()}
world.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?.87:1.15,...coords(e))}
$('plus').onclick=()=>zoom(1.2);$('minus').onclick=()=>zoom(1/1.2);$('fit').onclick=()=>{fit(c);draw()}
for(let id of ['snap','group','forces','parts','speed','trail','grid'])$(id).onclick=()=>{$(id).classList.toggle('on',F[id]=!F[id]);draw()}
$('undo').onclick=()=>history(past,future);$('redo').onclick=()=>history(future,past)
function hide(){for(let id of ['left','right'])$(id).classList.remove('open')}
for(let [id,side] of [['equip','left'],['info','right']])$(id).onclick=()=>{let v=$(side).classList.contains('open');hide();if(!v)$(side).classList.add('open')}
let modal=document.querySelector('dialog')
function dialog(t,s){stop();$('dtitle').textContent=t;$('content').innerHTML=s;modal.showModal()}
$('close').onclick=()=>modal.close()
$('examples').onclick=()=>{
 let cards=m=>'<div class="cards">'+all.map((o,i)=>o.mode===m?'<button data-id="'+i+'"><b>'+String(i+1).padStart(2,'0')+'</b>'+o.name+'</button>':'').join('')+'</div>'
 dialog('实验库 · 38 个实验','<h4>连续轨道</h4>'+cards('rail')+'<h4 style="margin-top:12px">刚体沙盒</h4>'+cards('rigid')+'<p><button id="openClassic">打开 1.0 经典实验室 · 20 个实验 ↗</button></p>')
 $('content').querySelectorAll('[data-id]').forEach(el=>el.onclick=()=>{modal.close();loadDemo(+el.dataset.id)})
 $('openClassic').onclick=()=>{modal.close();$('classic').click()}
}
$('help').onclick=()=>dialog('操作与建模说明',`
<p><b>连续轨道</b>　点器材追加到轨道末端，或拖入画布。将两端靠近，绿色圆点表示已经接通。拖空白处平移，滚轮缩放，按 Alt 暂停吸附。联动开启时拖动整条已接通的轨道。编辑段长和角度时后面的连接段随动。新建时可选择首段轨道。</p>
<p><b>放置</b>　拖动物体切换释放点，点击左侧场景对象精确编辑。轨道从左至右，角度向下为正，带速可为负。未连接的末端会抛出，落到直轨时去掉法向速度。默认理想平滑过渡，勾选折角损速可保留速度的切向投影。圆弧为下凹光滑段，从设定角过渡到水平。仅支持无分叉的路径，弹簧及挡板放在最右端，挡板缓冲图形不计入长度。</p>
<p><b>读图</b>　G 重力、N 支持力、f 摩擦力、Fₛ 弹簧力，箭头有最短可见长度。竖直向下为坐标正向。空中速度显示速率，加速度显示竖直分量。以最低轨道端点为重力势能零点。能量差 = 机械能 + 生热 + 碰撞损失 − 驱动功 − 初能。</p>
<p><b>刚体沙盒</b>　点击器材叠到选中对象上，拖动时水平面自动对齐。动力学用迭代接触求解，适合观察，存在数值误差。静态支承按单列水平堆叠重量估算。小车接地不反弹。高速小物件可能穿透，请避免重叠释放。</p>
<p><b>回放</b>　‹ 回上个事件，› 跳到或搜索未来 10 秒的下一次事件。单步为 1/60 秒，自动暂停定位到 1/240 秒内。拖时间条或点击曲线回看，再运行可重播。上限 60 秒。编辑会重置运动。JSON 保存初态，CSV 导出所选对象的已记录数据。经典模式使用独立的 1.0 文件格式。</p>
<p>刚体模块使用 Matter.js 0.20.0（MIT），许可文本随源码及网页提供。</p>`)
let memo={}
for(let m of ['rail','rigid'])$(m).onclick=()=>{if(c.mode===m)return;memo[c.mode]={c,sel};let a=memo[m];if(a)commit(a.c,a.sel);else loadDemo(m==='rail'?0:lessons().length);hide()}
$('classic').onclick=()=>{stop();$('legacy').hidden=false;if(!$('old').srcdoc)$('old').srcdoc=LEGACY}
$('back').onclick=()=>{$('legacy').hidden=true}
$('project').onclick=async()=>{hide();let on=document.body.classList.toggle('show');$('project').textContent=on?'退出':'全屏';try{if(on)await document.documentElement.requestFullscreen();else if(document.fullscreenElement)await document.exitFullscreen()}catch{}}
document.onfullscreenchange=()=>{if(!document.fullscreenElement){document.body.classList.remove('show');$('project').textContent='全屏'}}
function download(n,s){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([s]));a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
$('save').onclick=()=>download('PhysLab2-'+c.name+'.json',JSON.stringify(c,null,2))
$('load').onclick=()=>$('file').click()
function valid(n){
 const ok=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b
 if(!n||typeof n.name!=='string'||n.name.length>80||!ok(n.g,0,30))return false
 let r=n.mode==='rail',l=r?n.rs:n.objects
 if(!Array.isArray(l)||!ok(l.length,1,40)||r&&n.objects||!r&&(n.mode!=='rigid'||n.rs))return false
 if(r&&(!Number.isInteger(n.i)||!l[n.i]||l[n.i].type==='stop'||!ok(n.s,0,l[n.i].L)||!ok(n.v,-40,40)||!ok(n.m,.05,100)))return false
 return l.every(o=>{
  if(!ok(o.x,-500,500)||!ok(o.y,-500,500)||!ok(o.mu,0,2)||!ok(o.e,0,1))return false
  if(r)return ['flat','incline','arc','spring','stop','belt'].includes(o.type)&&ok(o.L,.2,40)&&ok(o.a,o.type==='arc'?0:-80,80)&&ok(o.us,o.mu,2)&&ok(o.k,1,5000)&&ok(o.belt,-20,20)&&!o.end&&(o.type==='belt'||!o.belt)&&(o.type!=='spring'||!o.a&&!o.mu)
  return ['ground','block','board','cart','wall','ramp','ball'].includes(o.type)&&ok(o.m,.05,100)&&ok(o.w,.2,30)&&ok(o.h,.15,30)&&ok(o.a,-180,180)&&ok(o.v,-20,20)&&ok(o.vy,-20,20)&&ok(o.F,-100,100)
 })
}
$('file').onchange=async e=>{try{let n=JSON.parse(await e.target.files[0].text());if(!valid(n))throw Error();commit(n,n.rs?-1:0)}catch{say('请打开有效的 PhysLab 2.0 场景文件')}e.target.value=''}
$('csv').onclick=()=>{
 let keys=Object.keys(metrics).slice(0,c.rs?99:6)
 download('PhysLab2.csv','\ufeff时间 s,'+keys.map(k=>metrics[k]).join(',')+'\n'+frames.map(z=>[z.t,...keys.map(k=>local(z)[k])].join(',')).join('\n'))
}
document.onkeydown=e=>{
 if(modal.open||!$('legacy').hidden||['INPUT','SELECT'].includes(e.target.tagName))return
 if(e.code==='Space'){e.preventDefault();$('play').click()}
 if(e.key==='Delete')$('remove').click()
 if(e.ctrlKey&&e.key==='z')$('undo').click()
 if(e.ctrlKey&&e.key==='y')$('redo').click()
}
reset(true)
new ResizeObserver(()=>{if(cam.auto)fit(c);draw()}).observe(world)
