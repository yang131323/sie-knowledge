#!/usr/bin/env python3
"""静态预览服务器：禁用缓存，改完文件刷新即生效。"""
import functools, http.server, socketserver, sys

class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()
    def log_message(self, fmt, *args):
        pass

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
handler = functools.partial(NoCacheHandler, directory='.')
socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(('127.0.0.1', port), handler) as httpd:
    print(f'serving on http://localhost:{port} (no-store)')
    httpd.serve_forever()
