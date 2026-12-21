const fs=require('fs'),assert=require('node:assert/strict'),{createCanvas}=require('@napi-rs/canvas')
const el={},noop=()=>{},devicePixelRatio=1,requestAnimationFrame=noop,cancelAnimationFrame=noop
class ResizeObserver{observe(){}}
function element(id){
 let e=['world','graph'].includes(id)?createCanvas(800,460):{}
 return Object.assign(e,{clientWidth:800,clientHeight:id==='graph'?130:460,style:{},selectedIndex:0,children:[],classList:{toggle:noop},getBoundingClientRect:()=>({left:0,top:0}),setPointerCapture:noop})
}
const document={getElementById:id=>el[id]??=element(id),querySelector:()=>({})}
eval(['physics','render','app'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+`
for(let i=0;i<models.length;i++){
 commit(preset(i),1,true);assert(validate(base))
 for(let j=0;j<90;j++)advance()
 update()
 assert(samples().flat().every(Number.isFinite))
 seek(0)
 if([0,12,17].includes(i))fs.writeFileSync('view'+i+'.png',world.toBuffer('image/png'))
}
commit(preset(-1),-1,true);add(3);add(0)
assert.equal(base.items[1].rail,0)
let [x,y]=handles.at(-1)
world.onpointerdown({clientX:x,clientY:y})
world.onpointermove({clientX:x+80,clientY:y+46})
world.onpointerup()
assert(base.items[1].s>3)
add(6);assert.equal(base.items[1].k,10);add(9);assert.equal(base.items[1].n,4)
remove();assert.equal(base.items.length,1);$('undo').onclick();assert.equal(base.items.length,2)
$('step').onclick();assert.equal(frame,1);$('reset').onclick();assert.equal(frame,0)
assert(validate(JSON.parse(JSON.stringify(base))))
assert(!validate({name:'x',g:10,items:[track(91)]}))
console.log('20 scene renders, finite samples, drag, attach, delete, undo, single step, reset, validation PASS')
`)
