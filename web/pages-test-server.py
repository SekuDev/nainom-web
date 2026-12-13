from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
class PagesHandler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory='web-dist',**kwargs)
    def do_GET(self):
        path=urlsplit(self.path).path
        if path in ('/index.html','/app.html','/recover.html'):
            self.send_response(308)
            self.send_header('Location',{'/index.html':'/','/app.html':'/app','/recover.html':'/recover'}[path])
            self.end_headers()
            return
        if path in ('/app','/recover'):
            self.path=path+'.html'
        super().do_GET()
ThreadingHTTPServer(('127.0.0.1',8080),PagesHandler).serve_forever()
