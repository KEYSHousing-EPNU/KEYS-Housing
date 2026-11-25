import { useEffect, useState } from "react";
import { Relay } from "@lucasmarkes/hairline/react";
import { apiFetch } from "../api";
import "./RoutePlanner.css";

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
  service: "Service (shared taxi)",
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
        setFrom(data.areas[0]?.id || "");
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
      <div className="rp-head">
        <div>
          <h3>Smart Route Planner</h3>
          <p className="rp-sub">
            Find a route from your housing area to East Port Said National
            University using BFS or Uniform Cost Search.
          </p>
        </div>
        <div className="hl-fig rp-fig" aria-hidden="true">
          <Relay label="A route lighting up hop by hop" />
        </div>
      </div>

      {places && (
        <form className="rp-form" onSubmit={search}>
          <label>
            From (area)
            <select value={from} onChange={(e) => setFrom(e.target.value)}>
              {places.areas.map((p) => (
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
