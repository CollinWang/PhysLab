const fs=require('fs'),assert=require('node:assert/strict')
eval(fs.readFileSync('physics.js','utf8')+`
let count=0
function near(name,actual,expected,tol=1e-7){
 assert(abs(actual-expected)<=tol,name+' '+actual+' vs '+expected)
 console.log(++count,name,actual.toFixed(8),'expected',expected.toFixed(8))
}
function run(i,seconds,edit=()=>{}){
 let p=preset(i),[r,b]=p.items
 edit(b,r);b.start=b.s
 for(let j=0;j<Math.round(seconds/dt);j++){let msg=step(p);if(msg)throw Error(msg)}
 return {...b,...solve(b,r,p.g),r}
}
near('斜面支持力',run(0,0).N,10*Math.sqrt(3))
near('粗糙斜面加速度',run(0,1).v,5-1.5*Math.sqrt(3))
near('光滑斜面位移',run(1,1).s-3.1,2.5)
near('静摩擦平衡',run(2,20).v,0)
near('静摩擦大小',run(2,1).f,-20*Math.sin(Math.PI/10))
near('上滑转下滑',run(3,1).v,(1-5/(5+1.5*Math.sqrt(3)))*(5-1.5*Math.sqrt(3)))
near('水平拉力',run(4,1).v,2)
near('斜向拉力',run(5,0).N,20-12*Math.sin(35*rad))
near('传送带共速',run(6,2).v,3)
near('传送带位移',run(6,2).s-.6,4.5)
near('倾斜带静摩擦',run(7,0,b=>b.v=-2).f,-20*Math.sin(16*rad))
let osc=run(8,30)
near('振子位置',osc.s,4+2*Math.cos(Math.sqrt(8)*30),1e-6)
near('振子总能量',osc.v**2+8*(osc.s-4)**2,32,1e-6)
near('阻尼振子速度',run(9,1).v,-16/2.8*Math.exp(-.4)*Math.sin(2.8),1e-6)
for(let n of [1,2,3,4]){
 let p=run(10,1,b=>{b.n=n;b.M=n*1.5})
 let a=9/(2+1.5/n)
 near('滑轮 '+n+' 段加速度',p.v,a)
 near('滑轮 '+n+' 段张力',p.T,2*a+6)
}
near('自由落体高度',run(13,.5).y,3.75)
near('平抛水平距离',run(14,.5).x+3,2.5)
let board=run(15,1)
near('板块末速',board.v,1.6)
near('板块动量',2*board.v+3*board.r.u,8)
near('匀速运动',run(16,3).s,3.5)
near('零重力',solve(block(),track(),0).a,0)
near('共速后仍下滑',run(7,0,(b,r)=>{r.a=45;b.v=-2}).a,7/Math.sqrt(2))
near('反向带速',run(6,1,(b,r)=>{r.belt=-1;b.s=4}).v,-1)
near('绷紧绳长',run(18,2).s,4)
near('轻绳张力',run(18,2).T,10-3*Math.sqrt(3))
near('竖墙支持力',run(19,1).N,60)
near('竖墙静摩擦',run(19,1).f,-20)
console.log('PASS',count)
`)
