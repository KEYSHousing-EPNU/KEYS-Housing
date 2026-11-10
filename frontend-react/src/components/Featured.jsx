
import { useEffect, useState } from "react";
import AptCard from "./AptCard";
import { apiFetch, primaryImage } from "../api";

export default function Featured() {
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const fetchApartments = async () => {
      try {
        const data = await apiFetch("/api/properties");

        const mappedData = data
          .filter((p) => p.status === "Approved")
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
            type: p.property_type,
            bathrooms: p.bathrooms,
            furnished: p.is_furnished,
            image: primaryImage(p.images),
          }));

        setApartments(mappedData.slice(0, 3));
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    fetchApartments();
  }, []);

  return (
    <div className="w">
      <div className="g3">

        <div className="cd">
          <div className="st">{apartments.length}</div>
          <span className="mu">Housing Options</span>
          <small className="mu">Featured listings</small>
        </div>

        <div className="cd">
          <div className="st">KEYS</div>
          <span className="mu">Student Living</span>
          <small className="mu">One housing platform</small>
        </div>

        <div className="cd">
          <div className="st">AI</div>
          <span className="mu">Smart Matching</span>
          <small className="mu">Personalized suggestions</small>
        </div>

      </div>

      <div className="sec">
        <h2>Featured apartments</h2>

        {loading ? (
          <p className="mu">Loading apartments...</p>
        ) : error ? (
          <p className="mu">Unable to load apartments.</p>
        ) : apartments.length > 0 ? (
          <div className="g3">
            {apartments.map((a) => (
              <AptCard key={a.id} a={a} />
            ))}
          </div>
        ) : (
          <p className="mu">
            No approved apartments available yet.
          </p>
        )}
      </div>
    </div>
  );
}
