from pathlib import Path
s=Path('index.html').read_text()
s=s.replace('<link rel="stylesheet" href="style.css">','<style>'+Path('style.css').read_text()+'</style><body>')
js='\n'.join(Path(k+'.js').read_text() for k in ('physics','render','app'))
assert '</script' not in js
s=s.split('<script src=')[0]+'<script>\n;(()=>{\n'+js+'\n})();\n</script></body></html>'
Path('PhysLab-1.0.html').write_text(s)
