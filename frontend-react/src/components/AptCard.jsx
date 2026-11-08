import { Link } from "react-router-dom";
import { useFav } from "../store";

export default function AptCard({ a }) {
  const { fav, toggle } = useFav();
  return (
    <Link className="card" to={`/apartment/${a.id}`}>
      <div className="im">
        <span className="bg">{a.match}% match</span>
        <span className="hb" onClick={(e) => { e.preventDefault(); toggle(a.id); }}>{fav.has(a.id) ? "♥" : "♡"}</span>
      </div>
      <div className="bd">
        <b>{a.name}</b>
        <small>{a.area} · {a.beds} bed</small>
        <div className="row">
          <span className="pr">{a.price.toLocaleString("en")} EGP/mo</span>
          <span className="tag">✓ Verified</span>
        </div>
      </div>
    </Link>
  );
}
