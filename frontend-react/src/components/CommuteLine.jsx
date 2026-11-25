import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../api";

// Home-page centrepiece: every area as a stop on one line that ends at the
// university, with the fare and travel time of the cheapest trip.
// Counts from 0 to `value` once, when the line appears (static if motion is reduced).
function CountUp({ value, delay = 0 }) {
  const [n, setN] = useState(0);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      const t = setTimeout(() => setN(value), 0);
      return () => clearTimeout(t);
    }
    let frame;
    let start;
    const run = (now) => {
      start ??= now;
      const t = Math.min(1, (now - start) / 900);
      setN(Math.round(value * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(run);
    };
    const t = setTimeout(() => {
      frame = requestAnimationFrame(run);
    }, delay);
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(frame);
    };
  }, [value, delay]);

  return n;
}

const MODE = { bus: "university bus", microbus: "microbus", service: "shared taxi", walk: "on foot" };

export default function CommuteLine() {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch("/api/routes/commute")
      .then((d) => active && setData(d))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, []);

  if (failed) return null;

  return (
    <section className="commute" aria-labelledby="commute-title">
      <h2 id="commute-title">How far is each area?</h2>
      <p className="commute-sub">
        Fare and travel time to {data?.to?.name || "East Port Said National University"}, by the cheapest way.
      </p>

      {data ? (
        <ol className="line">
          {data.areas.map((a, i) => (
            <li key={a.id} style={{ "--i": i }}>
              {/* The Arabic part of the name matches how owners label their listings. */}
              <Link to={`/explore?search=${encodeURIComponent(a.ar.split(" - ").pop())}`}>
                <span className="stop-dot" aria-hidden="true" />
                <span className="stop-time">
                  <CountUp value={a.minutes} delay={250 + i * 140} />
                  <small> min</small>
                </span>
                <span className="stop-name">{a.name.replace("Port Said - ", "")}</span>
                <span className="stop-fare">
                  {a.cost} EGP · {MODE[a.mode] || a.mode}
                </span>
              </Link>
            </li>
          ))}
          <li className="line-end" style={{ "--i": data.areas.length }}>
            <span className="stop-dot" aria-hidden="true" />
            <span className="stop-name">{data.to.name}</span>
          </li>
        </ol>
      ) : (
        <div className="line-skeleton" aria-hidden="true" />
      )}

      <p className="commute-note">{data?.notice}</p>
    </section>
  );
}
