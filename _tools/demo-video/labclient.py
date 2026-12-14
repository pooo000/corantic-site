"""For the home page's demo video (README: Media and icons). A small stand-in for the corantic runner: runs a protocol file against the lab, tagging every call with the
protocol line that sent it (x-corantic-line, x-corantic-via), the way runner/flex_live.py does."""
import json, os, sys, types, urllib.error, urllib.request

UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
def _open_lab():
    """The lab for the invite code in CORANTIC_INVITE (POST /start, as the invite page does). Never written to disk."""
    code = os.environ.get('CORANTIC_INVITE', '').strip()
    if not code:
        raise SystemExit('Set CORANTIC_INVITE to one of the lab invite codes (they are on poospc, never in this repo).')
    req = urllib.request.Request('https://app.corantic.com/start', data=json.dumps({'code': code}).encode(),
                                 headers={'user-agent': UA, 'content-type': 'application/json'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read())

LAB = _open_lab()
AGENT, CONSOLE = LAB['agent'].rstrip('/'), LAB['console'].rstrip('/')

def http(url, body=None, headers=None, method=None):
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(url, data=data, method=method or ('POST' if data is not None else 'GET'),
                                 headers={'user-agent': UA, 'content-type': 'application/json', **(headers or {})})
    with urllib.request.urlopen(req, timeout=30) as r:
        raw = r.read()
        return json.loads(raw) if raw else None

def control(path, body=None, method='POST'):
    return http(f'{CONSOLE}/{path}', body, method=method)

class Device:
    def __init__(self, name, before_call=None, script_name=None):
        self.name, self.before_call, self.script_name = name, before_call, script_name
    def __getattr__(self, command):
        def call(**params):
            f = sys._getframe(1)
            while f and f.f_code.co_filename != self.script_name:
                f = f.f_back
            line = f.f_lineno if f else None
            via = f.f_code.co_name if f and f.f_code.co_name != '<module>' else ''
            if self.before_call:
                self.before_call(self.name, command, params, line)
            headers = {'x-corantic-line': str(line)} if line else {}
            if via:
                headers['x-corantic-via'] = via
            try:
                return http(f'{AGENT}/write', {'device': self.name, 'command': command, 'params': params}, headers)
            except urllib.error.HTTPError as e:
                return {'error': e.code, 'body': e.read().decode()[:300]}
        return call

def run(path, before_call=None, after_call=None, upload=True):
    source = open(path).read()
    name = path.rsplit('/', 1)[-1]
    if upload:
        control('script', {'name': name, 'source': source})
    lab = types.SimpleNamespace()
    def device(n):
        d = Device(n, before_call, path)
        if after_call:
            orig = d.__getattr__
            def wrapped(cmd, orig=orig):
                fn = orig(cmd)
                def go(**p):
                    r = fn(**p)
                    after_call(n, cmd, p, r)
                    return r
                return go
            d.__getattr__ = wrapped  # (instance attr is not used by getattr; see Wrapped below)
        return d
    class Wrapped(Device):
        def __getattr__(self, command):
            fn = Device.__getattr__(self, command)
            def go(**p):
                r = fn(**p)
                if after_call:
                    after_call(self.name, command, p, r)
                return r
            return go
    lab.device = lambda n: Wrapped(n, before_call, path)
    mod = types.ModuleType('corantic'); mod.lab = lab
    sys.modules['corantic'] = mod
    out = []
    g = {'__name__': '__main__', 'print': lambda *a: out.append(' '.join(map(str, a)))}
    exec(compile(source, path, 'exec'), g)
    return out
