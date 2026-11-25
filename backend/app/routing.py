"""Route service used by the web API (app/main.py).

Turns a request (start, goal, method) into a JSON-friendly dict using the
BFS / UCS implementations in algorithms/. Kept separate from the HTTP layer so
it can be tested without a server.
"""
from app.algorithms import bfs, ucs, describe_path

METHODS = ("bfs", "ucs-cost", "ucs-time")


def _node(graph, node_id):
    n = graph["nodes"][node_id]
    return {"id": n["id"], "name": n["name"], "ar": n["ar"]}


def list_locations(graph):
    """Housing areas and universities for the page's drop-downs."""
    pick = lambda t: [_node(graph, i) for i, n in graph["nodes"].items() if n["type"] == t]
    return {"areas": pick("area"), "universities": pick("university"),
            "notice": graph["notice"]}


def find_route(graph, start, goal, method):
    """Return a result dict.

    Always contains: ok, method, notice. On success also: found, algorithm, path,
    steps, nodes_expanded, legs, total_cost, total_minutes. `error` is set when
    the request is invalid or no route exists.
    """
    base = {"method": method, "notice": graph["notice"]}
    if method not in METHODS:
        return dict(base, ok=False, found=False,
                    error={"code": "INVALID_METHOD",
                           "message": f"method must be one of: {', '.join(METHODS)}"})

    if method == "bfs":
        r = bfs(graph, start, goal)
    else:
        r = ucs(graph, start, goal, weight_key="minutes" if method == "ucs-time" else "cost")

    if r["error"] and r["error"]["code"] != "UNREACHABLE":
        return dict(base, ok=False, found=False, algorithm=r["algorithm"], error=r["error"])
    if not r["found"]:
        return dict(base, ok=True, found=False, algorithm=r["algorithm"], error=r["error"],
                    nodes_expanded=r["nodes_expanded"])

    d = describe_path(graph, r["path"])
    legs = [dict(l, **{"from": _node(graph, l["from"]), "to": _node(graph, l["to"])}) for l in d["legs"]]
    return dict(base, ok=True, found=True, algorithm=r["algorithm"], error=None,
                path=[_node(graph, i) for i in r["path"]], steps=r["steps"],
                nodes_expanded=r["nodes_expanded"], legs=legs,
                total_cost=d["total_cost"], total_minutes=d["total_minutes"])


def commute_summary(graph, goal):
    """Cheapest route from every housing area to `goal`, shortest trip first.

    Used by the home page to show how far each area is from the university.
    """
    rows = []
    for area in (n for n in graph["nodes"].values() if n["type"] == "area"):
        r = find_route(graph, area["id"], goal, "ucs-cost")
        if r.get("found"):
            rows.append({"id": area["id"], "name": area["name"], "ar": area["ar"],
                         "cost": r["total_cost"], "minutes": r["total_minutes"],
                         "mode": r["legs"][0]["mode"]})
    rows.sort(key=lambda x: x["minutes"])
    return rows
