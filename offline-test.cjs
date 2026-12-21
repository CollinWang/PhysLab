const fs=require("fs")
const html=fs.readFileSync('PhysLab-1.0.html','utf8')
const js=html.split('<script>')[1].split('</script>')[0]
new Function(js)
const mock=fs.readFileSync('smoke.cjs','utf8').split('eval(')[0]
eval(mock+';\n'+js+`
assert(el.live.innerHTML.includes('2.40'))
el.step.onclick()
assert.equal(el.clock.textContent,'0.017 s')
el.reset.onclick()
assert.equal(el.clock.textContent,'0.000 s')
console.log('Offline JS init / step / reset PASS')
`)
