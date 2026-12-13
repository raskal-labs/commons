from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json, os, threading, tempfile
BASE=Path(__file__).resolve().parent
SEED=json.loads((BASE/'seed.json').read_text())
HTML=(BASE/'index.html').read_bytes()
STORE=Path(os.environ.get('STATE_DIRECTORY','/var/lib/commons-world-notes'))/'draft.json'
LOCK=threading.Lock()
PREFIX='/world-notes/'
def current():
    return json.loads(STORE.read_text()) if STORE.exists() else {'revision':0,'entries':SEED,'general':''}
def valid(d):
    if type(d) is not dict or set(d)!= {'revision','entries','general'} or type(d['revision']) is not int or d['revision']<0:return False
    def text(v,n):return type(v) is str and len(v)<=n
    if not text(d['general'],2000) or type(d['entries']) is not list or len(d['entries'])!=len(SEED):return False
    for e,s in zip(d['entries'],SEED):
        if type(e) is not dict or set(e)!=set(s) or e['id']!=s['id'] or e['location']!=s['location']:return False
        if not all(text(e[k],n) for k,n in [('name',32),('bio',320),('notes',800)]):return False
        if e['review'] not in ('unreviewed','keep','remove','uncertain') or type(e['future']) is not list or len(e['future'])>8:return False
        for f in e['future']:
            if type(f) is not dict or set(f)!= {'trigger','name','bio'} or not all(text(f[k],n) for k,n in [('trigger',160),('name',32),('bio',320)]):return False
    return True
class Handler(BaseHTTPRequestHandler):
    def viewer(self):
        u=self.headers.get('Remote-User','')
        return u if self.client_address[0]=='10.64.0.202' and u in ('raskal','silvratik') else ''
    def reply(self,status,body,kind='application/json'):
        if not isinstance(body,bytes):body=json.dumps(body,ensure_ascii=False).encode()
        self.send_response(status);self.send_header('Content-Type',kind+'; charset=utf-8')
        self.send_header('Cache-Control','no-store');self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('X-Robots-Tag','noindex, nofollow');self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)
    def do_GET(self):
        u=self.viewer()
        if not u:return self.reply(403,{'error':'Private worksheet'})
        if self.path==PREFIX:return self.reply(200,HTML,'text/html')
        if self.path==PREFIX+'api':
            with LOCK:return self.reply(200,{'viewer':u,'draft':current()})
        return self.reply(404,{'error':'Not found'})
    def do_POST(self):
        if self.viewer()!='silvratik':return self.reply(403,{'error':'Stephen can edit this worksheet'})
        if self.path!=PREFIX+'api':return self.reply(404,{'error':'Not found'})
        if self.headers.get('Origin')!='https://commons.rsk.al' or self.headers.get('Content-Type')!='application/json':return self.reply(403,{'error':'Invalid request origin or content type'})
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<=180000:raise ValueError()
            data=json.loads(self.rfile.read(n))
            if not valid(data):raise ValueError()
        except (ValueError,TypeError,KeyError):return self.reply(400,{'error':'Invalid worksheet fields or length'})
        with LOCK:
            if data['revision']!=current()['revision']:return self.reply(409,{'error':'A newer draft exists'})
            data['revision']+=1
            fd,tmp=tempfile.mkstemp(dir=STORE.parent,prefix='.draft-')
            with os.fdopen(fd,'w') as f:
                json.dump(data,f,ensure_ascii=False,indent=2);f.flush();os.fsync(f.fileno())
            os.replace(tmp,STORE)
            return self.reply(200,{'revision':data['revision']})
    def log_message(self,fmt,*args):pass
if __name__=='__main__':
    ThreadingHTTPServer(('10.64.0.4',8893),Handler).serve_forever()
