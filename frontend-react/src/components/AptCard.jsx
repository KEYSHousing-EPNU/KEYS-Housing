
import { Link } from "react-router-dom";
import { useFav } from "../store";
import { useAuth } from "../auth";
import { useState } from "react";

export default function AptCard({ a, index = 0 }) {
  const { fav, toggle } = useFav();
  const { user } = useAuth();
  const canSave = !user || user.role === "Student";
  const isSaved = fav.has(a.id);
  const [broken, setBroken] = useState(false);
  const showPhoto = a.image && !broken;

  return (
    <Link
      className="card explore-property-card"
      to={`/apartment/${a.id}`}
      style={{ "--card-index": index }}
    >
      <div className="im explore-property-image">
        {showPhoto ? (
          <img
            className="property-photo"
            src={a.image}
            alt={a.name}
            loading="lazy"
            onError={() => setBroken(true)}
          />
        ) : (
          <div className="property-image-placeholder">
            <span className="property-home-icon">⌂</span>
            <span className="property-image-label">KEYS HOUSING</span>
          </div>
        )}

        {typeof a.match === "number" && (
          <span className="bg">{a.match}% match</span>
        )}

        {canSave && (
        <button
          type="button"
          className={`hb ${isSaved ? "is-saved" : ""}`}
          aria-label={
            isSaved ? "Remove from favorites" : "Add to favorites"
          }
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggle(a.id);
          }}
        >
          {isSaved ? "♥" : "♡"}
        </button>
        )}

        <span className="property-type">
          {a.type || "Property"}
        </span>
      </div>

      <div className="bd explore-property-body">
        <div className="property-location">
          <span>⌖</span>
          {a.area}
        </div>

        <b className="property-title">{a.name}</b>

        <div className="property-features">
          <span>▦ {a.beds ?? "—"} Bedrooms</span>
          <span>◈ {a.bathrooms ?? "—"} Bathrooms</span>
          {a.furnished && <span>✓ Furnished</span>}
        </div>

        <div className="property-card-footer">
          <div className="property-price">
            <strong>
              {Number(a.price).toLocaleString("en")} EGP
            </strong>
            <small>per month</small>
          </div>

          <span className="property-view-btn">
            View details <span>→</span>
          </span>
        </div>
      </div>
    </Link>
  );
}
