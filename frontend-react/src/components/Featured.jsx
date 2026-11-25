import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AptCard from "./AptCard";
import { apiFetch } from "../api";
import { toCard } from "../utils";

// The latest approved listings, shown on the home page.
export default function Featured() {
  const [apartments, setApartments] = useState([]);
  const [state, setState] = useState("loading"); // loading | ready | error

  useEffect(() => {
    let active = true;

    apiFetch("/api/properties")
      .then((data) => {
        if (!active) return;
        setApartments(data.filter((p) => p.status === "Approved").slice(0, 3).map(toCard));
        setState("ready");
      })
      .catch(() => active && setState("error"));

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="wrap featured">
      <div className="section-head">
        <h2>Available now</h2>
        <Link to="/explore">See all listings</Link>
      </div>

      {state === "loading" && <p className="mu" role="status">Loading listings...</p>}
      {state === "error" && <p className="mu">We could not load the listings. Please try again later.</p>}
      {state === "ready" && apartments.length === 0 && (
        <p className="mu">No listings yet. Check back soon.</p>
      )}
      {state === "ready" && apartments.length > 0 && (
        <div className="apt-grid">
          {apartments.map((a, i) => (
            <AptCard key={a.id} a={a} index={i} />
          ))}
        </div>
      )}
    </section>
  );
}
