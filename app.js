let base=preset(),scene,selected=1,elapsed=0,running=false,frames=[],frame=0,past=[],future=[],timer
const copy=structuredClone, names=['小物块','小球','水平面','斜面','长木板','传送带','弹簧','定滑轮','动滑轮','滑轮组','竖墙','轻绳']
const wheelIcon='<circle cx="27" cy="12" r="9" fill="#cadbe8"/><circle cx="27" cy="12" r="2"/><path d="M18 12V29M36 12V25"/>'
function icon(i){
 let a=['<rect x="12" y="6" width="30" height="22" rx="3" fill="#ffd18a"/><path d="M16 11H38" stroke="white"/>','<circle cx="27" cy="17" r="12" fill="#92c8ef"/><circle cx="23" cy="13" r="3" fill="white" stroke="none"/>','<path d="M6 18H48V24H6Z" fill="#c5d9e6"/>','<path d="M7 5V28H48Z" fill="#bfdae9"/>','<rect x="4" y="14" width="46" height="9" rx="2" fill="#eab66f"/><path d="M10 18h15m7 0h9"/>','<rect x="4" y="11" width="46" height="15" rx="7" fill="#99d9d0"/><circle cx="12" cy="18" r="4"/><circle cx="42" cy="18" r="4"/><path d="M20 18h14l-4 -3"/>','<path stroke="#7860aa" stroke-width="2.4" d="M4 17H10L13 6L18 28L23 6L28 28L33 6L38 28L42 17H50"/>',wheelIcon+'<path d="M27 3V0M32 24h8v7h-8Z" fill="#ffd18a"/>','<g transform="translate(0 33) scale(1 -1)">'+wheelIcon+'</g><path d="M27 23v10M32 7h9"/>','<g transform="translate(2 0) scale(.76)">'+wheelIcon+'</g><g transform="translate(11 34) scale(.76 -.76)">'+wheelIcon+'</g>']
 a.push('<rect x="23" y="2" width="8" height="31" fill="#b7ccda"/>','<path d="M4 4v26M4 13Q19 33 46 13"/><circle cx="46" cy="13" r="3" fill="#fbcc77"/>')
 return '<svg viewBox="0 0 54 35" fill="none" stroke="#435d74" stroke-width="1.7" stroke-linejoin="round">'+a[i]+'</svg>'
}
function type(o){return o.kind==='track'?o.board?4:o.belt?5:o.a===90?10:o.a?3:2:o.kind==='ball'?1:0}
function letter(i){return String.fromCharCode(65+base.items.slice(0,i).filter(o=>o.kind!=='track').length)}
function nameOf(i){let o=base.items[i];return names[type(o)]+' '+(o.kind==='track'?i+1:letter(i))+(o.rope?' · 轻绳':o.k?' · 弹簧':o.n?' · '+o.n+' 段绳':'')}
function focus(){return scene.items[selected]?.kind==='track'?scene.items.findIndex(b=>b.rail===selected):selected}
function say(t){clearTimeout(timer);$('toast').textContent=t;$('toast').style.display='block';timer=setTimeout(()=>$('toast').style.display='none',3000)}
function stop(){running=false;if(typeof raf!=='undefined')cancelAnimationFrame(raf);$('play').textContent='▶ 运行'}
function reset(reframe=false){
 stop();scene=copy(base);scene.items.forEach(b=>{if(b.n)b.start=b.s});elapsed=frame=0;frames=[scene]
 if(reframe)fit()
 $('toast').style.display='none';panel();update()
}
function commit(next,idx=selected,reframe=false){
 past.push(base);if(past.length>60)past.shift();future=[];base=next;selected=idx;reset(reframe)
}
function historyMove(from,to){if(!from.length)return;to.push(base);base=from.pop();selected=base.items.length-1;reset(true)}
function select(i){selected=i;panel();update()}
function project(x,y,r){
 let a=r.a*rad,d=x-r.x,e=y-point(r,0)[1],s=clamp(d*Math.cos(a)-e*Math.sin(a),0,r.L),[u,v]=point(r,s)
 return {s,d:Math.hypot(x-u,y-v)}
}
function attach(b,list,x,y,click=false){
 let best=click?Infinity:Math.max(.65,30/scale),id=-1,t=0
 list.forEach((r,i)=>{
  if(r.kind!=='track'||(r.board&&list.some(z=>z!==b&&z.rail===i)))return
  let {s,d}=project(x,y,r)
  if(click&&i===selected)d=-1
  if(d<best){id=i;best=d;t=click?r.L*.35:s}
 })
 if(id<0&&(b.k||b.n||b.rope))return
 if(id>=0&&list[id].board&&(b.k||b.n||b.rope))return
 b.x=x;b.y=y;b.rail=id;b.s=b.rope?Math.min(t,b.rope):t;b.vy=0
}
function add(j,pt){
 let n=copy(base),l=n.items,i=l.length;if(i>=100&&(j<6||j===10))return say('最多 100 个对象');let [x,y]=pt||[(w/2-cx)/scale,(cy-h/2)/scale]
 if(j<2){let b=block({kind:j?'ball':'block'});attach(b,l,x,y,!pt);l.push(b)}
 else if(j<6||j===10){
  let a=j===3?30:j===10?90:0,r=track(a,{x:x-4*Math.cos(a*rad),y:y-4*Math.sin(a*rad)-(pt?0:1),board:j===4?3:0,belt:j===5?2:0})
  l.push(r)
 }else{
  i=focus();let b=l[i]
  if(!b||b.rail<0||l[b.rail].board)return say('请先选中固定轨道上的物体')
  b.rope=j===11?Math.max(.01,b.s):0;b.k=j===6?10:0;b.n=[0,1,2,4][j-6]||0;b.l=l[b.rail].L/2
 }
 commit(n,i,true)
}
function field(key,text,unit,min,max,step='any',obj=base.items[selected]){
 return '<label><span>'+text+'</span><input type="number" data-key="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+Number(obj[key].toFixed(5))+'"><em>'+unit+'</em></label>'
}
function panel(){
 $('title').textContent=base.name;$('undo').disabled=!past.length;$('redo').disabled=!future.length
 $('count').textContent=base.items.length
 $('layers').innerHTML=base.items.map((o,i)=>'<button data-i="'+i+'" class="'+(i===selected?'on':'')+'">'+icon(type(o))+nameOf(i)+'</button>').join('')
 let b=base.items[selected],s='',f=field;$('del').disabled=!b
 if(b){
 s='<h4>'+nameOf(selected)+'</h4>'
 if(b.kind==='track'){
 s+=f('L','长度','m',1,100)+(!b.board?f('a','倾角','°',0,90)+f('belt','带速','m/s',-50,50):f('board','板质量','kg',.1,100))
 }else{
 let r=base.items[b.rail]
 s+=f('m','质量','kg',.1,100)+f('v',r?'初速度':'水平初速','m/s',-100,100)
 if(r)s+=f('s','距左端','m',0,r.L)+f('us','静摩擦因数','μₛ',0,3)+f('uk','动摩擦因数','μₖ',0,3)
 else s+=f('vy','竖直初速','m/s',-100,100)
 s+=f('F','外力','N',0,500)+f('angle',r?'相对坡面角':'水平夹角','°',-360,360)
 if(r){
 s+='<button id="toTrack">'+nameOf(b.rail)+' · 参数 ↗</button>'
 if(!r.board)s+='<label><span>倾角</span><input id="slope" type="range" min="0" max="90" step="0.5" value="'+r.a+'"><em id="degrees">'+r.a+'°</em></label>'
 }
 if(b.rope)s+='<hr>'+f('rope','绳长','m',.01,100)
 if(b.k)s+='<hr>'+f('k','劲度系数','N/m',.01,500)+f('l','原长','m',.01,100)+f('c','阻尼','N·s/m',0,10)
 if(b.n)s+='<hr>'+f('M','悬挂质量','kg',.1,100)+f('n','承重段数','段',1,4,1)
 if(b.n||b.k||b.rope)s+=' <button id="detach">解除连接</button>'
 }
 if(b.kind==='track'||b.rail<0)s+=f('x','横坐标','m',-500,500)+f('y','纵坐标','m',-500,500)
 }
 s+='<hr>'+f('g','重力加速度','m/s²',0,100,'any',base)
 $('fields').innerHTML=s
 if($('slope')){
  $('slope').oninput=e=>{
   stop();let a=+e.target.value
   $('degrees').textContent=a+'°'
   scene=copy(base);scene.items[b.rail].a=a;elapsed=frame=0;frames=[scene]
   for(let o of scene.items)if(o.n)o.start=o.s
   fit();update()
  }
  $('slope').onchange=e=>{e.stopPropagation();let n=copy(base);n.items[b.rail].a=+e.target.value;commit(n,selected,true)}
 }
 if($('toTrack'))$('toTrack').onclick=()=>select(b.rail)
 if($('detach'))$('detach').onclick=()=>{let n=copy(base);n.items[selected].rope=n.items[selected].k=n.items[selected].n=0;commit(n)}
}
$('fields').onchange=e=>{
 let a=e.target,k=a.dataset.key,n=copy(base),o=k==='g'?n:n.items[selected]
 if(!k)return
 if(!a.value||!a.checkValidity()){say('范围 '+a.min+' ～ '+a.max);return panel()}
 o[k]=+a.value
 let adjusted=o.uk>o.us;if(adjusted){if(k==='us')o.uk=o.us;else o.us=o.uk;say('已同步调整，使 μₛ ≥ μₖ')}
 if(o.rope&&o.s>o.rope)o.s=o.rope
 if(k==='L')n.items.forEach(b=>{if(b.rail===selected)b.s=Math.min(b.s,o.L)})
 commit(n,selected,['L','a','x','y','n'].includes(k));if(adjusted)say('已同步调整，使 μₛ ≥ μₖ')
}
function remove(){
 if(selected<0)return
 let n=copy(base),l=n.items
 for(let b of l)if(b.rail===selected){[b.x,b.y]=pos(b,l);b.rail=-1;b.rope=b.n=b.k=0}else if(b.rail>selected)b.rail--
 l.splice(selected,1);commit(n,l.length-1)
}
function data(sc,i){
 let b=sc.items[i];if(!b)return []
 let r=sc.items[b.rail],z=solve(b,r,sc.g),v=r?b.v:Math.hypot(b.v,b.vy)
 let s=r?b.s+(r.board?r.x-base.items[b.rail].x:0)-base.items[i].s:b.y-base.items[i].y
 if(base.items[i].rail<0){
  let A=(r?.a||0)*rad
  return [Math.hypot(b.v,b.vy),pos(b,sc.items)[1]-base.items[i].y,r?-z.a*Math.sin(A):z.ay,z.f,z.N,b.m*v*v/2]
 }
 return [v,s,z.a,z.f,z.N,b.m*v*v/2]
}
function samples(){
 let i=focus()
 return i<0?[]:frames.map((sc,j)=>[j/60,...data(sc,i)])
}
function chart(){
 if($('plot').hidden)return
 let [W,H]=prepare(graph),a=samples(),j=$('metric').selectedIndex+1
 if(!a.length||H<10)return
 let t=Math.max(2,(a.length-1)/60),values=a.map(d=>d[j]),lo=Math.min(0,...values),hi=Math.max(0,...values)
 if(hi-lo<.01)hi=lo+1
 const x=u=>49+u/t*(W-77),y=v=>10+(hi-v)/(hi-lo)*(H-32)
 for(let k=0;k<=2;k++){let v=lo+k*(hi-lo)/2;line([[49,y(v)],[W-28,y(v)]],'#dae5ec');label(num(v),41,y(v),'#64798b',11,'right')}
 for(let k=0;k<=4;k++){let u=t*k/4;label(+u.toFixed(2)+'',x(u),H-8,'#64798b',11)}
 label('s',W-7,H-8)
 let p=a.map(d=>[x(d[0]),y(d[j])]);line(p,green,2.3);line([[x(elapsed),8],[x(elapsed),H-20]],'#5da9a3',1,[4,3]);dot(...p[frame],4,green,'white')
}
function update(){
 $('clock').textContent=elapsed.toFixed(3)+' s';$('time').max=frames.length-1;$('time').value=frame
 let i=focus(),b=scene.items[i],s=''
 if(b){
 let r=scene.items[b.rail],z=solve(b,r,scene.g),[v,d]=data(scene,i)
 let row=(t,a,u,col=ink)=>'<div class="row"><span style="color:'+col+'">'+t+'</span><b>'+num(a)+' '+u+'</b></div>'
 s='<hr><div class="row"><h3>实时读数 · '+letter(i)+'</h3><b class="status">'+(z.air&&r?'脱离边界':z.status)+'</b></div>'+row(r?'速度 v':'速率',r?b.v:v,'m/s')+row(r?'加速度 a':'竖直加速度',z.a,'m/s²')+row('重力 G',z.W,'N',red)+row('支持力 N',z.N,'N',blue)+row('摩擦力 f',z.f,'N',orange)
 if(b.k)s+=row('弹簧与阻尼',z.E,'N',purple)
 if(b.rope)s+=row('张力 T',z.T||0,'N',green)
 if(b.n)s+=row('悬挂端位移 ↓',(b.s-b.start)/b.n,'m')+row('张力 T',z.T,'N',green)+row('悬挂端速度 ↓',b.v/b.n,'m/s')
 if(r?.board)s+=row('木板速度',r.u||0,'m/s')
 if(r)s+=row('沿面合力',z.Q,'N')+row('最大静摩擦力',b.us*z.N,'N')+'<small>沿面向右为正 · 外力角逆时针为正</small>'
 else s+='<small>横轴向右、纵轴向上为正。图像显示速率、竖直位移及竖直加速度。</small>'
 }
 $('live').innerHTML=s;draw();chart()
}
function advance(){
 if(!scene.items.some(o=>o.kind!=='track')){stop();say('请添加运动物体');return}
 if(frame<frames.length-1){scene=frames[++frame];elapsed=frame/60;return}
 if(frame>=3600){stop();say('已记录 60 秒，复位后可重新开始');return}
 let next=copy(scene),msg,notice
 for(let j=0;j<4&&!msg;j++){
  msg=step(next)
  if(msg?.startsWith('已接触')){notice=msg;msg=null}
 }
 msg=msg||notice
 if(msg){stop();say(msg);if(!msg.startsWith('已接触')){
   if(msg==='已到轨道端点'||msg==='悬挂端已到上限')say(msg+'，保留最后完整帧')
   return
  }}
 scene=next;frames.push(next);elapsed=++frame/60
}
var raf;let last,carry
function loop(now){
 if(!running)return
 carry+=Math.min((now-last)/1000,.1)*parseFloat($('rate').value)*60;last=now
 if(carry>=1){while(carry>=1&&running){advance();carry--}update()}
 if(running)raf=requestAnimationFrame(loop)
}
$('play').onclick=()=>{if(running)return stop();running=true;$('play').textContent='Ⅱ 暂停';last=performance.now();carry=0;raf=requestAnimationFrame(loop)}
$('reset').onclick=()=>reset(true)
$('step').onclick=()=>{stop();advance();update()}
function seek(t){stop();frame=clamp(Math.round(t),0,frames.length-1);elapsed=frame/60;scene=frames[frame];update()}
$('time').oninput=e=>seek(+e.target.value)
graph.onclick=e=>seek((e.offsetX-49)/(graph.clientWidth-77)*Math.max(120,frames.length-1))
$('metric').onchange=chart
$('chartToggle').onclick=()=>{$('plot').hidden=!$('plot').hidden}
function coords(e){let a=world.getBoundingClientRect();return [e.clientX-a.left,e.clientY-a.top]}
function real([x,y]){return [(x-cx)/scale,(cy-y)/scale]}
let drag
world.onpointerdown=e=>{
 let [x,y]=coords(e),hit=handles.slice().reverse().find(([a,b,c,d,i])=>{
 let t=clamp(((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2||1),0,1)
 return Math.hypot(x-a-(c-a)*t,y-b-(d-b)*t)<(a===c?Math.max(17,scale*.55):20)
 })
 let i=hit?hit[4]:-1
 if(i>=0){stop();select(i)}
 drag={x,y,cx,cy,i,original:scene};world.setPointerCapture(e.pointerId)
}
world.onpointermove=e=>{
 if(!drag)return
 let [x,y]=coords(e),dx=x-drag.x,dy=y-drag.y,i=drag.i
 if(!drag.moved&&Math.hypot(dx,dy)<5)return
 drag.moved=true;auto=false
 if(i<0){cx=drag.cx+dx;cy=drag.cy+dy}
 else{
  scene=copy(base);let b=scene.items[i]
  if(b.kind==='track'){b.x+=dx/scale;b.y-=dy/scale}
  else attach(b,scene.items,...real([x,y+.32*scale]))
 }
 draw()
}
world.onpointerup=()=>{if(drag?.moved&&drag.i>=0)commit(scene);drag=null}
world.onpointercancel=()=>{if(drag)scene=drag.original;drag=null;draw()}
function zoom(k,x=w/2,y=h/2){auto=false;k=clamp(scale*k,1,800)/scale;cx=x+(cx-x)*k;cy=y+(cy-y)*k;scale*=k;draw()}
world.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?.88:1.14,...coords(e))}
$('plus').onclick=()=>zoom(1.2);$('minus').onclick=()=>zoom(1/1.2);$('fit').onclick=()=>{fit();draw()}
for(let id of ['forces','grid','net','velocity','parts'])$(id).onclick=()=>{$(id).classList.toggle('on',flags[id]=!flags[id]);draw()}
$('kit').innerHTML=names.map((n,i)=>'<button>'+icon(i)+n+'</button>').join('')
Array.from($('kit').children).forEach((el,j)=>{
 let start
 el.onpointerdown=e=>{start=[e.clientX,e.clientY];el.setPointerCapture(e.pointerId)}
 el.onpointerup=e=>{
  if(!start)return
  let [x,y]=coords(e)
  if(x>=0&&x<w&&y>=0&&y<h)add(j,real([x,y]))
  else if(Math.hypot(e.clientX-start[0],e.clientY-start[1])<9)add(j)
  start=null
 }
 el.onclick=e=>{if(e.detail===0)add(j)}
})
$('layers').onclick=e=>{let a=e.target.closest('button');if(a)select(+a.dataset.i)}
$('del').onclick=remove;$('undo').onclick=()=>historyMove(past,future);$('redo').onclick=()=>historyMove(future,past)
$('blank').onclick=()=>commit(preset(-1),-1,true)
function download(name,text){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/octet-stream'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)
}
$('csv').onclick=()=>download('PhysLab.csv','\ufeff时间(s),速度或速率(m/s),位移(m),加速度(m/s²),摩擦力(N),支持力(N),动能(J)\n'+samples().map(d=>d.join(',')).join('\n'))
$('save').onclick=()=>download('PhysLab-'+base.name+'.json',JSON.stringify(base,null,2))
$('load').onclick=()=>$('file').click()
function validate(n){
 const ok=(x,l,h)=>Number.isFinite(x)&&x>=l&&x<=h
 if(typeof n.name!=='string'||!ok(n.g,0,100)||!Array.isArray(n.items)||n.items.length>100)return false
 return n.items.every(o=>{
  if(!ok(o.x,-1e4,1e4)||!ok(o.y,-1e4,1e4))return false
  if(o.kind==='track')return !o.n&&!o.rope&&!o.k&&ok(o.a,0,90)&&ok(o.L,1,100)&&ok(o.belt,-50,50)&&!o.u&&o.rail===undefined&&(o.board===0||ok(o.board,.1,100)&&!o.a&&!o.belt&&n.items.filter(b=>n.items[b.rail]===o).length<=1)
  let r=n.items[o.rail]
  return ['block','ball'].includes(o.kind)&&ok(o.m,.1,100)&&ok(o.uk,0,o.us)&&ok(o.us,0,3)&&ok(o.n,0,4)&&Number.isInteger(o.n)&&ok(o.k,0,500)&&!(o.k&&o.n)&&ok(o.rope,0,100)&&(!o.rope||!o.k&&!o.n&&o.s<=o.rope)&&ok(o.l,.01,100)&&ok(o.M,.1,100)&&ok(o.c,0,10)&&ok(o.F,0,500)&&ok(o.angle,-360,360)&&ok(o.v,-100,100)&&ok(o.vy,-100,100)&&Number.isInteger(o.rail)&&ok(o.s,0,100)&&(o.rail===-1?!o.k&&!o.n&&!o.rope:r?.kind==='track'&&o.s<=r.L&&(!r.board||!o.k&&!o.n&&!o.rope))
 })
}
$('file').onchange=async e=>{
 try{let n=JSON.parse(await e.target.files[0].text());if(!validate(n))throw Error();commit(n,n.items.length-1,true)}catch{say('场景格式或参数有误，未替换当前实验')}
 e.target.value=''
}
let modal=document.querySelector('dialog')
function dialog(t,s){$('heading').textContent=t;$('content').innerHTML=s;modal.showModal()}
$('close').onclick=()=>modal.close()
$('examples').onclick=()=>{
 dialog('经典实验 · '+models.length,'<div class="cards">'+models.map(([n,d],i)=>'<button data-id="'+i+'"><b>'+('0'+(i+1)).slice(-2)+'　'+n+'</b><small>'+d+'</small></button>').join('')+'</div>')
 $('content').querySelectorAll('button').forEach(el=>el.onclick=()=>{commit(preset(+el.dataset.id),1,true);modal.close();document.querySelectorAll('aside').forEach(a=>a.classList.remove('open'))})
}
$('help').onclick=()=>dialog('PhysLab 1.0　使用说明',`
<p><b>快速开始</b>　打开实验库选择模型，按空格运行或暂停，点击 ▷│ 前进 1/60 秒。拖动时间条回看，↺ 返回起点。</p>
<p><b>自由搭建</b>　新建空白场景，先放轨道再放物块。拖到轨道附近自动吸附，拖动轨道表面可整体移动。选中物块再点弹簧或滑轮，连件自动安装在左端或右端。拖空白平移，滚轮缩放。点击参数面板中的轨道名称调整倾角和带速，角度 90° 为竖墙，角度 0 为水平，带速 0 为普通轨道。修改参数或摆放时从初态重算。保存仅记录初态。</p>
<p><b>读图</b>　G 重力，N 支持力，f 摩擦力，T 张力，F 外力，Fₛ 弹簧及阻尼。虚线表示分量、合力或速度，重叠时可单独打开。短箭头设有可见下限，数值以读数为准。沿轨道向右为正，外力角从轨道向右方向逆时针计量。F 为正值，反向用 180°。</p>
<p><b>模型边界</b>　物块与球都按质点处理，彼此不碰撞。木板在光滑地面上只承载一个物体。轨道端点、松绳和脱离边界暂停。理想绳与滑轮无质量、无摩擦，承重段数 n，悬挂端向下速度 v/n。独立轻绳左端固定，绷紧时消除向外速度，先用接触摩擦再由绳承受剩余外拉力。每个物块可连接一组绳或一根弹簧。抛体接触固定轨道时结束飞行，继续运行切换到沿面模型。图像最多记录 60 秒。</p>`)
for(let [btn,id,other] of [['tools','left','right'],['params','right','left']])$(btn).onclick=()=>{$(other).classList.remove('open');$(id).classList.toggle('open')}
$('full').onclick=async()=>{
 let on=document.body.classList.toggle('show');$('full').textContent=on?'退出':'全屏'
 try{if(on)await document.documentElement.requestFullscreen();else if(document.fullscreenElement)await document.exitFullscreen()}catch{}
}
document.onfullscreenchange=()=>{if(!document.fullscreenElement){document.body.classList.remove('show');$('full').textContent='全屏'}}
document.onkeydown=e=>{
 if(modal.open||['INPUT','SELECT'].includes(e.target.tagName))return
 if(e.code==='Space'){e.preventDefault();$('play').click()}
 if(e.key==='Delete')remove()
 if(e.ctrlKey&&e.key==='z')$('undo').click()
 if(e.ctrlKey&&e.key==='y')$('redo').click()
}
reset(true)
new ResizeObserver(()=>{if(auto)fit();update()}).observe(world)
