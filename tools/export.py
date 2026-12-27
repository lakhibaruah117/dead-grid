import threading,http.server,functools,json,base64,os,shutil,time
from playwright.sync_api import sync_playwright
O='/home/claude/unity/export/raw';shutil.rmtree(O,ignore_errors=True);os.makedirs(O)
def sv(n,k,d):open(f'{O}/{n}','wb' if k==0 else 'ab').write(base64.b64decode(d))
H=functools.partial(type('Q',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda s,*a:None}),directory='/home/claude/game/build');srv=http.server.ThreadingHTTPServer(('127.0.0.1',8795),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);pg=b.new_page(viewport={'width':320,'height':180});pg.on('pageerror',lambda e:print('E',str(e)[:300]));pg.expose_function('pySave',sv)
    pg.goto('http://127.0.0.1:8795/index.html');pg.wait_for_function("document.body.dataset.mode==='title'",timeout=80000);t=time.time()
    i=pg.evaluate(open('/home/claude/unity/export/export.js').read());json.dump(i,open(O+'/info.json','w'));print(round(time.time()-t),'s');print(json.dumps({k:v for k,v in i.items() if k not in('mats',)})[:3500]);b.close()
