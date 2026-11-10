"""Run from the project root:  python -m unittest discover -s tests -v   (no dependencies)"""
import os
import random
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from algorithms import bfs, ucs, create_graph, get_sample_graph, describe_path  # noqa: E402


def nodes(*ids):
    return [{"id": i, "type": "hub", "name": i} for i in ids]


def edge(a, b, cost, minutes=None):
    return {"from": a, "to": b, "cost": cost, "minutes": cost if minutes is None else minutes, "mode": "bus"}


def diamond():
    # A->D: 1 edge, cost 10.   A->B->C->D: 3 edges, cost 3.
    return create_graph(nodes("A", "B", "C", "D"),
                        [edge("A", "D", 10), edge("A", "B", 1), edge("B", "C", 1), edge("C", "D", 1)])


class BFSTests(unittest.TestCase):
    def test_fewest_edges(self):
        r = bfs(diamond(), "A", "D")
        self.assertTrue(r["found"])
        self.assertEqual(r["path"], ["A", "D"])
        self.assertEqual(r["steps"], 1)

    def test_ignores_weights(self):
        g = create_graph(nodes("S", "a", "b", "c", "T"),
                         [edge("S", "a", 1), edge("a", "b", 1), edge("b", "T", 1),
                          edge("S", "c", 99), edge("c", "T", 99)])
        r = bfs(g, "S", "T")
        self.assertEqual(r["path"], ["S", "c", "T"])
        self.assertEqual(r["steps"], 2)

    def test_start_equals_goal(self):
        r = bfs(diamond(), "A", "A")
        self.assertEqual((r["found"], r["path"], r["steps"]), (True, ["A"], 0))

    def test_unreachable(self):
        g = create_graph(nodes("A", "B", "X"), [edge("A", "B", 1)])
        r = bfs(g, "A", "X")
        self.assertFalse(r["found"])
        self.assertEqual(r["path"], [])
        self.assertEqual(r["error"]["code"], "UNREACHABLE")

    def test_invalid_inputs(self):
        self.assertEqual(bfs(diamond(), "Z", "A")["error"]["code"], "INVALID_NODE")
        self.assertEqual(bfs(diamond(), "A", "Z")["error"]["code"], "INVALID_NODE")
        self.assertEqual(bfs(diamond(), None, "A")["error"]["code"], "INVALID_NODE")
        self.assertEqual(bfs(None, "A", "B")["error"]["code"], "INVALID_GRAPH")

    def test_cycles(self):
        g = create_graph(nodes("A", "B", "C"), [edge("A", "B", 1), edge("B", "C", 1), edge("C", "A", 1)])
        self.assertEqual(bfs(g, "A", "C")["steps"], 1)


class UCSTests(unittest.TestCase):
    def test_lowest_cost_not_fewest_edges(self):
        r = ucs(diamond(), "A", "D")
        self.assertEqual(r["path"], ["A", "B", "C", "D"])
        self.assertEqual(r["cost"], 3)
        self.assertEqual(r["steps"], 3)

    def test_different_weights_detour(self):
        g = create_graph(nodes("S", "a", "b", "T"),
                         [edge("S", "a", 4), edge("S", "b", 1), edge("b", "a", 1),
                          edge("a", "T", 1), edge("b", "T", 6)])
        r = ucs(g, "S", "T")
        self.assertEqual(r["path"], ["S", "b", "a", "T"])
        self.assertEqual(r["cost"], 3)

    def test_zero_weights(self):
        g = create_graph(nodes("A", "B", "C"), [edge("A", "B", 0), edge("B", "C", 0)])
        r = ucs(g, "A", "C")
        self.assertEqual((r["cost"], r["path"]), (0, ["A", "B", "C"]))

    def test_weight_key_minutes(self):
        g = create_graph(nodes("A", "B", "C"),
                         [edge("A", "C", 1, 60), edge("A", "B", 5, 5), edge("B", "C", 5, 5)])
        self.assertEqual(ucs(g, "A", "C")["path"], ["A", "C"])
        self.assertEqual(ucs(g, "A", "C", weight_key="minutes")["path"], ["A", "B", "C"])

    def test_start_equals_goal(self):
        r = ucs(diamond(), "B", "B")
        self.assertEqual((r["path"], r["cost"]), (["B"], 0))

    def test_unreachable(self):
        g = create_graph(nodes("A", "B", "X"), [edge("A", "B", 1)])
        r = ucs(g, "A", "X")
        self.assertFalse(r["found"])
        self.assertIsNone(r["cost"])
        self.assertEqual(r["error"]["code"], "UNREACHABLE")

    def test_invalid_inputs(self):
        self.assertEqual(ucs(diamond(), "Z", "A")["error"]["code"], "INVALID_NODE")
        self.assertEqual(ucs(diamond(), "A", "Z")["error"]["code"], "INVALID_NODE")
        self.assertEqual(ucs(None, "A", "B")["error"]["code"], "INVALID_GRAPH")

    def test_rejects_negative_and_non_numeric_weights(self):
        neg = create_graph(nodes("A", "B"), [edge("A", "B", -1)])
        self.assertEqual(ucs(neg, "A", "B")["error"]["code"], "NEGATIVE_WEIGHT")
        bad = create_graph(nodes("A", "B"), [{"from": "A", "to": "B", "cost": "abc", "minutes": 1, "mode": "bus"}])
        self.assertEqual(ucs(bad, "A", "B")["error"]["code"], "INVALID_WEIGHT")

    def test_matches_floyd_warshall_on_random_graphs(self):
        rnd = random.Random(7)
        ids = list("abcdef")
        for _ in range(50):
            edges = [edge(ids[i], ids[j], rnd.randint(0, 8))
                     for i in range(6) for j in range(i + 1, 6) if rnd.random() < 0.5]
            g = create_graph(nodes(*ids), edges)
            inf = float("inf")
            d = {x: {y: 0 if x == y else inf for y in ids} for x in ids}
            for e in edges:
                d[e["from"]][e["to"]] = d[e["to"]][e["from"]] = min(d[e["from"]][e["to"]], e["cost"])
            for k in ids:
                for i in ids:
                    for j in ids:
                        d[i][j] = min(d[i][j], d[i][k] + d[k][j])
            r = ucs(g, "a", "f")
            if d["a"]["f"] == inf:
                self.assertFalse(r["found"])
            else:
                self.assertEqual(r["cost"], d["a"]["f"])


class SampleGraphTests(unittest.TestCase):
    def test_apt0_to_cairo_differs_between_bfs_and_ucs(self):
        g = get_sample_graph()
        b = bfs(g, "apt-0", "uni-cairo")
        self.assertEqual(b["path"], ["apt-0", "uni-cairo"])
        self.assertEqual(describe_path(g, b["path"])["total_cost"], 12)

        u = ucs(g, "apt-0", "uni-cairo")
        self.assertEqual(u["path"], ["apt-0", "metro-dokki", "metro-giza", "uni-cairo"])
        self.assertEqual(u["cost"], 5)

        f = ucs(g, "apt-0", "uni-cairo", weight_key="minutes")
        self.assertEqual(f["path"], ["apt-0", "uni-cairo"])   # 20 min beats 6+6+12 = 24
        self.assertEqual(f["cost"], 20)

    def test_every_apartment_reaches_a_university(self):
        g = get_sample_graph()
        for i in range(6):
            self.assertTrue(any(bfs(g, f"apt-{i}", u)["found"] for u in ("uni-cairo", "uni-ains")), i)

    def test_create_graph_rejects_unknown_nodes(self):
        with self.assertRaises(ValueError):
            create_graph(nodes("A"), [edge("A", "B", 1)])


class ApartmentsAreNotStopsTests(unittest.TestCase):
    def test_route_never_passes_through_another_apartment(self):
        g = get_sample_graph()
        apts = [i for i, n in g["nodes"].items() if n["type"] == "apartment"]
        unis = [i for i, n in g["nodes"].items() if n["type"] == "university"]
        for a in apts:
            for u in unis:
                for r in (bfs(g, a, u), ucs(g, a, u), ucs(g, a, u, weight_key="minutes")):
                    if r["found"]:
                        self.assertFalse(set(r["path"][1:-1]) & set(apts), (a, u, r["path"]))


if __name__ == "__main__":
    unittest.main()