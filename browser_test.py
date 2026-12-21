from preview import *
from tempfile import TemporaryDirectory
from pathlib import Path
import json
errors=[]
with sync_playwright() as p, TemporaryDirectory() as tmp:
 b=launch(p)
 def make(w,h,touch=False):
  t=b.new_page(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch,accept_downloads=True)
  t.set_default_timeout(2800)
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
  t.goto(url)
  t.wait_for_selector('#live h3',state='attached')
  assert t.evaluate('document.documentElement.scrollWidth <= innerWidth')
  return t
 t=make(1366,768)
 def hit(k):
  t.locator('#'+k).click()
  if k=='blank' and t.locator('[data-first=flat]').is_visible():t.locator('[data-first=flat]').click()
 def has(s):assert s in t.inner_text('#live'),t.inner_text('#live')
 def save(id='save'):
  with t.expect_download() as d:hit(id)
  f=Path(tmp)/d.value.suggested_filename
  d.value.save_as(f)
  return f
 for j in range(4):hit('next')
 has('0.40 m');has('0.00 m/s');has('-40.00 N')
 assert t.inner_text('#clock')=='2.407 s'
 hit('prev');assert t.inner_text('#clock')=='2.250 s'
 hit('next');hit('next');has('-4.00 m/s')
 hit('reset');t.select_option('#pause','最大压缩');t.select_option('#rate','5×')
 hit('play');t.wait_for_function("document.getElementById('play').innerText.includes('运行')")
 has('0.40 m');has('0.00 m/s')
 assert len(save('csv').read_text().splitlines())>140
 f=save();hit('blank');t.locator('#file').set_input_files(f);t.wait_for_selector('#layers button[data-i="3"]')
 t.select_option('#pause','')
 print('PASS event stepping, exact peak, auto stop, CSV, JSON')
 for i in range(18):
  hit('examples');t.locator('[data-id="'+str(i)+'"]').click()
  hit('step');assert t.inner_text('#clock')!='0.000 s'
  assert 'NaN' not in t.inner_text('#live')
  for k in ('forces','speed','trail'):hit(k);hit(k)
  hit('reset')
 print('PASS 18 presets step, readings, toggles, reset')
 hit('classic')
 old=t.frame_locator('#old')
 for i in range(20):
  old.locator('#examples').click();old.locator('[data-id="'+str(i)+'"]').click()
  old.locator('#step').click()
  assert old.locator('#clock').inner_text()=='0.017 s'
  assert 'NaN' not in old.locator('#live').inner_text()
  old.locator('#reset').click()
 hit('back')
 print('PASS 20 classic experiments')
 hit('rail');hit('blank')
 def kit(k):t.locator('#kit [data-type="'+k+'"]').click()
 kit('belt');kit('flat');kit('spring')
 n=json.loads(save().read_text());assert [o['x'] for o in n['rs']]==[0,3,7,8]
 hit('undo');assert t.locator('#layers button').count()==4
 hit('redo');assert t.locator('#layers button').count()==5
 t.locator('#layers button[data-i="1"]').click()
 t.locator('[data-k=L]').fill('5');t.locator('[data-k=L]').press('Enter')
 assert [o['x'] for o in json.loads(save().read_text())['rs']]==[0,3,8,9]
 def drag(x,y,u,v):
  t.mouse.move(x,y);t.mouse.down();t.mouse.move(u,v,steps=8);t.mouse.up()
 def screen():
  box=t.locator('#world').bounding_box()
  return box['x']+box['width']/2,box['y']+box['height']/2+43,t.locator('#ruler').bounding_box()['width']/float(t.inner_text('#ruler').split()[0])
 hit('blank');kit('belt')
 x,y,k=screen();x+=1.5*k
 drag(x,y,x+45,y+70)
 assert abs(json.loads(save().read_text())['rs'][1]['y'])>.2
 drag(x+45,y+70,x+4,y+2)
 assert json.loads(save().read_text())['rs'][1]['y']==0
 print('PASS append, linked resize, undo, redo, drag break and snap')
 hit('rigid');hit('blank');kit('block');kit('block')
 n=json.loads(save().read_text());assert abs(n['objects'][2]['y']+1.45)<1e-8
 hit('project');t.wait_for_timeout(100);hit('project')
 print('PASS rigid stacking, classroom view')
 for w,h in [(390,844),(360,740),(768,1024),(1024,768),(1280,720),(1920,1080)]:
  m=make(w,h,w<900)
  assert m.locator('#world').bounding_box()['height']>210
  for id in ['#project','#plotToggle','#grid']:
   bb=m.locator(id).bounding_box();assert bb['x']+bb['width']<=w+1,(w,id,bb)
  if w<900:
   m.locator('#equip').tap();m.locator('#kit [data-type="flat"]').tap()
   assert m.locator('#layers button').count()==6
   m.locator('#info').tap();assert m.locator('#fields').is_visible()
   m.locator('#info').tap();m.locator('#step').tap()
   assert m.inner_text('#clock')=='0.017 s'
  m.close()
  print('PASS viewport',w,h)
 assert not errors,errors
 print('PASS no uncaught script errors or network requests')
