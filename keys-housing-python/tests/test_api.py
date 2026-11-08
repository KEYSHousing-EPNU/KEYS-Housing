"""API / routing-service tests. Run: python -m unittest discover -s tests -v"""
import json
import os
import sys
import threading
import unittest
import urllib.error
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from algorithms import get_sample_graph  # noqa: E402
from routing import find_route, list_locations  # noqa: E402
import server  # noqa: E402


class RoutingTests(unittest.TestCase):
    g = get_sample_graph()

    def test_methods_give_different_routes(self):
        b = find_route(self.g, "apt-0", "uni-cairo", "bfs")
        c = find_route(self.g, "apt-0", "uni-cairo", "ucs-cost")
        t = find_route(self.g, "apt-0", "uni-cairo", "ucs-time")
        self.assertEqual((b["steps"], b["total_cost"]), (1, 12))
        self.assertEqual((c["steps"], c["total_cost"], c["total_minutes"]), (3, 5, 24))
        self.assertEqual((t["steps"], t["total_minutes"]), (1, 20))
        self.assertEqual(b["algorithm"], "BFS")
        self.assertEqual(c["algorithm"], "UCS")

    def test_invalid_inputs(self):
        self.assertFalse(find_route(self.g, "nope", "uni-cairo", "bfs")["ok"])
        self.assertEqual(find_route(self.g, "apt-0", "nope", "ucs-cost")["error"]["code"], "INVALID_NODE")
        self.assertEqual(find_route(self.g, "apt-0", "uni-cairo", "dfs")["error"]["code"], "INVALID_METHOD")

    def test_locations(self):
        loc = list_locations(self.g)
        self.assertEqual(len(loc["apartments"]), 6)
        self.assertEqual(len(loc["universities"]), 2)


class ServerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = server.make_server("127.0.0.1", 0)       # port 0 = any free port
        cls.base = f"http://127.0.0.1:{cls.srv.server_address[1]}"
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.srv.shutdown()
        cls.srv.server_close()

    def get(self, path):
        try:
            with urllib.request.urlopen(self.base + path) as r:
                return r.status, r.read()
        except urllib.error.HTTPError as e:
            return e.code, e.read()

    def test_serves_site(self):
        status, body = self.get("/")
        self.assertEqual(status, 200)
        self.assertIn(b"KEYS Housing", body)

    def test_route_ok(self):
        status, body = self.get("/api/route?from=apt-0&to=uni-cairo&method=ucs-cost")
        data = json.loads(body)
        self.assertEqual(status, 200)
        self.assertEqual(data["total_cost"], 5)
        self.assertEqual([p["id"] for p in data["path"]],
                         ["apt-0", "metro-dokki", "metro-giza", "uni-cairo"])

    def test_bad_requests_return_400(self):
        self.assertEqual(self.get("/api/route?from=apt-0&to=zzz&method=bfs")[0], 400)
        self.assertEqual(self.get("/api/route?from=apt-0&to=uni-cairo&method=x")[0], 400)
        self.assertEqual(self.get("/api/route")[0], 400)

    def test_unknown_path_and_no_file_traversal(self):
        self.assertEqual(self.get("/nope")[0], 404)
        self.assertEqual(self.get("/../server.py")[0], 404)
        self.assertEqual(self.get("/server.py")[0], 404)


if __name__ == "__main__":
    unittest.main()
