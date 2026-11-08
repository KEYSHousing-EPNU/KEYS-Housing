"""Command-line demo: find a route from an apartment to a university.

Examples:
    python route_cli.py --list
    python route_cli.py apt-0 uni-cairo --method bfs
    python route_cli.py apt-0 uni-cairo --method ucs-cost
    python route_cli.py apt-0 uni-cairo --method ucs-time
"""
import argparse

from algorithms import bfs, ucs, get_sample_graph, describe_path


def main():
    p = argparse.ArgumentParser(description="KEYS Housing route finder (demo data)")
    p.add_argument("start", nargs="?", help="apartment id, e.g. apt-0")
    p.add_argument("goal", nargs="?", help="university id, e.g. uni-cairo")
    p.add_argument("--method", choices=["bfs", "ucs-cost", "ucs-time"], default="bfs")
    p.add_argument("--list", action="store_true", help="list available locations")
    a = p.parse_args()

    g = get_sample_graph()
    if a.list or not (a.start and a.goal):
        for n in g["nodes"].values():
            if n["type"] != "hub":
                print(f'{n["id"]:<12} {n["type"]:<11} {n["name"]}')
        return

    if a.method == "bfs":
        r = bfs(g, a.start, a.goal)
    else:
        r = ucs(g, a.start, a.goal, weight_key="minutes" if a.method == "ucs-time" else "cost")

    if not r["found"]:
        print(f'{r["error"]["code"]}: {r["error"]["message"]}')
        raise SystemExit(1)

    d = describe_path(g, r["path"])
    name = lambda i: g["nodes"][i]["name"]
    print(" -> ".join(name(i) for i in r["path"]))
    for leg in d["legs"]:
        print(f'  {name(leg["from"])} -> {name(leg["to"])}: {leg["mode"]}, {leg["minutes"]} min, {leg["cost"]} EGP')
    print(f'{r["algorithm"]}: {r["steps"]} transitions, {d["total_cost"]} EGP, {d["total_minutes"]} min, '
          f'{r["nodes_expanded"]} nodes explored')
    print(g["notice"])


if __name__ == "__main__":
    main()
