from playwright.sync_api import sync_playwright
from pathlib import Path
import os
def launch(p):
 return p.chromium.launch(executable_path=os.getenv("CHROME","/tmp/chromium"),args=['--no-sandbox','--disable-gpu'])
url=Path('index.html').resolve().as_uri()
if __name__=='__main__':
 with sync_playwright() as p:
  b=launch(p)
  t=b.new_page(viewport={'width':1280,'height':800})
  t.on('pageerror',lambda e:print(e))
  t.goto(url)
  t.wait_for_timeout(200)
  t.screenshot(path='../pc.png')
  t.locator('#next').click()
  t.locator('#next').click()
  t.locator('#next').click()
  t.locator('#next').click()
  t.screenshot(path='../pc2.png')
  t.set_viewport_size({'width':390,'height':844})
  t.wait_for_timeout(200)
  t.screenshot(path='../mobile.png')
  t.locator('#rigid').click()
  t.screenshot(path='../r.png')
