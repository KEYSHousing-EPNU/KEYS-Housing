"""KEYS Housing web server (Python standard library only).

Serves the site (index.html) and a small JSON API backed by the Python
BFS / UCS algorithms:

    GET /                    the website
    GET /api/locations       apartments + universities (for the drop-downs)
    GET /api/route?from=apt-0&to=uni-cairo&method=bfs|ucs-cost|ucs-time

Run:  python server.py            (then open http://127.0.0.1:8000)
      python server.py --port 9000
"""
import argparse
import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

from algorithms import get_sample_graph
from routing import find_route, list_locations

HERE = os.path.dirname(os.path.abspath(__file__))
GRAPH = get_sample_graph()


class Handler(BaseHTTPRequestHandler):
    def _send(self, status, body, ctype):
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _json(self, status, obj):
        self._send(status, json.dumps(obj, ensure_ascii=False).encode("utf-8"),
                   "application/json; charset=utf-8")

    def do_GET(self):
        url = urlparse(self.path)

        if url.path in ("/", "/index.html"):
            # Only this one file is ever served from disk (no path traversal possible).
            with open(os.path.join(HERE, "index.html"), "rb") as f:
                return self._send(200, f.read(), "text/html; charset=utf-8")

        if url.path == "/api/locations":
            return self._json(200, list_locations(GRAPH))

        if url.path == "/api/route":
            q = parse_qs(url.query)
            start, goal = q.get("from", [""])[0], q.get("to", [""])[0]
            method = q.get("method", ["bfs"])[0]
            result = find_route(GRAPH, start, goal, method)
            # 400 for bad input; 200 (found=false) when inputs are valid but no route exists
            return self._json(200 if result["ok"] else 400, result)

        self._json(404, {"ok": False, "error": {"code": "NOT_FOUND", "message": "Unknown path."}})

    def log_message(self, fmt, *args):  # quieter console
        print("%s - %s" % (self.address_string(), fmt % args))


def make_server(host="127.0.0.1", port=8000):
    return ThreadingHTTPServer((host, port), Handler)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=8000)
    ap.add_argument("--host", default="127.0.0.1")
    a = ap.parse_args()
    srv = make_server(a.host, a.port)
    print(f"KEYS Housing running at http://{a.host}:{a.port}  (Ctrl+C to stop)")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
