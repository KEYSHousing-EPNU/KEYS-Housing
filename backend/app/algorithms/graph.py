"""KEYS Housing - route graph data (graph.py).

Transport data for getting to East Port Said National University, as reported
by students. Fares (EGP) and times are approximate and can change - update
EDGES when prices or timings change.

Node ids:   area-*  = a housing area      uni-epnu = the university

Graph format used by bfs() and ucs():
    {"nodes": {id: {...}}, "adjacency": {id: [{"to", "mode", "cost", "minutes"}, ...]}}
"""

SAMPLE_DATA_NOTICE = (
    "Approximate fares and travel times (reported by students). "
    "They may change - confirm before you travel."
)

# type: area | university
NODES = [
    {"id": "area-sharq", "type": "area", "name": "Port Said - Al-Sharq District", "ar": "بورسعيد - حي الشرق"},
    {"id": "area-arab", "type": "area", "name": "Port Said - Al-Arab District", "ar": "بورسعيد - حي العرب"},
    {"id": "area-qantara", "type": "area", "name": "Qantara Sharq", "ar": "القنطرة شرق"},
    {"id": "area-romana", "type": "area", "name": "Romana", "ar": "رمانة"},
    {"id": "area-balouza", "type": "area", "name": "Balouza", "ar": "بالوظة"},
    {"id": "area-shohada", "type": "area", "name": "Al-Shohada", "ar": "الشهداء"},
    {"id": "uni-epnu", "type": "university", "name": "East Port Said National University", "ar": "جامعة شرق بورسعيد الأهلية"},
]

# Undirected edges. cost = fare in EGP, minutes = travel time, mode = bus | microbus | service
EDGES = [
    # Port Said: university bus only, 1.5-2 hours (105 minutes used)
    {"from": "area-sharq", "to": "uni-epnu", "mode": "bus", "cost": 105, "minutes": 105},
    {"from": "area-arab", "to": "uni-epnu", "mode": "bus", "cost": 105, "minutes": 105},
    # Romana: service 15 EGP, 5-10 min (a tuk-tuk costs about 50 EGP)
    {"from": "area-romana", "to": "uni-epnu", "mode": "service", "cost": 15, "minutes": 8},
    # Al-Shohada: service 10 EGP, about 5 min
    {"from": "area-shohada", "to": "uni-epnu", "mode": "service", "cost": 10, "minutes": 5},
    # Balouza: 15 EGP, about 10 min
    {"from": "area-balouza", "to": "uni-epnu", "mode": "service", "cost": 15, "minutes": 10},
    # Qantara Sharq: microbus 30 EGP, about 1 hour 15 min
    {"from": "area-qantara", "to": "uni-epnu", "mode": "microbus", "cost": 30, "minutes": 75},
]


def create_graph(node_list, edge_list, directed=False):
    """Build {"nodes", "adjacency"} from node and edge lists.

    Edges are undirected unless directed=True.
    Raises ValueError if an edge references an unknown node.
    """
    graph = {"nodes": {}, "adjacency": {}}
    for n in node_list:
        graph["nodes"][n["id"]] = n
        graph["adjacency"][n["id"]] = []
    for e in edge_list:
        if e["from"] not in graph["nodes"] or e["to"] not in graph["nodes"]:
            raise ValueError(f"Edge references unknown node: {e['from']} -> {e['to']}")
        fwd = {"to": e["to"], "mode": e.get("mode"), "cost": e.get("cost"), "minutes": e.get("minutes")}
        graph["adjacency"][e["from"]].append(fwd)
        if not directed:
            back = dict(fwd, to=e["from"])
            graph["adjacency"][e["to"]].append(back)
    return graph


def get_sample_graph():
    """The KEYS Housing sample graph (demo data)."""
    g = create_graph(NODES, EDGES)
    g["notice"] = SAMPLE_DATA_NOTICE
    return g


def describe_path(graph, path):
    """Return {"legs", "total_cost", "total_minutes"} for a list of node ids.

    Works on the result of either BFS or UCS so both cost and time can be shown.
    """
    legs, cost, minutes = [], 0, 0
    for a, b in zip(path, path[1:]):
        edge = None
        for cand in graph["adjacency"].get(a, []):
            # if parallel edges exist, keep the cheapest one
            if cand["to"] == b and (edge is None or cand["cost"] < edge["cost"]):
                edge = cand
        if edge is None:
            raise ValueError(f"No edge between {a} and {b}")
        legs.append({"from": a, "to": b, "mode": edge["mode"],
                     "cost": edge["cost"], "minutes": edge["minutes"]})
        cost += edge["cost"]
        minutes += edge["minutes"]
    return {"legs": legs, "total_cost": cost, "total_minutes": minutes}
