
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Basket } from "@lucasmarkes/hairline/react";
import AptCard from "../components/AptCard";
import { useFav } from "../store";

export default function Favorites() {
  const { fav } = useFav();

  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProperties() {
      try {
        const response = await fetch("/api/properties");

        if (!response.ok) {
          throw new Error("Could not load properties.");
        }

        const data = await response.json();

        if (active) {
          setProperties(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProperties();

    return () => {
      active = false;
    };
  }, []);

  const list = properties
    .filter((p) => fav.has(p.property_id))
    .map((p) => ({
      id: p.property_id,
      name: p.title,
      area:
        p.location?.district ||
        p.location?.city ||
        "Unknown",
      beds: p.bedrooms,
      price: Number(p.monthly_rent),
      match: null,
    }));

  return (
    <div className="w">
      <h1 className="h1s">My Favorites</h1>
      <p className="mu">All the properties you have saved.</p>

      {loading ? (
        <p className="mu">Loading favorites...</p>
      ) : error ? (
        <div className="cd empty">
          <p>{error}</p>
        </div>
      ) : list.length > 0 ? (
        <div className="g3">
          {list.map((a) => (
            <AptCard key={a.id} a={a} />
          ))}
        </div>
      ) : (
        <div className="cd empty">
          <div className="hl-fig on-card fig200">
            <Basket label="An empty basket" />
          </div>

          <h3>No saved apartments yet</h3>
          <p className="mu">
            Tap the heart on any apartment to save it.
          </p>

          <Link className="b" to="/explore">
            Explore apartments
          </Link>
        </div>
      )}
    </div>
  );
}
