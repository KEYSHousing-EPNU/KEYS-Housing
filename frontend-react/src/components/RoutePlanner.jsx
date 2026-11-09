import { useEffect, useState } from "react";
import { apiFetch } from "../api";

const METHODS = [
  ["bfs", "Fewest transfers (BFS)"],
  ["ucs-cost", "Lowest cost (UCS)"],
  ["ucs-time", "Fastest (UCS)"],
];

const MODES = {
  walk: "Walk",
  metro: "Metro",
  bus: "Bus",
  microbus: "Microbus",
};

export default function RoutePlanner() {
  const [places, setPlaces] = useState(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [method, setMethod] = useState("bfs");
  const [route, setRoute] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;

    apiFetch("/api/routes/locations")
      .then((data) => {
        if (!active) return;
        setPlaces(data);
        setFrom(data.apartments[0]?.id || "");
        setTo(data.universities[0]?.id || "");
      })
      .catch((err) => {
        if (active) setError(err.message);
      });

    return () => {
      active = false;
    };
  }, []);

  const search = async (e) => {
    e.preventDefault();
    setError("");
    setRoute(null);
    setLoading(true);

    try {
      const query = new URLSearchParams({ from, to, method });
      setRoute(await apiFetch(`/api/routes?${query}`));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="ai-route rp">
      <style>{`
        .rp { display: block; }
        .rp h3 { margin: 0 0 6px; color: var(--heading); font-size: 14px; }
        .rp-sub { margin: 0 0 16px; color: var(--muted); font-size: 11px; }
        .rp-form { display: grid; grid-template-columns: repeat(3, 1fr) auto; gap: 10px; align-items: end; }
        .rp-form label { display: grid; gap: 5px; color: var(--muted); font-size: 10px; }
        .rp-form select { height: 42px; padding: 0 10px; border: 1px solid var(--border);
          border-radius: 9px; background: var(--surface-2); color: var(--text); font: inherit; font-size: 12px; }
        .rp-form button { height: 42px; padding: 0 18px; border: 0; border-radius: 9px;
          background: var(--blue-strong); color: #fff; font-weight: 800; font-size: 12px; cursor: pointer; }
        .rp-form button:disabled { opacity: .5; cursor: not-allowed; }
        .rp-path { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 16px 0 10px; font-size: 12px; color: var(--heading); font-weight: 700; }
        .rp-path i { color: var(--muted); font-style: normal; }
        .rp-kpis { display: flex; gap: 22px; margin-bottom: 10px; color: var(--muted); font-size: 11px; }
        .rp-kpis b { display: block; color: var(--blue); font-size: 17px; }
        .rp-leg { display: flex; justify-content: space-between; gap: 10px; padding: 8px 0;
          border-top: 1px solid var(--border); font-size: 11px; color: var(--text); }
        .rp-note { margin: 12px 0 0; color: var(--muted); font-size: 10px; }
        .rp-error { margin: 12px 0 0; color: #c0392b; font-size: 11px; }
        @media (max-width: 700px) { .rp-form { grid-template-columns: 1fr; } }
      `}</style>

      <h3>Smart Route Planner</h3>
      <p className="rp-sub">
        Find a route from an apartment to a university using BFS or
        Uniform Cost Search.
      </p>

      {places && (
        <form className="rp-form" onSubmit={search}>
          <label>
            From (apartment)
            <select value={from} onChange={(e) => setFrom(e.target.value)}>
              {places.apartments.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </label>

          <label>
            To (university)
            <select value={to} onChange={(e) => setTo(e.target.value)}>
              {places.universities.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </label>

          <label>
            Method
            <select value={method} onChange={(e) => setMethod(e.target.value)}>
              {METHODS.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>

          <button type="submit" disabled={loading}>
            {loading ? "Searching..." : "Find route"}
          </button>
        </form>
      )}

      {error && <p className="rp-error" role="alert">{error}</p>}

      {route && !route.found && (
        <p className="rp-error">No route found between these places.</p>
      )}

      {route?.found && (
        <>
          <div className="rp-path">
            {route.path.map((node, i) => (
              <span key={node.id}>
                {i > 0 && <i>→ </i>}
                {node.name}
              </span>
            ))}
          </div>

          <div className="rp-kpis">
            <span><b>{route.steps}</b>Transfers</span>
            <span><b>{route.total_cost}</b>Cost (EGP)</span>
            <span><b>{route.total_minutes}</b>Time (min)</span>
          </div>

          {route.legs.map((leg, i) => (
            <div className="rp-leg" key={i}>
              <span>{leg.from.name} → {leg.to.name}</span>
              <span>
                {MODES[leg.mode] || leg.mode} · {leg.minutes} min · {leg.cost} EGP
              </span>
            </div>
          ))}
        </>
      )}

      {places && (
        <p className="rp-note">{places.notice}</p>
      )}
    </section>
  );
}
