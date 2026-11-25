"""Breadth-First Search (bfs.py).

Finds the path with the FEWEST EDGES (fewest transitions) between two nodes.
Edge weights are ignored.

Usage:
    result = bfs(graph, "area-qantara", "uni-epnu")
    # {"algorithm": "BFS", "found": True, "path": [...], "steps": 1,
    #  "nodes_expanded": 2, "visited": [...], "error": None}
"""
from collections import deque


def _result(found, path, visited, error=None):
    return {
        "algorithm": "BFS",
        "found": found,
        "path": path,                                   # list of node ids ([] if none)
        "steps": len(path) - 1 if found else None,      # number of edges in the path
        "nodes_expanded": len(visited),                 # nodes taken from the queue
        "visited": visited,                             # expansion order
        "error": error,                                 # {"code", "message"} or None
    }


def _fail(code, message):
    return _result(False, [], [], {"code": code, "message": message})


def _no_transit(graph, start):
    """Apartments can only be the start or the goal, never a stop in between."""
    return {i for i, n in (graph.get("nodes") or {}).items()
            if n.get("type") == "apartment" and i != start}


def bfs(graph, start, goal):
    """Return the fewest-edge path from `start` to `goal`.

    graph: {"adjacency": {node_id: [{"to": other_id, ...}, ...]}}
    """
    # ---- Input validation ----
    if not isinstance(graph, dict) or not isinstance(graph.get("adjacency"), dict):
        return _fail("INVALID_GRAPH", 'Graph must be a dict with an "adjacency" map.')
    adj = graph["adjacency"]
    if not isinstance(start, str) or start not in adj:
        return _fail("INVALID_NODE", f'Start node "{start}" does not exist in the graph.')
    if not isinstance(goal, str) or goal not in adj:
        return _fail("INVALID_NODE", f'Destination node "{goal}" does not exist in the graph.')

    # ---- Trivial case ----
    if start == goal:
        return _result(True, [start], [start])

    # ---- BFS ----
    no_transit = _no_transit(graph, start)
    queue = deque([start])      # FIFO queue
    seen = {start}              # discovered nodes (queued or expanded)
    parent = {}                 # child -> parent, to rebuild the path
    visited = []                # expansion order

    while queue:
        current = queue.popleft()
        visited.append(current)

        for edge in adj[current]:
            nxt = edge["to"]
            if nxt not in adj or nxt in seen:
                continue
            if nxt in no_transit and nxt != goal:
                continue      # an apartment is never a stop on the way
            seen.add(nxt)
            parent[nxt] = current

            # Level by level: the first time the goal is reached is via a
            # path with the fewest edges, so we can stop right away.
            if nxt == goal:
                path = [goal]
                while path[-1] != start:
                    path.append(parent[path[-1]])
                path.reverse()
                return _result(True, path, visited)
            queue.append(nxt)

    return _result(False, [], visited,
                   {"code": "UNREACHABLE", "message": f'No route from "{start}" to "{goal}".'})
