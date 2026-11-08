
import { Link } from "react-router-dom";
import { useFav } from "../store";

export default function AptCard({ a }) {
  const { fav, toggle } = useFav();
  const isSaved = fav.has(a.id);

  return (
    <Link className="card" to={`/apartment/${a.id}`}>
      <div className="im">
        {typeof a.match === "number" && (
          <span className="bg">{a.match}% match</span>
        )}

        <button
          type="button"
          className="hb"
          aria-label={isSaved ? "Remove from favorites" : "Add to favorites"}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggle(a.id);
          }}
        >
          <span style={{ color: isSaved ? "#e53945" : "#11529A" }}>
            {isSaved ? "♥" : "♡"}
          </span>
        </button>
      </div>

      <div className="bd">
        <b>{a.name}</b>
        <small>{a.area} · {a.beds} bed</small>

        <div className="row">
          <span className="pr">
            {Number(a.price).toLocaleString("en")} EGP/mo
          </span>
          <span className="tag">Verified</span>
        </div>
      </div>
    </Link>
  );
}
