import {lessons,rail,start,tick,sample,point,end,near,H,chain} from './mechanics.mjs'
import {prepareRigid,rigidLessons,rigidStep,snapshot,support} from './rigid.mjs'
import assert from 'node:assert/strict'
let checks=0
function check(t,u,w,tol=1e-7){assert(Math.abs(u-w)<=tol,t+' '+u+' expected '+w);checks++;console.log('✓',t,Number(u.toFixed(9)))}
function sim(i,t=5,edit=()=>{}){
 let c=lessons()[i];edit(c)
 let b=start(c)
 for(let j=0;j<Math.round(t/H);j++)tick(c,b)
 return {...sample(c,b),events:b.events}
}
let v=sim(0),e=v.events
check('01 斜面末速',e[0].v,6);check('进入带面',e[0].t,1.2)
check('02 首次离带速度',e[1].v,4);check('离开带面',e[1].t,2)
check('向带侧传递后生热',e[1].Q,6)
check('03 首次接触弹簧',e[2].t,2.25)
check('最大压缩时刻',e[3].t,2.25+Math.PI/20)
check('最大压缩量',e[3].s,.4);check('压缩极值速度',e[3].v,0)
check('分离速度',e[4].v,-4);check('反弹回带',e[5].t,2.5+Math.PI/10)
check('反向减速至零',e[6].t,4.1+Math.PI/10)
check('反向滑行距离',4-e[6].s,3.2)
check('驱动功',sim(0,2).drive,-4)
check('45秒多次往返收支',sim(0,45).error,0,1e-6)
check('04 弹簧推上斜面',sim(3,.65).i,0)
check('05 分段摩擦停止位置',sim(4,2).s,2.4)
check('06 离轨时间',sim(5).events[1].t,1.2+2/6)
check('抛体着陆',sim(5).events[2].t,1.2+2/6+Math.sqrt(.4))
check('法向落地损失',sim(5,2.5).impact,20)
check('07 圆弧出口速率',sim(6).events[1].v,Math.sqrt(36+20*(1-Math.cos(Math.PI/6))*12/Math.PI),1e-5)
check('圆弧能量差',sim(6,1.5).error,0)
check('08 弹簧往返时长',sim(7).events[2].t-.75,Math.PI/10)
check('09 第二条带终速',sim(8,2.5).v,1)
check('同向共速',sim(2,3).v,2)
check('静摩擦平衡',sim(10,20).v,0)
check('折角投影',sim(1,1.4,c=>c.loss=true).v,6*Math.cos(Math.PI/6))
check('挡板反弹',sim(9,1.5).v,-2.1)
check('挡板能量差',sim(9,1.5).error,0)
check('光滑上抛回落',sim(1,1,c=>{c.s=2;c.v=-2}).v,3)
let c=lessons()[0]
check('正向接头',near(c.rs,1,1),2);check('反向接头',near(c.rs,1,-1),0)
c.rs[1].x+=.01;check('有隙断开',near(c.rs,0,1),-1)
let machines=rigidLessons()
function run(j,t){
 let c=machines[j],b=prepareRigid(c)
 for(let k=0;k<Math.round(t/H);k++)rigidStep(c,b)
 return snapshot(c,b).objects
}
let stack=run(0,4)
for(let j=0;j<3;j++){check('10 叠放支承 '+j,support(machines[0],stack,j),[10,30,60][j]);check('堆叠漂移 '+j,stack[j].x,0,.01)}
let slide=run(1,1)
check('11 滑离木板',+(slide[0].x>slide[1].x+3),1)
check('木块着地',slide[0].y,-.65,.04)
let carts=run(2,1.3)
check('12 碰撞前车速度',carts[0].vx,0,.01);check('碰撞后车速度',carts[1].vx,4,.01)
check('小车总动量',2*(carts[0].vx+carts[1].vx),8,.02)
check('地面反弹方向',Math.sign(run(3,1)[0].vy),-1)
check('底层抽离',+(run(5,1)[2].x-run(5,1)[0].x>1),1)
for(let i=0;i<lessons().length;i++)assert(Object.values(sim(i)).filter(v=>typeof v==='number').every(Number.isFinite))
for(let i=0;i<machines.length;i++)assert(run(i,3).every(z=>Object.values(z).every(Number.isFinite)))
console.log(checks,'numeric checks passed, 18 finite preset checks passed')
