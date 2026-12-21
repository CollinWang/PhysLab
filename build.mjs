import fs from 'node:fs'
import {build} from 'esbuild'
let read=n=>fs.readFileSync(n,'utf8')
let js=(await build({entryPoints:['app.mjs'],write:false,bundle:true,format:'iife',minify:true,define:{LEGACY:JSON.stringify(read('PhysLab-1.0.html'))}})).outputFiles[0].text
let html=read('layout.html').replace('/*CSS*/',()=>read('ui.css')).replace('/*JS*/',()=>js.replace(/<\/script/gi,'<\\/script'))+'\n<!-- '+read('Matter-LICENSE.txt')+' -->'
fs.writeFileSync('index.html',html)
