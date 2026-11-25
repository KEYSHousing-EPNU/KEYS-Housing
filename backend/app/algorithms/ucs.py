"""Uniform Cost Search (ucs.py).

Finds the path with the LOWEST TOTAL COST in a weighted graph, using a
priority queue (heapq, a binary min-heap).

Options:
    weight_key  which edge field is the weight. Default "cost" (EGP).
                Use "minutes" to find the fastest route instead.

Negative or non-numeric weights are rejected, because UCS is only correct for
non-negative weights. Zero weights are allowed.

Usage:
    r = ucs(graph, "area-qantara", "uni-epnu")
    # {"algorithm": "UCS", "found": True, "path": [...], "cost": 5, "steps": 3,
    #  "nodes_expanded": n, "visited": [...], "error": None}
"""
import heapq
import itertools
import math


def _result(found, path, cost, visited, error=None):
    return {
        "algorithm": "UCS",
        "found": found,
        "path": path,                                   # list of node ids ([] if none)
        "cost": cost if found else None,                # total weight of the path
        "steps": len(path) - 1 if found else None,      # number of edges in the path
        "nodes_expanded": len(visited),                 # nodes finalized (popped & closed)
        "visited": visited,                             # expansion order
        "error": error,                                 # {"code", "message"} or None
    }


def _fail(code, message):
    return _result(False, [], 0, [], {"code": code, "message": message})


def _is_number(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x)


def ucs(graph, start, goal, weight_key="cost"):
    """Return the lowest-cost path from `start` to `goal`.

    graph: {"adjacency": {node_id: [{"to": other_id, "cost": 5, "minutes": 10}, ...]}}
    """
    # ---- Input validation ----
    if not isinstance(graph, dict) or not isinstance(graph.get("adjacency"), dict):
        return _fail("INVALID_GRAPH", 'Graph must be a dict with an "adjacency" map.')
    adj = graph["adjacency"]
    if not isinstance(start, str) or start not in adj:
        return _fail("INVALID_NODE", f'Start node "{start}" does not exist in the graph.')
    if not isinstance(goal, str) or goal not in adj:
        return _fail("INVALID_NODE", f'Destination node "{goal}" does not exist in the graph.')
    # Reject bad weights anywhere in the graph, so the answer can never
    # silently depend on invalid data.
    for u, edges in adj.items():
        for e in edges:
            w = e.get(weight_key)
            if not _is_number(w):
                return _fail("INVALID_WEIGHT",
                             f'Edge {u} -> {e.get("to")} has a non-numeric "{weight_key}".')
            if w < 0:
                return _fail("NEGATIVE_WEIGHT",
                             f'Edge {u} -> {e.get("to")} has a negative {weight_key} ({w}). '
                             "UCS requires non-negative weights.")

    # ---- Trivial case ----
    if start == goal:
        return _result(True, [start], 0, [start])

    # ---- UCS ----
    no_transit = {i for i, n in (graph.get("nodes") or {}).items()
                  if n.get("type") == "apartment" and i != start}
    counter = itertools.count()          # tie-breaker -> deterministic order
    pq = [(0, next(counter), start)]     # (cost so far, seq, node)
    best = {start: 0}                    # cheapest known cost to each node
    parent = {}
    closed = set()                       # nodes whose cheapest cost is final
    visited = []

    while pq:
        g, _, node = heapq.heappop(pq)
        if node in closed:               # stale queue entry
            continue
        closed.add(node)
        visited.append(node)

        # All weights are >= 0, so the first time the goal is popped its
        # cost is guaranteed to be the minimum.
        if node == goal:
            path = [goal]
            while path[-1] != start:
                path.append(parent[path[-1]])
            path.reverse()
            return _result(True, path, g, visited)

        for e in adj[node]:
            nxt = e["to"]
            if nxt not in adj or nxt in closed:
                continue
            if nxt in no_transit and nxt != goal:
                continue      # an apartment is never a stop on the way
            ng = g + e[weight_key]
            if nxt not in best or ng < best[nxt]:    # found a cheaper way
                best[nxt] = ng
                parent[nxt] = node
                heapq.heappush(pq, (ng, next(counter), nxt))

    return _result(False, [], 0, visited,
                   {"code": "UNREACHABLE", "message": f'No route from "{start}" to "{goal}".'})
