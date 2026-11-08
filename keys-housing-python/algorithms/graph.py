"""KEYS Housing - graph data (graph.py).

!! SAMPLE / DEMO DATA !!
The locations, connections, prices (EGP) and travel times below are
illustrative placeholders. They are NOT real distances, fares or timetables.
Replace them with real data before showing results to students.

Apartment ids ("apt-0" ... "apt-5") follow the order of the apartments list in
the existing KEYS Housing site.

Graph format used by bfs() and ucs():
    {"nodes": {id: {...}}, "adjacency": {id: [{"to", "mode", "cost", "minutes"}, ...]}}
"""

SAMPLE_DATA_NOTICE = (
    "Demo data: locations, fares and travel times are sample values, "
    "not real information."
)

# type: apartment | university | hub (metro station / bus stop)
NODES = [
    {"id": "apt-0", "type": "apartment", "name": "Nile View Studio", "ar": "نايل فيو ستوديو"},
    {"id": "apt-1", "type": "apartment", "name": "Campus Edge 2BR", "ar": "كامبس إيدج 2BR"},
    {"id": "apt-2", "type": "apartment", "name": "Green Court Room", "ar": "جرين كورت"},
    {"id": "apt-3", "type": "apartment", "name": "Orchid Residence", "ar": "أوركيد ريزيدنس"},
    {"id": "apt-4", "type": "apartment", "name": "Scholar Suites", "ar": "سكولار سويتس"},
    {"id": "apt-5", "type": "apartment", "name": "Atlas Flat", "ar": "أطلس فلات"},
    {"id": "uni-cairo", "type": "university", "name": "Cairo University", "ar": "جامعة القاهرة"},
    {"id": "uni-ains", "type": "university", "name": "Ain Shams University", "ar": "جامعة عين شمس"},
    {"id": "metro-dokki", "type": "hub", "name": "Dokki Metro", "ar": "مترو الدقي"},
    {"id": "metro-giza", "type": "hub", "name": "Giza Metro", "ar": "مترو الجيزة"},
    {"id": "metro-maadi", "type": "hub", "name": "Maadi Metro", "ar": "مترو المعادي"},
    {"id": "metro-sadat", "type": "hub", "name": "Sadat Metro", "ar": "مترو السادات"},
    {"id": "metro-attaba", "type": "hub", "name": "Attaba Metro", "ar": "مترو العتبة"},
    {"id": "metro-heliopolis", "type": "hub", "name": "Heliopolis Metro", "ar": "مترو مصر الجديدة"},
    {"id": "bus-nasr", "type": "hub", "name": "Nasr City Bus Stop", "ar": "موقف مدينة نصر"},
]

# Undirected edges. cost = fare in EGP (sample), minutes = travel time (sample),
# mode = walk | metro | bus | microbus
EDGES = [
    # Dokki
    {"from": "apt-0", "to": "metro-dokki", "mode": "walk", "cost": 0, "minutes": 6},
    {"from": "apt-0", "to": "uni-cairo", "mode": "microbus", "cost": 12, "minutes": 20},  # direct but pricier
    {"from": "metro-dokki", "to": "metro-giza", "mode": "metro", "cost": 5, "minutes": 6},
    {"from": "metro-giza", "to": "uni-cairo", "mode": "walk", "cost": 0, "minutes": 12},
    # Maadi
    {"from": "apt-1", "to": "metro-maadi", "mode": "walk", "cost": 0, "minutes": 8},
    {"from": "metro-maadi", "to": "metro-sadat", "mode": "metro", "cost": 8, "minutes": 22},
    {"from": "metro-sadat", "to": "metro-giza", "mode": "metro", "cost": 6, "minutes": 15},
    {"from": "metro-sadat", "to": "metro-attaba", "mode": "metro", "cost": 5, "minutes": 8},
    # Zamalek
    {"from": "apt-3", "to": "metro-sadat", "mode": "walk", "cost": 0, "minutes": 15},
    {"from": "apt-3", "to": "metro-dokki", "mode": "bus", "cost": 4, "minutes": 15},
    # Giza
    {"from": "apt-4", "to": "metro-giza", "mode": "walk", "cost": 0, "minutes": 7},
    {"from": "apt-4", "to": "uni-cairo", "mode": "walk", "cost": 0, "minutes": 25},
    # Nasr City
    {"from": "apt-2", "to": "bus-nasr", "mode": "microbus", "cost": 5, "minutes": 10},
    {"from": "apt-2", "to": "uni-ains", "mode": "microbus", "cost": 8, "minutes": 20},
    {"from": "bus-nasr", "to": "uni-ains", "mode": "microbus", "cost": 4, "minutes": 12},
    {"from": "bus-nasr", "to": "metro-sadat", "mode": "bus", "cost": 7, "minutes": 30},
    # Heliopolis
    {"from": "apt-5", "to": "metro-heliopolis", "mode": "walk", "cost": 0, "minutes": 9},
    {"from": "metro-heliopolis", "to": "metro-attaba", "mode": "metro", "cost": 6, "minutes": 25},
    {"from": "metro-heliopolis", "to": "uni-ains", "mode": "bus", "cost": 5, "minutes": 15},
    {"from": "metro-attaba", "to": "uni-ains", "mode": "metro", "cost": 5, "minutes": 20},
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
