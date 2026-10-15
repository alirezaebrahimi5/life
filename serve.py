"""Tiny dev server that disables browser caching. Run: python3 serve.py [port]"""
import http.server, os, sys

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'web'))
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
print(f'Hearth & Harvest running at http://localhost:{port}')
http.server.ThreadingHTTPServer(('', port), NoCache).serve_forever()
