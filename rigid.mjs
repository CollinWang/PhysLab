import Matter from 'matter-js'
import {D,H,kinds} from './mechanics.mjs'
const {Bodies,Engine,Composite,Body,Events}=Matter,P=100
export function item(type,x,y,p={}){
 const [w,h,m,fixed]=({block:[1,.8,1,false],ball:[.8,.8,1,false],cart:[1.6,.8,2,false],board:[5,.32,3,false],ground:[14,.5,10,true],wall:[.35,4,5,true],ramp:[5,.25,5,true]})[type]
 return {type,x,y,w,h,m,fixed,v:0,vy:0,mu:.35,e:0,a:type==='ramp'?20:0,F:0,lock:type==='cart',...p}
}
const box=(x,y,p)=>item('block',x,y,p),ground=()=>item('ground',0,0,{mu:0})
export function rigidLessons(){
 const demo=(name,...objects)=>({mode:'rigid',name,g:10,objects:[...objects,ground()]})
 return [
 demo('三层物块',box(0,-2.25),box(0,-1.45,{m:2,w:1.6}),box(0,-.65,{m:3,w:2.3})),
 demo('木板滑脱',box(-1.6,-.97,{v:9,mu:.05}),item('board',0,-.41)),
 demo('小车碰撞',item('cart',-3,-.65,{v:4,e:1,mu:0}),item('cart',2,-.65,{e:1,mu:0})),
 demo('小球反弹',item('ball',0,-4.5,{e:.82})),
 demo('斜台与木块',box(-4,-4.8,{a:24,mu:0}),item('ramp',-2.4,-2,{a:24,mu:0})),
 demo('拉动底层',box(-1,-2.25),box(-1,-1.45,{m:2,w:1.6}),box(-1,-.65,{m:3,w:2.3,F:42,mu:.002})),
 demo('小球落上小车',item('ball',0,-3.8,{e:.4}),item('cart',-1.6,-.65,{v:2,w:3}))
 ]
}
export function prepareRigid(c){
 const engine=Engine.create({positionIterations:14,velocityIterations:12})
 engine.gravity.scale=c.g*P/1e6
 const bodies=c.objects.map((o,i)=>{
  const opts={label:kinds[o.type]+(i+1),angle:o.a*D,frictionAir:0,friction:o.mu,frictionStatic:1,restitution:o.e,slop:.005}
  let b=o.type==='ball'?Bodies.circle(P*o.x,P*o.y,P*o.w/2,opts,60):Bodies.rectangle(P*o.x,P*o.y,P*o.w,P*o.h,opts)
  Body.setMass(b,o.m)
  if(o.lock)Body.setInertia(b,Infinity)
  if(o.fixed){Body.setStatic(b,true);b.friction=o.mu;b.restitution=o.e}
  else Body.setVelocity(b,{x:o.v*P/60,y:o.vy*P/60})
  Composite.add(engine.world,b)
  return b
 })
 const state={t:0,events:[],bodies,engine}
 Events.on(engine,'collisionStart',({pairs})=>{
  for(let pair of pairs){let {bodyA:a,bodyB:b}=pair; if((a.label+b.label).includes('小车')&&(a.label+b.label).includes('地面'))pair.restitution=0;
   if(state.t<H&&Math.hypot(a.velocity.x-b.velocity.x,a.velocity.y-b.velocity.y)<.2)continue
   if(state.events.length<200)state.events.push({name:a.label+' · '+b.label+' 接触',t:state.t+H})
  }
 })
 return state
}
export function rigidStep(c,b){
 b.bodies.forEach((body,i)=>{body.force.x=c.objects[i].F*P/1e6})
 Engine.update(b.engine,H*1000);b.t+=H
}
export function snapshot(c,b){
 let objects=b.bodies.map((body,i)=>{
  const v=Body.getVelocity(body),vx=v.x*60/P,vy=v.y*60/P,o=c.objects[i],omega=Body.getAngularVelocity(body)*60
  return {x:body.position.x/P,y:body.position.y/P,a:body.angle,vx,vy,v:Math.hypot(vx,vy),K:o.m*(vx**2+vy**2)/2+(Number.isFinite(body.inertia)?body.inertia*omega**2/(2*P*P):0)}
 })
 return {t:b.t,objects}
}
// Only for a static column with one supporting horizontal face per load.
export function support(c,objects,i){
 let o=objects[i],p=c.objects[i]
 if(p.fixed||p.type==='ball'||Math.abs(o.a)>.005||o.v>.025||p.F)return null
 const below=k=>objects.reduce((a,z,j)=>{
  let q=c.objects[j],s=objects[k],r=c.objects[k]
  if(z.y>s.y&&Math.abs(z.x-s.x)<(q.w+r.w)/2&&Math.abs(z.y-s.y-(q.h+r.h)/2)<.015&&Math.abs(z.a)<.005&&z.v<.025)a.push(j)
  return a
 },[])
 if(below(i).length!==1)return null
 let W=p.m*c.g
 for(let k=0;k<objects.length;k++)if(below(k).includes(i)){
  let v=support(c,objects,k);if(v==null)return null;W+=v
 }
 return W
}
