import asyncio, io, json, os, re, shutil, socket, subprocess, sys
from pathlib import Path
from urllib.parse import urlsplit
from aiohttp import web, WSMsgType
import qrcode

ROOT=Path(__file__).resolve().parent
PORT=int(os.environ.get('PORT','8765'))
ROOMS={}
ROOM_RE=re.compile(r'^[a-f0-9]{32}$')

def local_ip():
    try:
        with socket.socket(socket.AF_INET,socket.SOCK_DGRAM) as s:
            s.connect(('192.0.2.1',80)); return s.getsockname()[0]
    except OSError: return '127.0.0.1'

def valid_source(url):
    if url=='demo': return True
    try:
        u=urlsplit(url)
        return u.scheme=='https' and u.hostname in ('youtube.com','www.youtube.com','m.youtube.com','youtu.be') and not u.username and not u.password and u.port in (None,443)
    except ValueError: return False

def direct_url_ok(url):
    try:
        u=urlsplit(url); h=u.hostname or ''
        return u.scheme=='https' and (h=='googlevideo.com' or h.endswith('.googlevideo.com')) and not u.username and not u.password
    except ValueError: return False

async def resolve(url):
    cmd=[sys.executable,'-m','yt_dlp','--no-playlist','--no-warnings','--no-config','--skip-download','-f','bestvideo[height<=480]+bestaudio/best[height<=480]/best','-J','--',url]
    p=await asyncio.create_subprocess_exec(*cmd,stdout=asyncio.subprocess.PIPE,stderr=asyncio.subprocess.PIPE)
    try: out,err=await asyncio.wait_for(p.communicate(),60)
    except BaseException:
        if p.returncode is None: p.kill(); await p.wait()
        raise
    if p.returncode: raise RuntimeError(err.decode(errors='replace')[-1100:] or 'yt-dlp failed')
    data=json.loads(out); fmts=data.get('requested_formats') or [data]
    video=next((f for f in fmts if f.get('vcodec') not in ('none',None)),None)
    audio=next((f for f in fmts if f.get('acodec') not in ('none',None)),None)
    if not video or not direct_url_ok(video.get('url','')): raise RuntimeError('No supported direct YouTube video stream found')
    if audio and not direct_url_ok(audio.get('url','')): audio=None
    return video,audio,data.get('title','YouTube video')

def input_args(f, demo, audio=False):
    if demo:
        return ['-re','-f','lavfi','-i','sine=frequency=440:sample_rate=48000' if audio else 'testsrc2=size=320x180:rate=15']
    headers=f.get('http_headers') or {}
    safe_headers=''.join(f'{k}: {v}\r\n' for k,v in headers.items() if k.lower() in ('user-agent','referer','origin','accept','accept-language') and '\n' not in str(v) and '\r' not in str(v))
    return ['-re','-rw_timeout','15000000']+(['-headers',safe_headers] if safe_headers else [])+['-i',f['url']]

async def start_decoder(f,demo,audio=False):
    base=['ffmpeg','-hide_banner','-loglevel','error','-nostdin','-threads','2']
    output=['-vn','-ac','1','-ar','48000','-f','s16le','pipe:1'] if audio else ['-an','-vf','fps=15,scale=160:90:force_original_aspect_ratio=decrease,pad=160:90:(ow-iw)/2:(oh-ih)/2','-pix_fmt','rgb24','-threads','1','-f','rawvideo','pipe:1']
    return await asyncio.create_subprocess_exec(*(base+input_args(f,demo,audio)+output),stdout=asyncio.subprocess.PIPE,stderr=asyncio.subprocess.PIPE)

async def index(request):
    page = (ROOT / 'index.html').read_text(encoding='utf-8')
    return web.Response(text=page.replace('<html lang="en">', '<html lang="en" data-companion>', 1),
                        content_type='text/html')
async def info(request): return web.json_response({'lan':f'http://{local_ip()}:{PORT}'})
async def qr(request):
    room=request.query.get('room',''); target=request.query.get('target','')
    if not ROOM_RE.fullmatch(room) or len(target)>400: raise web.HTTPBadRequest()
    u=urlsplit(target)
    if u.scheme not in ('http','https') or not u.netloc or u.path not in ('','/') or u.query or u.fragment: raise web.HTTPBadRequest()
    b=io.BytesIO(); qrcode.make(target.rstrip('/')+'/?remote='+room).save(b,format='PNG')
    return web.Response(body=b.getvalue(),content_type='image/png',headers={'Cache-Control':'no-store'})

async def control(request):
    room=request.query.get('room','')
    if not ROOM_RE.fullmatch(room): raise web.HTTPBadRequest()
    ws=web.WebSocketResponse(heartbeat=20); await ws.prepare(request)
    old=ROOMS.get(room)
    if old: await old.close()
    ROOMS[room]=ws
    try:
        async for _ in ws: pass
    finally:
        if ROOMS.get(room) is ws: ROOMS.pop(room,None)
    return ws

async def remote(request):
    d=await request.json(); room=d.get('room',''); url=d.get('url','')
    if not isinstance(room,str) or not isinstance(url,str) or not valid_source(url): raise web.HTTPBadRequest(text='Use a valid HTTPS YouTube URL or demo.')
    ws=ROOMS.get(room)
    if not ws or ws.closed: raise web.HTTPNotFound(text='Player is not connected. Open its QR panel again.')
    await ws.send_json({'url':url}); return web.json_response({'ok':True})

async def stream(request):
    ws=web.WebSocketResponse(heartbeat=20,max_msg_size=4096); await ws.prepare(request)
    procs=[]; tasks=[]
    try:
        first=await ws.receive(timeout=15)
        if first.type!=WSMsgType.TEXT: return ws
        d=json.loads(first.data); url=d.get('url',''); audio_on=bool(d.get('audio',True))
        if not isinstance(url,str) or not valid_source(url): raise RuntimeError('Enter a valid HTTPS YouTube URL.')
        demo=url=='demo'
        await ws.send_json({'status':'Starting demo…' if demo else 'Resolving YouTube stream…'})
        async def disconnect():
            async for msg in ws:
                if msg.type==WSMsgType.TEXT and msg.data=='stop': break
        watcher=asyncio.create_task(disconnect()); tasks.append(watcher)
        if demo: video=audio={}; title='Built-in motion test'
        else:
            resolver=asyncio.create_task(resolve(url)); tasks.append(resolver)
            done,_=await asyncio.wait([watcher,resolver],return_when=asyncio.FIRST_COMPLETED)
            if watcher in done: return ws
            video,audio,title=resolver.result()
        vp=await start_decoder(video,demo); procs.append(vp)
        ap=None
        if audio is not None and audio_on:
            ap=await start_decoder(audio,demo,True); procs.append(ap)
        await ws.send_json({'status':'Playing','title':title,'width':160,'height':90,'fps':15,'audio':ap is not None})
        async def pump(p,tag,size):
            try:
                while not ws.closed:
                    buf=await p.stdout.readexactly(size)
                    await ws.send_bytes(tag+buf)
            except asyncio.IncompleteReadError:
                await p.wait()
                if p.returncode:
                    err=(await p.stderr.read()).decode(errors='replace')[-900:]
                    raise RuntimeError(err or 'FFmpeg decoding failed')
        vt=asyncio.create_task(pump(vp,b'V',160*90*3)); tasks.append(vt)
        at=asyncio.create_task(pump(ap,b'A',960*2)) if ap else None
        if at: tasks.append(at)
        pending=[watcher,vt]+([at] if at else [])
        while pending:
            done,_=await asyncio.wait(pending,return_when=asyncio.FIRST_COMPLETED)
            if watcher in done: break
            for t in done: t.result(); pending.remove(t)
            if vt in done:
                await ws.send_json({'status':'Finished'}); break
    except (ConnectionResetError,asyncio.CancelledError): pass
    except Exception as e:
        if not ws.closed:
            try: await ws.send_json({'error':str(e)})
            except ConnectionResetError: pass
    finally:
        for t in tasks:
            if not t.done(): t.cancel()
        for p in procs:
            if p.returncode is None:
                try: p.kill()
                except ProcessLookupError: pass
        await asyncio.gather(*tasks,return_exceptions=True)
        for p in procs: await p.wait()
        await ws.close()
    return ws

app=web.Application(client_max_size=8192)
app.add_routes([web.get('/',index),web.get('/api/info',info),web.get('/api/qr',qr),web.get('/control',control),web.post('/api/remote',remote),web.get('/stream',stream)])
if __name__=='__main__':
    if not shutil.which('ffmpeg'): sys.exit('FFmpeg must be installed and on PATH.')
    print(f'Open http://localhost:{PORT} or http://{local_ip()}:{PORT} on your Chromium device.')
    web.run_app(app,host='0.0.0.0',port=PORT)
