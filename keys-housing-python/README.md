# KEYS Housing – BFS & UCS (Python)

Python versions of two independent search algorithms for finding a route from
an apartment to a university. Pure standard library, Python 3.8+.

> **Demo data.** `algorithms/graph.py` contains *sample* locations, fares (EGP)
> and travel times. They are placeholders, not real distances, prices or
> timetables. Replace them with real data before showing results to students.

## Files

```
algorithms/
  graph.py     Sample graph + create_graph(), get_sample_graph(), describe_path()
  bfs.py       Breadth-First Search  -> fewest transitions (edges)
  ucs.py       Uniform Cost Search   -> lowest total cost (heapq priority queue)
  __init__.py  Exports bfs, ucs, create_graph, get_sample_graph, describe_path
routing.py         Turns (start, goal, method) into a JSON-friendly result
server.py          Web server: serves the site + JSON API (stdlib only)
index.html         Your site with the Route finder added to the AI Assistant page
integration.patch  The exact changes made to your HTML (additions only)
tests/
  test_search.py   18 algorithm tests
  test_api.py      7 routing/API tests (starts a real server on a free port)
route_cli.py       Command-line demo
```

## Graph format

```python
{"nodes": {"apt-0": {"id": ..., "type": "apartment|university|hub", "name": ..., "ar": ...}},
 "adjacency": {"apt-0": [{"to": "metro-dokki", "mode": "walk", "cost": 0, "minutes": 6}, ...]}}
```

`create_graph(node_list, edge_list, directed=False)` builds it from plain lists.
Apartment ids `apt-0 … apt-5` follow the order of the apartments on the site.

## Usage

```python
from algorithms import bfs, ucs, get_sample_graph, describe_path

g = get_sample_graph()
bfs(g, "apt-0", "uni-cairo")                       # fewest transitions
ucs(g, "apt-0", "uni-cairo")                       # lowest cost (EGP)
ucs(g, "apt-0", "uni-cairo", weight_key="minutes") # fastest
describe_path(g, result["path"])                   # legs + total cost and minutes
```

**BFS** returns `algorithm, found, path, steps, nodes_expanded, visited, error`.
**UCS** returns the same plus `cost`. It rejects negative or non-numeric weights;
zero weights are allowed.

| error code | meaning |
|---|---|
| `INVALID_GRAPH` | graph missing or has no `adjacency` dict |
| `INVALID_NODE` | start or destination not in the graph |
| `UNREACHABLE` | valid nodes but no route exists |
| `NEGATIVE_WEIGHT` / `INVALID_WEIGHT` | UCS only |

## Run

```bash
python -m unittest discover -s tests -v      # expected: Ran 25 tests ... OK
python route_cli.py --list
python route_cli.py apt-0 uni-cairo --method bfs        # 1 transition, 12 EGP, 20 min
python route_cli.py apt-0 uni-cairo --method ucs-cost   # 3 transitions, 5 EGP, 24 min
python route_cli.py apt-0 uni-cairo --method ucs-time   # 1 transition, 12 EGP, 20 min
python route_cli.py apt-0 nowhere                       # INVALID_NODE
```

## Website integration (AI Assistant page)

The AI Assistant page has a new fifth section, **Route finder (BFS & UCS)**.
The page calls the Python server, which runs the real BFS / UCS code:

```bash
python server.py            # then open http://127.0.0.1:8000
```

| endpoint | purpose |
|---|---|
| `GET /` | the website (`index.html`) |
| `GET /api/locations` | apartments + universities for the drop-downs |
| `GET /api/route?from=apt-0&to=uni-cairo&method=bfs` | `method` = `bfs`, `ucs-cost` or `ucs-time` |

`/api/route` answers `400` for bad input (unknown node or method) and `200` with
`found: false` when the places are valid but not connected.

**Open the site through the server.** If you open `index.html` directly from disk
(or the server is stopped), the page still works; the Route finder shows
"Route service unavailable. Start the Python server".

Existing AI Assistant sections (criteria, top matches, final recommendation,
route map) are untouched. To put the change into your own HTML instead of using
the supplied `index.html`, apply `integration.patch`
(`git apply --unidiff-zero integration.patch` if your file is named `index.html`)
or copy the added blocks by hand.

The server binds to `127.0.0.1` only and serves a single file from disk, so it is
meant for local development. For production, put the same `routing.py` behind
your real web framework.

## Upload to GitHub

```bash
git clone https://github.com/KEYSHousing-EPNU/KEYS-Housing.git
cd KEYS-Housing
git checkout -b feature/bfs-ucs
# copy algorithms/, tests/, routing.py, server.py, route_cli.py into the repo
# and use the supplied index.html (or apply integration.patch to your own HTML)
# (if the JS version is also added, put these under python/ to avoid clashing with algorithms/)
git status
git add .
git commit -m "Add BFS and UCS search algorithms"
git push -u origin feature/bfs-ucs      # not main; open a pull request
```
