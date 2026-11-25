import { useState } from "react";
import { Link } from "react-router-dom";
import { useFav } from "../store";
import { useAuth } from "../auth";
import useCommute from "../useCommute";

// One listing: photo, title, area, key facts and the monthly rent.
export default function AptCard({ a, index = 0 }) {
  const { fav, toggle } = useFav();
  const { user } = useAuth();
  const canSave = !user || user.role === "Student";
  const isSaved = fav.has(a.id);
  const [broken, setBroken] = useState(false);
  const trip = useCommute(a.area);

  const facts = [
    a.beds != null && `${a.beds} bed`,
    a.bathrooms != null && `${a.bathrooms} bath`,
    a.furnished && "Furnished",
  ].filter(Boolean);

  return (
    <article className="apt" style={{ "--i": index }}>
      <Link className="apt-link" to={`/apartment/${a.id}`}>
        <div className="apt-photo">
          {a.image && !broken ? (
            <img src={a.image} alt="" loading="lazy" onError={() => setBroken(true)} />
          ) : (
            <span className="apt-noimg" aria-hidden="true">⌂</span>
          )}
          {typeof a.match === "number" && <span className="apt-match">{a.match}% match</span>}
          {trip && (
            <span className="apt-trip">
              {trip.minutes} min to campus
            </span>
          )}
        </div>

        <div className="apt-body">
          <h3>{a.name}</h3>
          <p className="apt-area">{a.area}</p>
          <p className="apt-facts">{[a.type, ...facts].filter(Boolean).join(", ")}</p>
          <p className="apt-price">
            <strong>{Number(a.price).toLocaleString("en")} EGP</strong> a month
          </p>
        </div>
      </Link>

      {canSave && (
        <button
          type="button"
          className={`apt-save ${isSaved ? "is-saved" : ""}`}
          aria-label={isSaved ? `Remove ${a.name} from favorites` : `Save ${a.name} to favorites`}
          aria-pressed={isSaved}
          onClick={() => toggle(a.id)}
        >
          {isSaved ? "♥" : "♡"}
        </button>
      )}
    </article>
  );
}
